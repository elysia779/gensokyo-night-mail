# 幻想乡夜邮

一只纸鹤，一封被夜雾洇花的家书。你有 90 秒从人间之里飞到博丽神社。躲开弹幕就能送达，贴近光弹才能读到信中的三句话。

**[在线试玩](https://gensokyo-night-mail.netlify.app/)**　·　[下载 Word 课程报告](https://github.com/elysia779/gensokyo-night-mail/raw/refs/heads/main/docs/report.docx)　·　[查看开发提示词](docs/prompts.md)

![雾之湖实机画面，纸鹤穿过两圈光弹，右侧信笺已显出全部三句话](docs/gameplay.png)

## 操作

请用电脑键盘游玩。离线时，下载并完整解压项目，双击 `index.html` 即可，无需启动服务器。

| 按键 | 作用 |
| --- | --- |
| 方向键 | 移动纸鹤 |
| Shift | 按住慢行，显示擦弹圈 |
| 空格 | 展翅清场，全程一次 |
| Esc | 暂停或继续 |

只有胸口的红点会受伤。让光弹进入虚线圈，避开红点，便能添墨。擦过的光弹变成金色，撞上它依然会扣耐久。每 6 点墨显出一句，集齐 18 点并安全送达就能获得“字迹如初”印章。

## 开发与验证

- [flight.js](flight.js) 负责三段弹幕、移动、碰撞、擦弹与结算判定。
- [game.js](game.js) 负责 Canvas 绘制、键盘控制、合成音效及本地纪录。
- [index.html](index.html) 和 [style.css](style.css) 定义页面结构及样式。场景图位于 [assets](assets/)。
- [课程报告](docs/report.docx) 记录了游戏界面、实际提示词、关键代码和关卡调整过程。

安装 Node.js 后，可在仓库根目录运行以下两条命令。测试无需额外依赖。

```sh
node tests/checks.cjs
node tests/route.cjs
```

第一条检查碰撞边界、受击优先、保护期、清场和结局。第二条模拟两条完整路线。贴边飞行得到 18 点墨迹，沿缺口中央飞行得到 0 点，两条路线均以 3 点耐久抵达。

## 创作说明

作者为 elysia779。《东方Project》非官方二次创作，原作归上海アリス幻樂団。作品用于课程学习与免费交流。Codex 辅助完成方案、代码、测试和文档，场景图由 AI 辅助生成，游戏内纸鹤与光弹为程序绘制。未使用原作游戏贴图或音乐。

[东方Project 二次创作指南](https://touhou-project.news/guideline/)

