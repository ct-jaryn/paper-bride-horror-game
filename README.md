# 阴阳簿 · Paper Bride Horror Game

> 一个多故事、共享世界观的**中式民俗恐怖文字解谜游戏集** —— 纸嫁衣式「红与白」美学，七卷怪谈各成一篇，暗处却彼此相连。

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript%20(ES%20Modules)-F7DF1E?logo=javascript&logoColor=black)
![Web%20Audio%20API](https://img.shields.io/badge/Web%20Audio%20API-%E7%A8%8B%E5%BA%8F%E5%8C%96%E9%9F%B3%E6%95%88-8B0000)
![No%20Build](https://img.shields.io/badge/build-%E9%9B%B6%E4%BE%9D%E8%B5%96%E7%BA%AF%E9%9D%99%E6%80%81-success)
![WeChat%20MiniGame](https://img.shields.io/badge/%E5%BE%AE%E4%BF%A1%E5%B0%8F%E6%B8%B8%E6%88%8F-%E7%A7%BB%E6%A4%8D%E6%94%AF%E6%8C%81-07C160?logo=wechat&logoColor=white)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)

---

## 🎮 游戏简介

《阴阳簿》记录人与鬼之间未了之事。簿中每一页都是一个被执念困住的灵魂——或因冤而死，或因爱而不舍，或因罪而难以超生。你，就是这本簿子的最新记录者。

游戏收录**七卷独立又暗中相连**的中式恐怖故事：冥婚《回门》、诈尸《守夜》、鬼戏《戏台》、纸扎《替身》、水鬼《河娘》、人狐之婚《狐嫁》、湘西《赶尸》。每一卷都有真结局、普通结局、死亡结局乃至需跨卷条件解锁的隐藏结局。你的每个选择都会推动时辰流转、改变理智与阴气，最终写下属于自己的那一页。

## ✨ 功能特性

- **七卷故事，共享世界观**：通过故事清单（`stories/manifest.js`）按需动态加载，跨卷彩蛋与隐藏结局由全局 flag 联动触发。
- **理智（SAN）/ 阴气（YIN）双数值**：理智过低产生幻觉，阴气过高会被附体；数值实时影响剧情与结局走向。
- **时辰系统**：戌时到卯时六个时段，每次选择推进 15–60 分钟，子时鬼门开、丑时阴气最盛。
- **物品与关键状态**：铜镜、护身符、打火机等道具，knowsTruth、promised 等 flag 决定分支与结局。
- **多结局与残卷图鉴**：每卷多个结局（真/普通/险胜/死亡/隐藏），已解锁结局与 CG 插画可在图鉴中回顾。
- **成就系统**：18+ 项成就，含单卷成就、关键结局成就与「周家迷局」「真相追寻者」等跨卷联动成就。
- **命簿记录与复盘**：随时查看本局每次选择的场景、数值变化与所得物品，支持一键导出与时间线复盘。
- **阴钱货币与阴市**：达成结局/成就获得阴钱，可购买场景提示、解锁 CG，死亡时可「借命还阳」复活。
- **沉浸式氛围**：Web Audio API 程序化生成风声、铃铛、惊吓音效（无需音频文件），CG 全屏插画、打字机文本、视觉特效与移动端竖屏适配。
- **NPC 对话与暂停系统**：关键 NPC 独立对话浮层、Esc 暂停、自动存档与旧存档自动迁移。

## 🕹️ 操作说明

纯点选式文字冒险，无复杂操作：

| 操作 | 效果 |
|------|------|
| **鼠标点击 / 手指触摸** 选项按钮 | 做出选择，推进剧情 |
| **点击正文文本** 或按 **Enter / 空格** | 跳过打字机效果，立即显示全文 |
| **Esc** | 关闭最上层浮层；游戏中呼出/关闭暂停菜单 |
| **Tab + Enter** | 标题界面按钮的键盘导航 |
| **点击/触摸标题画面任意处**（首次） | 解锁音频上下文，开启环境音效 |
| 「记」按钮 | 打开命簿记录（选择记录 / 导出 / 复盘） |

支持手机竖屏游玩，触摸目标、字体与面板均已做移动端适配。

## 🛠️ 技术栈

- **HTML5 + CSS3**：模块化样式（css/ 下按界面拆分），动画、滤镜、渐变营造恐怖氛围
- **原生 JavaScript（ES Modules）**：零运行时依赖、零构建步骤，js/engine/ 下自研引擎（状态机、效果引擎、事件总线、渲染器、存档管理、结局管理等），统一挂载于 window.Huimen 命名空间
- **Web Audio API**：程序化合成全部音效
- **localStorage**：存档、成就、货币与全局 flag 持久化（含旧版本迁移）
- **Node.js 20**（仅开发工具链）：剧情数据静态校验、结局可达性测试、集成测试与 CI（GitHub Actions + jsdom 冒烟测试）
- **移植版本**：minigame/ 微信小游戏（Canvas 2D 重绘 UI）、weapp/ 微信小程序 WebView 桥接

## 🚀 快速开始

本项目是**纯静态站点，无需安装任何依赖、无需构建**。因使用 ES Modules，需通过 HTTP 服务器访问（不能直接双击 index.html）。

### 本地运行

```bash
cd paper-bride-horror-game

# 任选其一：
python3 -m http.server 8765     # Python
npx serve .                     # Node.js
php -S localhost:8765           # PHP
```

浏览器打开 http://localhost:8765 即可开始游戏。

### 手动发布到 GitHub Pages

推送到 `main` 或向它提交 PR 会运行 [CI](.github/workflows/ci.yml)，不会更新线上游戏。只想测试时，也可以在 Actions 中单独运行 **CI**。

需要上线时，进入 **Actions → [Deploy to GitHub Pages (manual)](.github/workflows/static.yml) → Run workflow**，选择 `main`，勾选发布确认后运行。工作流会重新检查选定提交，阻塞检查通过后从同一提交的干净副本打包并发布。其他分支和未勾选确认的运行会跳过发布。

### 运行测试与数据校验（可选，需 Node.js 20）

```bash
node test/run-all.mjs                        # 全部集成测试（启动/状态引擎/剧情/小游戏/死路检测）
node tools/validate_stories.mjs              # 剧情数据静态校验（场景链接、结局引用）
node tools/test_all_endings_reachability.mjs # 全结局可达性测试
```

CI 全流程见 [.github/workflows/ci.yml](.github/workflows/ci.yml)。渲染器、复活逻辑及浏览器 DOM 测试需要 jsdom，在仓库根目录运行 `npm install --no-save --no-package-lock --ignore-scripts jsdom@27.4.0`。

### 微信小游戏版本

```bash
node tools/bundle-stories-for-minigame.mjs   # 剧情改动后重新生成 stories-bundle.js
```

然后用微信开发者工具导入 minigame/ 目录（详见 minigame/README.md）。

## 📁 项目结构

```
paper-bride-horror-game/
├── index.html               # 游戏入口页面
├── styles.css               # 样式入口（@import 组合 css/ 各模块）
├── css/                     # 按模块拆分的样式（标题/游戏/特效/结局/成就/移动端等）
├── js/
│   ├── main.js              # ESM 入口：按序初始化所有子系统
│   ├── engine/              # 核心引擎（状态、效果、渲染、存档、结局、NPC、暂停等）
│   │   └── storyExtensions/ # 跨卷彩蛋扩展
│   ├── templates/           # 屏幕模板（标题/选卷/游戏/结局/浮层）
│   └── weapp-bridge.js      # 微信 WebView 桥接
├── achievements.js          # 成就系统与跨卷条件
├── sound.js                 # Web Audio 程序化音效
├── cg.js                    # CG 展示与残卷图鉴
├── currency.js              # 阴钱货币与阴市商店
├── stories/                 # 七卷剧情数据
│   ├── manifest.js          # 故事清单
│   ├── huimen/ 回门 · shouye/ 守夜 · xitai/ 戏台
│   ├── tishen/ 替身 · heniang/ 河娘 · hujia/ 狐嫁
│   └── ganshi/ 赶尸         # 每卷含 config/scenes/npcs/endings
├── assets/                  # 封面、立绘、CG 与商店图片
├── minigame/                # 微信小游戏版（Canvas 2D）
├── weapp/                   # 微信小程序 WebView 容器
├── test/                    # 集成测试（run-all.mjs 统一入口）
├── tools/                   # 剧情校验 / 可达性测试 / 打包等开发脚本（Node.js）
└── .github/workflows/       # 自动检查与手动发布到 GitHub Pages
```

## 📜 License

本项目采用 [MIT + NO CLAUDE License（MITNC-1.0）](LICENSE)（`LicenseRef-MITNC-1.0`）：对除 Anthropic, PBC 及其关联方与模型以外的所有人适用类 MIT 宽松条款。
