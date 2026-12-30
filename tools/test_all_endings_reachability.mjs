import { StoryManifest } from '../stories/manifest.js';
import { applyEasterEggs } from '../js/engine/storyExtensions/index.js';
import { Huimen } from '../js/engine/namespace.js';
import { analyzeEndings } from './ending_reachability.mjs';

const results = [];

for (const story of StoryManifest) {
    const storyId = story.id;
    const module = await import(`../stories/${storyId}/index.js`);

    // 模拟引擎加载
    Huimen.StoryData = module.StoryData;
    Huimen.Endings = module.Endings;
    Huimen.NPCs = module.NPCs || {};
    Huimen.CurrentStory = { id: storyId };
    applyEasterEggs();

    const { reachable, unreachable, global } = analyzeEndings(Huimen.StoryData, Huimen.Endings);
    results.push({ storyId, total: Object.keys(Huimen.Endings).length, reachable: reachable.length, unreachable, global });
}

console.log('# 所有故事结局可达性测试报告');
for (const r of results) {
    const structuralTotal = r.reachable + r.unreachable.length;
    const pct = structuralTotal > 0 ? ((r.reachable / structuralTotal) * 100).toFixed(1) : '0.0';
    console.log(`## ${r.storyId}`);
    console.log(`- 总结局数: ${r.total}`);
    console.log(`- 结构可达: ${r.reachable} (${pct}%)`);
    console.log(`- 结构不可达: ${r.unreachable.length}`);
    if (r.unreachable.length > 0) {
        console.log('  不可达结局列表:');
        for (const u of r.unreachable) {
            console.log(`    - ${u.endingId}: ${u.title || '(no title)'} (入口场景: ${u.entryScenes.join(', ') || '无'})`);
        }
    }
    if (r.global.length > 0) {
        console.log(`- 全局触发结局: ${r.global.length}`);
        for (const g of r.global) {
            console.log(`    - ${g.endingId}: ${g.title || '(no title)'}`);
        }
    }
    console.log();
}

// Global summary
const totalEndings = results.reduce((a, b) => a + b.total, 0);
const totalUnreachable = results.reduce((a, b) => a + b.unreachable.length, 0);
const totalGlobal = results.reduce((a, b) => a + b.global.length, 0);
console.log(`## 汇总`);
console.log(`- 全部结局: ${totalEndings}`);
console.log(`- 结构不可达结局: ${totalUnreachable}`);
console.log(`- 全局触发结局: ${totalGlobal}`);
const structuralTotal = totalEndings - totalGlobal;
const rate = structuralTotal ? ((structuralTotal - totalUnreachable) / structuralTotal * 100).toFixed(1) : '0.0';
console.log(`- 结构整体可达率: ${rate}%`);
if (!results.length || results.some(r => r.total === r.global.length)) {
    console.error('故事清单为空或存在没有可检查结局的故事。');
    process.exitCode = 1;
}
if (totalUnreachable) process.exitCode = 1;
