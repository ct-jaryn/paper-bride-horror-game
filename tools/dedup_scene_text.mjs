/**
 * 剧情文本去重（修复整段/整场景文本被重复粘贴的问题）
 *
 * 策略（保守、无损）：
 *  - 逐场景处理 scene.text，仅处理句级重复率 >= 0.25 的场景；
 *  - 段落级去重：把文本按行切成段落，逐段判断——
 *    若该段"实质句"(规范化后长度>=6)中，已在前文出现过的比例 >= 0.7，则整段丢弃；
 *    否则整段保留（并把其实质句登记为已见）。
 *  - 保留段落结构与 [tag] 标记；末尾压缩多余空行。
 *
 * 用法：
 *   node tools/dedup_scene_text.mjs            # dry-run（只报告，不写文件）
 *   node tools/dedup_scene_text.mjs --write    # 写回源文件
 */

import { StoryManifest } from '../stories/manifest.js';
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const ONLY = process.argv.slice(2).find(a => !a.startsWith('--'));
const LF = String.fromCharCode(10);
const CRLF = String.fromCharCode(13, 10);

function stripTags(s) { return s.replace(/\[\/?[a-zA-Z]+\]/g, ''); }
function normKey(s) {
    return stripTags(s).replace(/[\s，、；：""''「」『』（）()·—…,.!?"'~]/g, '');
}
function tokenizeSentences(para) {
    // 按 。！？ 与 ——(破折号串) 切分；仅用于去重的取舍判断（保留时仍输出原行）
    return para.match(/[^。！？—]+[。！？—]*/g) || [para];
}
function bigrams(s) {
    const set = new Set();
    for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
    return set;
}
function jaccard(a, b) {
    if (!a.size || !b.size) return 0;
    let inter = 0;
    for (const x of a) if (b.has(x)) inter++;
    return inter / (a.size + b.size - inter);
}

/** 句级重复率（用于筛选需要处理的场景） */
function sentenceDupRatio(text) {
    const sents = stripTags(text).split(/[。！？\n]+/).map(s => s.trim()).filter(Boolean);
    if (!sents.length) return 0;
    const uniq = new Set(sents);
    return (sents.length - uniq.size) / sents.length;
}

/** 段落级去重（无损）：按句切分（。！？与——），仅当一段的每一句实质句
 *  (规范化后长度>=6) 都已被前文“覆盖”时才丢弃整段。覆盖 = 精确重复，
 *  或与某已见句的二元组相似度>=0.85（容忍错别字/合段等拷贝变体）。
 *  只要段内含有真正独有的新句，就保留整段 —— 保证不丢失内容。 */
function dedupText(text) {
    const seenKeys = new Set();
    const seenGrams = [];
    const isCovered = (key) => {
        if (seenKeys.has(key)) return true;
        const g = bigrams(key);
        for (const sg of seenGrams) if (jaccard(g, sg) >= 0.85) return true;
        return false;
    };
    const lines = text.split(LF);
    const out = [];
    let dropped = false;
    for (const line of lines) {
        if (line.trim() === '') { out.push(''); continue; }
        const keys = tokenizeSentences(line).map(normKey).filter(k => k.length >= 6);
        if (keys.length > 0) {
            if (keys.every(isCovered)) {
                dropped = true;
                continue; // 整段均已覆盖，无独有内容 → 丢弃
            }
            keys.forEach(k => { seenKeys.add(k); seenGrams.push(bigrams(k)); });
        }
        out.push(line);
    }
    if (!dropped) return text; // 未删任何段落则原样返回，避免仅空白变动
    return out.join(LF).replace(/\n{3,}/g, LF + LF).trim();
}

function listSceneFiles(storyId) {
    const dir = join(ROOT, 'stories', storyId, 'scenes');
    let files = [];
    try { files = readdirSync(dir).filter(f => f.endsWith('.js')); } catch { /* no scenes dir */ }
    return files.map(f => join(dir, f));
}

const stories = ONLY ? StoryManifest.filter(s => s.id === ONLY) : StoryManifest;
let grandOldChars = 0, grandNewChars = 0, grandScenes = 0, grandNotFound = 0;
let sampleDumped = false;

for (const story of stories) {
    const mod = await import(`../stories/${story.id}/index.js`);
    const files = listSceneFiles(story.id);
    const fileCache = new Map();
    const fixes = [];

    for (const [sid, scene] of Object.entries(mod.StoryData)) {
        if (!scene || typeof scene.text !== 'string') continue;
        const ratio = sentenceDupRatio(scene.text);
        if (ratio <= 0) continue; // 无任何重复句的场景跳过（无损规则下会自然 no-op，但避免多余扫描）
        const newText = dedupText(scene.text);
        if (newText === scene.text) continue;
        fixes.push({ sid, oldText: scene.text, newText, ratio });
    }

    if (fixes.length === 0) {
        console.log(`《${story.title}》(${story.id}): 无需处理`);
        continue;
    }

    console.log(`\n======== 《${story.title}》(${story.id}) ${fixes.length} 个场景 ========`);
    for (const fx of fixes) {
        // 源文本可能以三种形式存在：1) 模板字面量(LF) 2) 模板字面量(CRLF) 3) 双引号字符串(JSON 转义)
        const forms = [
            { m: fx.oldText, w: fx.newText },
            { m: fx.oldText.split(LF).join(CRLF), w: fx.newText.split(LF).join(CRLF) },
            { m: JSON.stringify(fx.oldText), w: JSON.stringify(fx.newText) }
        ];
        let targetFile = null, matchForm = fx.oldText, writeForm = fx.newText;
        for (const file of files) {
            if (!fileCache.has(file)) fileCache.set(file, readFileSync(file, 'utf8'));
            const content = fileCache.get(file);
            let hit = forms.find(fm => content.includes(fm.m));
            if (!hit) {
                // 文件可能混用 \n 与 \r\n，两种纯形式都不匹配；将整文件归一化为 LF 后再匹配
                const contentLF = content.split(CRLF).join(LF);
                if (contentLF !== content && contentLF.includes(fx.oldText)) {
                    fileCache.set(file, contentLF); // 将该文件归一化为 LF（仅影响混用 EOL 的文件）
                    hit = { m: fx.oldText, w: fx.newText };
                }
            }
            if (hit) { targetFile = file; matchForm = hit.m; writeForm = hit.w; break; }
        }
        // 回退：源文本可能混用真换行与 \n 转义，三种形式均不匹配。按“去掉换行与\n转义后的纯内容”
        // 定位模板字面量 text:`...` 块，整块替换为干净的去重文本（真换行）。
        let fallbackWritten = false;
        if (!targetFile) {
            const oldNorm = fx.oldText.replace(/[\r\n]/g, '');
            for (const file of files) {
                if (!fileCache.has(file)) fileCache.set(file, readFileSync(file, 'utf8'));
                const content = fileCache.get(file);
                const re = /text:\s*`([\s\S]*?)`/g;
                let m, done = false;
                while ((m = re.exec(content)) !== null) {
                    const blockNorm = m[1].replace(/\\n/g, '').replace(/[\r\n]/g, '');
                    if (blockNorm === oldNorm) {
                        const rebuilt = content.slice(0, m.index) + 'text: `' + fx.newText + '`' + content.slice(m.index + m[0].length);
                        if (WRITE) fileCache.set(file, rebuilt);
                        targetFile = file; fallbackWritten = true; done = true;
                        break;
                    }
                }
                if (done) break;
            }
        }
        const oldLen = fx.oldText.length, newLen = fx.newText.length;
        grandOldChars += oldLen; grandNewChars += newLen; grandScenes++;
        const shortFile = targetFile ? targetFile.split(/[\\/]/).slice(-1)[0] : '❌未定位';
        if (!targetFile) grandNotFound++;
        console.log(`  ${fx.sid.padEnd(34)} ${String(oldLen).padStart(5)} → ${String(newLen).padStart(5)}  (dup ${fx.ratio.toFixed(2)})  ${shortFile}`);

        if (WRITE && targetFile && !fallbackWritten) {
            const content = fileCache.get(targetFile);
            fileCache.set(targetFile, content.replace(matchForm, () => writeForm));
        }
        if (!sampleDumped && fx.sid === 'take_doll_away') {
            writeFileSync(join(ROOT, '_dedup_sample.txt'),
                `=== ${story.id}/${fx.sid} 去重后 (${oldLen}→${newLen}) ===\n\n${fx.newText}`, 'utf8');
            sampleDumped = true;
        }
    }

    if (WRITE) {
        for (const [file, content] of fileCache) {
            writeFileSync(file, content, 'utf8');
        }
    }
}

console.log(`\n==== 汇总：${grandScenes} 个场景，${grandOldChars} → ${grandNewChars} 字（省去 ${grandOldChars - grandNewChars} 字，${((1 - grandNewChars / (grandOldChars || 1)) * 100).toFixed(1)}%）未定位 ${grandNotFound} ====`);
console.log(WRITE ? '✅ 已写回源文件' : 'ℹ️ dry-run（加 --write 写回）');
