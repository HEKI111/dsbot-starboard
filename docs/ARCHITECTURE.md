# 架构说明

## 1. 插件形态

Starboard 是面向 DS Bot 的轻量化前后端协作看板插件：

- `index.js` 通过 DS Bot 官方插件 SDK（`dsBotPlugins` + `connection`）注册只读 `GET /api/dsbot-starboard/private-delegations`，不修改 DS Bot 源码。
- 前端运行时逻辑在 `client.js`（DSH Web/Desktop）和 `ui/index.js`（DS Bot Desktop App），均由构建脚本从同一套源码内联成单一产物。
- 业务数据只通过同源 `POST /api/bot`（`state` / `room-chat` / `chat` / 按需 `usage` 与 `run-stats`）及上述只读路由读取，不调用任何写接口。
- 舞台星空、星轨、舱体光晕、声呐涟漪与体积发光彗尾光束由全局共享单上下文 WebGL 引擎（`starboard-gl.js`）绘制，自动支持 Canvas 2D 与 SVG 兜底。

## 2. 数据流

```text
POST /api/bot · state
  → 缓存 bots / rooms / revision
  → 读取 work / activity
  → activeRoomIdsOf / activeBotIdsOf
  → 按需拉取 room-chat / chat
  → buildActiveBoard
  → BoardView
```

### 2.1 完整与增量状态

DS Bot 的 `state` 在数据未变化时可能只返回 `work` / `activity`，不再重复 `bots` / `rooms`。插件通过 `boardBaseFromState()` 保留上一次完整清单，避免活跃 Bot 被误判为未知 ID。

如果旧版 DS Bot 不支持 `since`，`askState()` 会自动退回不带 `since` 的全量请求。

### 2.2 活跃聚合

`active-data.js` 负责：

- 从 `work.bots`、`work.rooms`、`work.waiting`、`activity` 收集活跃 Bot。
- 将 `session-<uuid>` 与短 UUID 归一化。
- 按房间、私聊派活和等待关系合并任务图簇。
- 用当前工作的起始时间过滤旧消息，避免历史关系重新合并当前任务。
- 将等待关系保存为“来源 → 目标”，支持多个来源等待同一个目标。

### 2.3 关系语义

- 当前派活：真实消息中的 `@` 关系。
- 等待回执：`work.waiting` 生成的 synthetic 事件。
- 历史边：活跃视图不绘制。

## 3. 文件结构

| 文件 | 职责 |
|---|---|
| `ui.js` | 面板外壳、可见性感知轮询、稳态零重建、按需遥测拉取、主题/动效/遥测/筛选状态与宿主槽位接线 |
| `active-data.js` | 活跃任务聚合、ID 归一化、模型名解析、Token 用量与 `run-stats` 聚合、任务分组与等待关系 |
| `global-data.js` | 全局聚合回归、提及解析、事件转换 |
| `starboard-gl.js` | 单共享上下文 WebGL GPU 舞台渲染引擎（星空、轨道、光晕、声呐波、预细分体积发光彗尾光束）与 Canvas 2D 降级 |
| `board-view.js` | 星轨蜂巢布局、遥测胶囊避让、PR #2 待命回退、悬停聚焦与详情浮卡、角色舱体、待机坞、样式文本 |
| `board-model.js` | 当前架构不再使用，已移除 |
| `characters-view.js` | 角色 SVG 渲染与宿主同源头像派生 `hostLookOf` |
| `characters-data.js` | DS Bot 原生角色数据 |
| `design-tokens.js` | 主题与视觉令牌 |
| `.build-client.cjs` | 将源码内联为 `client.js` |
| `.test-harness.cjs` | 在内存中装载数据层，避免测试临时文件 |
| `.smoke-hive.cjs` | 布局、光束、角色渲染与根组件回归 |
| `.smoke-active.cjs` | 活跃任务与等待关系回归 |
| `.smoke-global.cjs` | 全局聚合、头像与空间回归 |
| `.smoke-mention.cjs` | `@` 提及与全局序号回归 |
| `.verify-build.cjs` | 构建产物与宿主接线审计 |
| `.verify-host-look.cjs` | 与宿主 DS Bot 头像派生算法比对 |

