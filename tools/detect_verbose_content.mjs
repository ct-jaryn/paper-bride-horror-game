/**
 * 剧情文本冗余/废话检测
 *
 * 逐故事、逐场景扫描 scene.text，找出：
 *  1. 场景内「完全重复的句子」（同一句规范化后出现 ≥2 次）
 *  2. 场景内「相邻近重复句」（相邻两句字符二元组 Jaccard 相似度 ≥ 阈值）
 *  3. 高重复场景（重复句占比高）
 *
 * 用法：node tools/detect_verbose_content.mjs [storyId]   （省略则全部）
 */

import { StoryManifest } from '../stories/manifest.js';

const only = process.argv[2] || null;
const SIM_THRESHOLD = 0.72;

function stripTags(s) {
    return String(s).replace(/\[\/?[a-zA-Z]+\]/g, '');
}
function splitSentences(text) {
    return stripTags(text)
        .split(/[。！？\n]+/)
        .map(s => s.trim())
        .filter(Boolean);
}
function normalize(s) {
    return s.replace(/[\s，、；：""''「」『』（）()·—…,.!?"']/g, '');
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

function analyzeScene(sceneId, scene) {
    if (!scene || typeof scene.text !== 'string') return null;
    const sentences = splitSentences(scene.text);
    const norm = sentences.map(normalize);

    // 完全重复句
    const counts = new Map();
    norm.forEach((n, i) => {
        if (n.length < 8) return; // 忽略过短句（如“你说”“嗯”）
        if (!counts.has(n)) counts.set(n, []);
        counts.get(n).push(i);
    });
    const exactDups = [];
    for (const [n, idxs] of counts) {
        if (idxs.length >= 2) exactDups.push({ text: sentences[idxs[0]], count: idxs.length });
    }

    // 相邻近重复
    const nearDups = [];
    for (let i = 1; i < norm.length; i++) {
        const a = norm[i - 1], b = norm[i];
        if (a.length < 12 || b.length < 12) continue;
        if (a === b) continue; // 已被 exactDups 覆盖
        const sim = jaccard(bigrams(a), bigrams(b));
        if (sim >= SIM_THRESHOLD) {
            nearDups.push({ a: sentences[i - 1], b: sentences[i], sim: Number(sim.toFixed(2)) });
        }
    }

    if (exactDups.length === 0 && nearDups.length === 0) return null;
    const score = exactDups.reduce((s, d) => s + d.count, 0) * 2 + nearDups.length;
    return { sceneId, title: scene.title || '', exactDups, nearDups, score, sentenceCount: sentences.length };
}

const stories = only ? StoryManifest.filter(s => s.id === only) : StoryManifest;

for (const story of stories) {
    const mod = await import(`../stories/${story.id}/index.js`);
    const findings = [];
    for (const [id, scene] of Object.entries(mod.StoryData)) {
        const r = analyzeScene(id, scene);
        if (r) findings.push(r);
    }
    findings.sort((a, b) => b.score - a.score);

    const totalExact = findings.reduce((s, f) => s + f.exactDups.length, 0);
    const totalNear = findings.reduce((s, f) => s + f.nearDups.length, 0);
    console.log(`\n======== 《${story.title}》(${story.id}) ========`);
    console.log(`扫描场景 ${Object.keys(mod.StoryData).length} · 命中场景 ${findings.length} · 完全重复句种类 ${totalExact} · 相邻近重复 ${totalNear}`);

    const top = findings.slice(0, only ? 40 : 8);
    for (const f of top) {
        console.log(`\n[score ${f.score}] ${f.sceneId}（"${f.title}"）`);
        f.exactDups.forEach(d => console.log(`   ✗重复x${d.count}: ${d.text.slice(0, 60)}`));
        f.nearDups.slice(0, 4).forEach(d => console.log(`   ~近重复(${d.sim}): 「${d.a.slice(0, 34)}」/「${d.b.slice(0, 34)}」`));
    }
}
