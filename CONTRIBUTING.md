# 贡献指南

感谢你关注 Starboard。提交 Issue 或 Pull Request 前，请先确认改动范围与现有产品语义一致。

## 本地验证

无需安装运行时依赖：

```bash
npm run build
npm run check
npm test
```

`npm run build` 会同时生成 DSH Web 的 `client.js` 和 DS Bot Desktop 的 `ui/index.js`；修改桌面适配层后必须跑 `.smoke-desktop.cjs`。

如果本机有 DS Bot：

```bash
node .verify-host-look.cjs /path/to/ds-bot/client.js
```

## 代码约定

- 不使用 JSX；使用宿主提供的 `React.createElement`。
- 不引入新的运行时依赖。
- 不使用 iframe、外部 CDN 或外部字体。
- 不直接修改 `client.js`；修改源码后运行 `npm run build`。
- `client.js` 是宿主加载入口，必须与源码一起提交。
- 数据只走 `POST /api/bot` 的读接口，不调用写接口。
- 可选槽位、服务和字段读取必须带兜底。
- 不把 `sessionId` 当作 `botId`。

## 产品语义

以下行为是 Starboard 的核心，不应在不知情的情况下改变：

- 只显示正在工作或等待协作的 Bot。
- 空闲 Bot 不上板。
- 同一任务的 Bot 成簇，独立任务分开。
- 只绘制当前派活与等待关系，不绘制历史边。
- 多个来源等待同一个目标时，所有等待关系都保留。
- 头像必须与 DS Bot 宿主同源，不使用首字母兜底。

## UI 改动

UI 改动需要同时考虑：

- 420–900px 侧栏宽度。
- 深浅色主题。
- 动效开关与 `prefers-reduced-motion`。
- 键盘焦点、控件语义与文字对比度。
- 会话头部和输入框右侧双入口不能丢失。

如果改变视觉方向，请先在 Issue 中说明目标和范围，避免与其他正在进行的设计工作冲突。

## Fixture 与隐私

- 测试和预览数据使用中性名称，例如 `Bot A`、`Bot B`、`Lead Bot`。
- 不提交真实 Bot 名、会话内容、用户截图或本机绝对路径。
- 不提交 `node_modules/`、`shots/`、`.tmp-*`、`.probe-*` 或 `.debug-*`。

## Pull Request

提交前请确认：

- [ ] `npm run build` 成功。
- [ ] `npm run check` 成功。
- [ ] `npm test` 全部通过。
- [ ] 如涉及头像逻辑，`.verify-host-look.cjs` 通过。
- [ ] 没有新增真实数据、密钥或本机路径。
- [ ] README / 架构文档已随行为变化更新。