## 4. 宿主接线

`ui.js` 末尾的 `boardPlugin.apply()` 注册：

- 会话头部：`conversation.session.header.utilities`
- 输入框右侧：`conversation.input.right`
- 原生右栏：`sidebarRightTabs` / `sidebarRight`
- 右栏页签内容：`sidebar.right.pane.tab`
- 右栏页签标题：`sidebar.right.pane.tab.title`
- 会话跳转：优先命中 DS Bot 侧栏原生 `[data-bot-id]` / `[data-room-id]` 按钮（支持 Bot 与群聊卡片标题跳转并自动落到最新上下文分片），异步 `ctx.inject(['uiWorkspace'])` 的 `uiWorkspace.openSession` 作为兜底。
- 隐藏会话零开销：`BoardView` 通过 `ResizeObserver` + `IntersectionObserver` 感知 DSH `keepMounted` 旧会话的隐藏态，自动暂停后台轮询、Telemetry 拉取与 WebGL 渲染。

所有可选槽位与服务都有降级保护；单个入口注册失败不会阻止其他入口。

## 5. 构建顺序

`.build-client.cjs` 的内联顺序是：

1. `design-tokens.js`
2. `characters-data.js`
3. `characters-view.js` + `starboard-gl.js` + `board-view.js`
4. `global-data.js`
5. `active-data.js`
6. `ui.js`

`hostLookOf` 必须在工厂顶层暴露给数据层使用，否则节点生成时会报 `hostLookOf is not defined`。

## 6. localStorage 键

| 键 | 用途 |
|---|---|
| `__dsbotBoardTheme` | 手动主题选择 |
| `__dsbotBoardMotion` | 动效开关 |
| `__dsbotBoardTelemetry` | 头像下方 AI 模型与 Token 消耗显示开关 |
| `__dsbotBoardScope` | 当前任务筛选 |
| `__dsbotBoardNativeOpened:v4` | 是否已自动打开过右栏 |
| `__dsbotBoardProbe` | 最近一次取数/注册探针，用于故障排查 |

旧键名继续保留，避免包名从 `@local/dsbot-board` 改为 `dsbot-starboard` 后重置用户设置。

## 7. DS Bot Desktop 适配

DS Bot Desktop App 不挂载 DSH Web 客户端，因此包内额外提供 `dsBot.ui` 入口：

- `desktop-adapter.js`：把 DSH 槽位接线替换为 `ctx.slot('sidebar.right.pane.tab', ...)`。
- `ui/index.js`：由 `.build-desktop.cjs` 从同一套数据层与视图源码生成。
- `ui/manifest.json`：支持 drop-in 到 `<DSH_HOME>/ui-plugins/dsbot-starboard/`。
- 主题通过 `--bt-*` 令牌映射到 Starboard 的 `--dsb-*` 变量。
- 会话跳转使用 Desktop App 传入的 `actions.openSession`。
- Desktop 的 React 服务没有 `useLayoutEffect` 时，适配层回退到 `useEffect`。

已在 DS Bot Desktop App 0.4.7 的隔离 profile 中验证：`dsBot.ui` 加载、右栏 Starboard 页签、2 个活跃 Bot 成图、节点点击跳转会话均正常。

## 8. 兼容性契约

- 插件不绑定任何开发者本地 Bot、会话、用户 ID 或文件路径；所有数据来自当前宿主 DS Bot 的同源 `/api/bot`。
- `sessionId !== botId`，不能把会话 ID 当作 Bot ID。
- `state.work` / `state.activity` 的字段可能随 DS Bot 版本变化，读取必须带兜底。
- 已核对 DS Bot 0.4.3 与 0.4.6：`state` 的完整/增量回答结构一致，头像派生常量和算法一致。
- 头像派生算法与宿主 `ds-bot/client.js` 耦合，升级 DS Bot 后必须运行 `.verify-host-look.cjs`。
- 插件同时支持 DSH Web UI / DSH Desktop 和 DS Bot Desktop App 的 `dsBot.ui` 形态；两套入口复用同一份数据与视图源码。
- 公开发布前仍应在干净 profile 上做一次“安装 DS Bot → 安装Starboard → 读取该 profile 数据”的端到端验证。
