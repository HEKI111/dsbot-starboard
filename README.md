# Starboard

[![npm version](https://img.shields.io/npm/v/dsbot-starboard.svg)](https://www.npmjs.com/package/dsbot-starboard)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Starboard 是一个面向 DS Bot 的协作看板插件，可运行在 DeepSeek Harness（DSH）Desktop / Web GUI，以及 DS Bot Desktop App 中。它把团队当前的实时协作状态绘制成一张关系图：谁在工作、谁在等谁、哪些 Bot 正在围绕同一个任务协作。

它不是聊天记录页，也不是所有 Bot 的静态名录。只有正在工作或等待协作的 Bot 会出现；独立任务会分开呈现，历史关系不会混入当前任务。

## 功能

- **GPU 加速星轨渲染**：内置单共享上下文 WebGL 渲染引擎（自动降级 Canvas 2D / SVG），彻底移除高开销 SVG 滤镜与离屏模糊，并在隐藏页签或暂停动效时自动停帧。
- **AI 模型与 Token 遥测**：顶部日/夜切换按钮前提供一键开关，开启后在每个机器人头像下方展示所用 AI 模型与今日/当前会话 Token 消耗，支持悬停查看输入/输出/缓存命中率与上下文占比。
- **实时活跃任务视图**：只显示工作、思考、等待回执、待确认（审批）或故障的 Bot；无显式活跃状态的节点默认显示「待命」而非误报「工作中」；等待用户确认/批准显示为独立的琥珀色「待确认」角标与浮卡说明，绝不误标红「失败」。
- **悬停聚焦与关系追踪**：悬停或键盘聚焦任一节点时，高亮关联光束与协作成员，并在舞台内弹出详情浮卡；支持高亮当前正在查看的会话。
- **按任务成簇**：同房、私聊派活（支持多跳链根发起人识别）和等待关系连成独立图簇。
- **当前关系表达**：只绘制当前派活与等待回执，不绘制历史边。
- **原生 Bot 形象**：与 DS Bot 宿主使用同一套头像派生算法，不使用首字母兜底。
- **直接进入会话**：点击 Bot 头像、底部待命栏或群聊卡片标题即可直达对应会话（优先触发 DS Bot 侧栏原生切换，`uiWorkspace.openSession` 自动兜底）。
- **主题与动效**：深浅色主题、动效开关、窄栏适配与键盘可访问性。
- **多个入口**：会话头部、输入框右侧，以及 DSH 原生右侧栏。
- **美观**：是的，它很好看。
- **美矣**：然，诚美也。
- **Good-looking**: Yes, it looks very good.
- **美しい**：はい、とても美しいです。
- **예쁘다**: 네, 정말 예쁩니다.
- **Красиво**: да, выглядит очень красиво.
- **Beau** : oui, c'est très beau.
- **Se ve bien**: sí, se ve muy bien.

## 支持环境

| 环境 | 支持方式 |
| --- | --- |
| DSH Desktop + DS Bot 插件 | 支持，入口位于会话头部、输入框右侧和原生右侧栏 |
| DSH Web GUI + DS Bot 插件 | 支持 |
| DS Bot Desktop App 0.4.7+ | 支持 `dsBot.ui` 插件形态，入口位于原生右侧栏 |

Starboard 需要 **DS Bot 0.4.7+**；私聊委派关系通过 DS Bot 官方插件 SDK 读取，不要求修改 DS Bot 源码。

Starboard 是 DS Bot 的插件，不是独立应用。使用前必须先安装并启用 DS Bot：

- **官网桌面版**：从 [dsbot.app](https://dsbot.app) 下载 Windows、macOS 或 Linux 桌面版；桌面版已内置 DSH。
- **DSH 插件市场**：在 DSH 的插件管理器中搜索 `ds-bot`，安装并启用。DSH Desktop 用户可在插件管理器中选择 **Add plugin**。

安装 DS Bot 后，请至少配置一个可用模型。

## 安装 Starboard

本项目通过 [GitHub Release](https://github.com/HEKI111/dsbot-starboard/releases) 和 [npm](https://www.npmjs.com/package/dsbot-starboard) 分发，npm 包名为 `dsbot-starboard`。

### 通过 GitHub Release 安装

1. 从 [Releases](https://github.com/HEKI111/dsbot-starboard/releases) 下载最新的 `dsbot-starboard-vX.Y.Z.zip`。
2. 解压到本地目录。
3. 在**同一个 DSH profile** 中安装到目标 profile，例如：

   ```bash
   dsh plugin --profile <profile> add /path/to/dsbot-starboard
   ```

   `desktop` profile 由 Electron 管理，不能直接用 CLI 安装；这种情况请使用 DSH 插件管理器安装本地 bundle。其他 profile 可按上面的命令安装。
4. 完全重启 DSH。
5. 在会话头部或输入框右侧点击 Starboard 入口；右侧栏会出现 Starboard 页签。

如果升级后入口没有出现，先确认 DS Bot 与 Starboard 都已安装并启用，然后完全重启 DSH 或 DS Bot Desktop App。

### 通过 npm 安装

在目标 DSH profile 目录中执行：

```bash
npm install dsbot-starboard
```

安装后同样需要完全重启 DSH 或 DS Bot Desktop App。

## DS Bot Desktop App

DS Bot Desktop App 使用独立的 `dsBot.ui` 插件入口，但复用同一套 Starboard 数据与视图：

- **Bundle 安装**：在 DS Bot Desktop App 的插件管理中安装同一个 `dsbot-starboard` bundle，`dsBot.ui` 会自动加载。
- **Drop-in 安装**：把本包的 `ui/` 目录复制到 `<DSH_HOME>/ui-plugins/dsbot-starboard/`。
- **打开方式**：按 `Ctrl + Shift + \` 打开右栏，点「新标签页」→「Starboard」。
- **会话跳转**：点击星图节点会通过 Desktop App 的 `actions.openSession` 打开对应 Bot。

## 使用

- Starboard 只显示当前活跃任务参与者。
- 同一个任务中的 Bot 会连成一簇；多个独立任务会分区显示。
- 实线光束表示当前派活，等待光束表示回执关系。
- 点击节点打开对应 Bot 会话。
- 顶部控件可切换深浅色、动效和任务筛选。

## 数据来源与隐私

Starboard 不包含任何开发者本地 Bot 名、Bot ID、会话内容或本机路径。安装后，它读取的是**当前宿主 DS Bot 自己的**同源 `POST /api/bot` 数据：

- `state`：当前 Bot、房间、模型目录与实时 work/activity。
- `room-chat`：活跃群聊的最近上下文。
- `chat`：活跃私聊的最近上下文。
- `usage` / `run-stats`：仅在用户点击开启模型与 Token 遥测开关后按需读取，用于展示各 Bot 的 Token 消耗、缓存命中率与上下文占比。
- `GET /api/dsbot-starboard/private-delegations`：Starboard 通过 DS Bot 官方插件 SDK 读取的只读私聊委派关系；调用方或被调用方为 Private Bot 的关系会被排除。

因此其他用户安装 DS Bot 后再安装 Starboard，Starboard 会直接结合他们自己的 DS Bot 数据，而不是读取开发者的数据。插件不会向外部服务发送这些数据；持久化只使用浏览器 localStorage 保存主题、动效、筛选和右栏打开状态。

## 验证

Starboard 的开发回归包括：

```bash
npm run build
npm run check
npm test
```

测试覆盖活跃任务聚合、独立任务分簇、等待关系、增量轮询、主题切换、桌面适配入口、会话跳转桥接和构建产物一致性。

隔离沙箱中还完成了以下真机验证：

- DS Bot Desktop App 0.4.7 的 `dsBot.ui` 加载与右栏 Starboard 页签。
- 6 个 Bot 分成 3 个独立任务，Starboard 显示 `3 个任务 · 6 Bot 在岗`。
- 点击节点成功跳转到对应 Bot 会话。
- Desktop 主题按钮切换后，实际颜色令牌随深浅色变化。

> 验证边界：桌面 UI 使用 DS Bot Desktop 自带的 Host 引擎 + 浏览器完成；Electron 外壳本身尚未完成验证。

## 不做什么

- 不做聊天记录归档或历史回放。
- 不展示所有 Bot 的静态名录；空闲 Bot 不会占据活跃任务图。
- 不读取其他宿主或开发者机器上的 DS Bot 数据。
- 不把数据发送到外部服务。
- 不向宿主侧栏注入全局 CSS，也不修改其他插件或 DS Bot 原生界面。

## 开发

无需安装运行时依赖。

```bash
npm run build
npm run check
npm test
```

如果本机安装了 DS Bot，可额外校验头像派生算法是否仍与宿主一致：

```bash
node .verify-host-look.cjs /path/to/ds-bot/client.js
```

修改源码后必须重新构建 `client.js` 和 `ui/index.js`，不要手改构建产物。

## 兼容性

- DS Bot 的 `state` 接口可能返回完整数据或增量数据；插件会缓存完整 Bot/房间清单，并在 `since` 不被支持时自动退回全量轮询。
- 增量回答出现新的活跃空间时，插件会补拉该空间的实时上下文，避免派活关系延迟到下一次全量轮询才出现。
- 头像派生算法与 DS Bot 宿主耦合。升级 DS Bot 后应运行 `.verify-host-look.cjs`；如果不一致，需要同步 `characters-view.js` 中的 `HOST_*` 常量与算法。
- 可选槽位或侧栏服务缺失时，插件会降级运行，不影响其他已注册入口。

## 故障排查

### 入口不见了

- 确认 DS Bot 已安装并启用。
- 确认 Starboard 已安装并启用。
- 确认当前是支持的环境。
- 完全重启 DSH 或 DS Bot Desktop App，而不是只刷新页面。

### 看板空白

- 打开浏览器开发者工具，检查 `/api/bot` 的 `state` 请求是否成功。
- 查看 `localStorage.__dsbotBoardProbe`，里面记录了最近的取数与注册探针。
- 确认 DS Bot 的 `state.work` / `state.activity` 中有活跃 Bot。

### 头像与 DS Bot 列表不一致

运行：

```bash
node .verify-host-look.cjs /path/to/ds-bot/client.js
```

如果失败，说明 DS Bot 升级后头像派生算法发生了变化，需要同步本插件的 `HOST_*` 实现。

### 右栏没有自动打开

删除以下 localStorage 键后刷新：

```text
__dsbotBoardNativeOpened:v4
```

## 声明

这是第一个开源项目，主要使用 AI 辅助开发，可能仍有考虑不周或实现不足的地方。欢迎通过 Issue 或 Pull Request 指出问题、提出建议。

如果这个项目对你有帮助，也欢迎点一个 Star。

## 文档

- [架构说明](docs/ARCHITECTURE.md)
- [贡献指南](CONTRIBUTING.md)

## 许可

[MIT](LICENSE)
