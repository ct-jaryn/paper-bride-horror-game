/**
 * 隐藏结局触发测试。对比注入彩蛋前后从序章可达的正式结局。
 *   node tools/test_hidden_endings.mjs
 */

import { StoryManifest } from '../stories/manifest.js';
import { Huimen } from '../js/engine/namespace.js';
import { applyEasterEggs } from '../js/engine/storyExtensions/index.js';
import { analyzeEndings } from './ending_reachability.mjs';

let added = 0;
for (const { id } of StoryManifest) {
    const { StoryData, Endings, NPCs } = await import(`../stories/${id}/index.js`);
    Object.assign(Huimen, { StoryData, Endings, NPCs: NPCs || {}, CurrentStory: { id } });

    // applyEasterEggs 会原地修改场景及 choices，须先保存未注入时的结果。
    const before = new Set(analyzeEndings(StoryData, Endings).reachable);
    applyEasterEggs();
    const { reachable, unreachable } = analyzeEndings(StoryData, Endings);
    const newlyReachable = reachable.filter(endingId => !before.has(endingId));
    added += newlyReachable.length;

    console.log(`[${id}] reachable=${reachable.length}/${reachable.length + unreachable.length} unreachable=${unreachable.length}`);
    if (newlyReachable.length) console.log(`  newly reachable via easter eggs: ${newlyReachable.join(', ')}`);
    if (unreachable.length) console.error(`  still unreachable: ${unreachable.map(e => e.endingId).join(', ')}`);
    if (!reachable.length || unreachable.length) process.exitCode = 1;
}

console.log(`彩蛋注入新增可达结局: ${added}`);
if (!added) {
    console.error('未覆盖任何通过彩蛋注入的结局。');
    process.exitCode = 1;
}
