/**
 * 剧情数据集成测试
 * 导入校验模块，以静默模式运行，断言无错误与警告。
 */

import assert from 'node:assert/strict';
import { StoryManifest } from '../stories/manifest.js';
import { analyzeEndings } from '../tools/ending_reachability.mjs';
import { validateAllStories, validateStory, createSilentReport } from '../tools/validate-stories.mjs';

const report = createSilentReport();
const { errors, warnings, checked } = await validateAllStories(report);

if (errors > 0 || warnings > 0) {
    console.error(`✗ 剧情数据校验失败：错误 ${errors} 个，警告 ${warnings} 个`);
    report.messages.forEach(m => {
        console.error(`[${m.type}] ${m.story}: ${m.message}`);
    });
    process.exit(1);
}

assert.ok(checked > 0, '不能在未检查任何故事时通过');
assert.equal(checked, StoryManifest.length, '必须检查清单中的所有故事');

// 非枚举旧 ID 应能到达同一结局；真正失效的引用仍须报错。
const endings = { current: { id: 'current' } };
Object.defineProperty(endings, 'legacy', { value: endings.current });
function checkScene(scene) {
    const result = createSilentReport();
    validateStory('fixture', { prologue: { text: 'test', ...scene } }, endings, result);
    return result;
}
assert.deepEqual(checkScene({ choices: [{ text: 'test', ending: 'legacy' }] }).messages, []);
assert.deepEqual(checkScene({ ending: 'current', choices: [{ text: 'test', next: '' }] }).messages, []);
assert.equal(checkScene({ ending: 'current', choices: [{ text: 'test', next: 'missing' }] }).errors, 1);
assert.equal(checkScene({ choices: [{ text: 'test', ending: 'missing' }] }).errors, 1);
assert.equal(checkScene({ ending: 'toString' }).errors, 1);
assert.equal(checkScene({ ending: 'current', effects: { addItem: ['ok', 0] } }).errors, 1);

// 同一个旧 ID 在场景和选项上均可触发正式结局，但终局之后的选项和边不可达。
assert.deepEqual(analyzeEndings({ prologue: { choices: [{ ending: 'legacy' }] } }, endings).reachable, ['current']);
const terminal = analyzeEndings({
    prologue: { ending: 'legacy', choices: [{ ending: 'other' }, { next: 'after' }] },
    after: { ending: 'third' }
}, Object.assign(endings, { other: {}, third: {} }));
assert.deepEqual(terminal.reachable, ['current']);
assert.deepEqual(terminal.unreachable.map(e => e.endingId), ['other', 'third']);

console.log(`✓ 已校验 ${checked} 个故事，结局别名与无效引用回归通过`);
