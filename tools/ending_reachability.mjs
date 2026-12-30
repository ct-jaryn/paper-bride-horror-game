// 只判断场景图结构，不模拟物品、标记和数值条件。
const GLOBAL_TRIGGER_ENDINGS = new Set(['madness', 'eternalNight']);

export function analyzeEndings(storyData, endings) {
    const edges = new Map();
    const entries = new Map();
    for (const [id, scene] of Object.entries(storyData)) {
        const next = [];
        edges.set(id, next);
        // 场景结局优先于选项；普通选项按 recordManager 的顺序先跳转、再查结局。
        const choices = scene.ending ? [{ ending: scene.ending }] : (scene.choices || []);
        for (const choice of choices) {
            if (choice.npc) continue;
            if (choice.next) {
                next.push(choice.next);
            } else if (choice.ending && Object.hasOwn(endings, choice.ending)) {
                // 旧 ID 是非枚举别名。按对象记录入口，最终只统计正式 ID。
                const ending = endings[choice.ending];
                if (!ending) continue;
                if (!entries.has(ending)) entries.set(ending, new Set());
                entries.get(ending).add(id);
            }
        }
    }

    // Set 迭代也会访问后来加入的场景，每个场景只展开一次。
    const visited = new Set(['prologue']);
    for (const id of visited) {
        for (const next of edges.get(id) || []) visited.add(next);
    }

    const reachable = [];
    const unreachable = [];
    const global = [];
    for (const [endingId, ending] of Object.entries(endings)) {
        const entryScenes = [...(entries.get(ending) || [])];
        if (GLOBAL_TRIGGER_ENDINGS.has(endingId)) {
            global.push({ endingId, title: ending?.title });
        } else if (entryScenes.some(id => visited.has(id))) {
            reachable.push(endingId);
        } else {
            unreachable.push({ endingId, title: ending?.title, entryScenes });
        }
    }
    return { reachable, unreachable, global };
}
