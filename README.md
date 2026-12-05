# Starboard

Starboard 是一个运行在 DeepSeek Harness（DSH）中的 DS Bot 协作看板插件。它把团队当前的实时协作状态绘制成一张实时关系图：谁在工作、谁在等谁、哪些 Bot 正在围绕同一个任务协作。

它不是聊天记录页，也不是所有 Bot 的静态名录。只有正在工作或等待协作的 Bot 会出现；独立任务会分开呈现，历史关系不会混入当前任务。

## 功能

- 实时活跃任务视图：只显示工作、思考、等待或需要处理的 Bot。
- 按任务成簇：同房、私聊派活和等待关系连成独立图簇。
- 当前关系表达：只绘制当前派活与等待回执，不绘制历史边。
- 原生 Bot 形象：与 DS Bot 宿主使用同一套头像派生算法，不使用首字母兜底。
- 直接进入会话：点击 Starboard 节点打开对应 Bot 会话。
- 深浅色主题、动效开关、窄栏适配与键盘可访问性。
- 双入口：会话头部、输入框右侧，以及 DSH 原生右侧栏。

## 先安装 DS Bot

Starboard 是 DS Bot 的插件，不是独立应用。请先安装并启用 DS Bot：

- **官网桌面版**：从 [dsbot.app](https://dsbot.app) 下载 Windows、macOS 或 Linux 桌面版；桌面版已内置 DSH。
- **DSH 插件市场**：在 DSH 的插件管理器中搜索 `ds-bot`，安装并启用。DSH Desktop 的路径是 **Plugins → Add plugin**。

安装 DS Bot 后，请至少配置一个可用模型，并确认当前使用的是 DSH Web GUI / desktop profile。

> 支持范围：Starboard 支持 DSH Desktop / DSH Web GUI 中的 DS Bot 插件，也支持 DS Bot 官网独立桌面版的 `dsBot.ui` 插件形态。

## 运行环境

- 支持 **DSH Desktop（DeepSeek Harness.exe）的 desktop profile + DS Bot 插件**。
- 支持 **DSH Web GUI + DS Bot 插件**。
- 支持 **DS Bot Desktop App 0.4.7+** 的 `dsBot.ui` 插件形态。
- DS Bot 0.4.x；当前已在 DS Bot 0.4.3 上验证，并核对了 DS Bot 0.4.6 的 `state` 合约与头像派生算法。

## 数据来源与隐私

Starboard 不包含任何本地 Bot 名、Bot ID、会话内容或本机路径。安装后，它读取的是**当前宿主 DS Bot 自己的**同源 `POST /api/bot` 数据：

- `state`：当前 Bot、房间、实时 work/activity。
- `room-chat`：活跃群聊的最近上下文。
- `chat`：活跃私聊的最近上下文。

因此其他用户安装 DS Bot 后再安装 Starboard，Starboard 会直接结合他们自己的 DS Bot 数据，而不是读取开发者的数据。插件不会向外部服务发送这些数据；持久化只使用浏览器 localStorage 保存主题、动效、筛选和右栏打开状态。

## 安装 Starboard

本项目只通过 GitHub Release 分发，不发布 npm。

1. 从 [Releases](https://github.com/HEKI111/dsbot-starboard/releases) 下载最新的 `dsbot-starboard-vX.Y.Z.zip`。
2. 解压到本地目录。
3. 在**同一个 DSH profile** 中安装到目标 profile，例如：

```bash
dsh plugin --profile <profile> add /path/to/dsbot-starboard
```

`desktop` profile 由 Electron 管理，不能直接用 CLI 安装；这种情况请使用 DSH 插件管理器安装本地 bundle。其他 profile 可按上面的命令安装。
4. 完全重启 DSH。
5. 在会话头部或输入框右侧点击 Starboard 入口；右侧栏会自动出现 Starboard 页签。

如果升级后入口没有出现，先确认 DS Bot 与 Starboard 都已安装并启用，然后完全重启 DSH 或 DS Bot Desktop App。

## DS Bot Desktop App

DS Bot Desktop App 使用独立的 `dsBot.ui` 插件入口，但复用同一套 Starboard 数据与视图：

- **Bundle 安装**：在 DS Bot Desktop App 的插件管理中安装同一个 `dsbot-starboard` bundle，`dsBot.ui` 会自动加载。
- **Drop-in 安装**：把本包的 `ui/` 目录复制到 `<DSH_HOME>/ui-plugins/dsbot-starboard/`。
- **打开方式**：按 `Ctrl + Shift + \\` 打开右栏，点「新标签页」→「Starboard」。
- **会话跳转**：点击星图节点会通过 Desktop App 的 `actions.openSession` 打开对应 Bot。

已在 DS Bot Desktop App 0.4.7 的隔离 profile 中验证：插件加载、右栏页签、活跃任务成图和节点跳转均正常。

## 使用

- Starboard 只显示当前活跃任务参与者。
- 同一个任务中的 Bot 会连成一簇；多个独立任务会分区显示。
- 实线光束表示当前派活，等待光束表示回执关系。
- 点击节点打开对应 Bot 会话。
- 顶部控件可切换深浅色、动效和任务筛选。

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

修改源码后必须重新构建 `client.js`，不要手改构建产物。

## 兼容性

- DS Bot 的 `state` 接口在不同版本中可能返回完整数据或增量数据；插件会缓存完整 Bot/房间清单，并在 `since` 不被支持时自动退回全量轮询。
- 头像派生算法与 DS Bot 宿主耦合。升级 DS Bot 后应运行 `.verify-host-look.cjs`；如果不一致，需要同步 `characters-view.js` 中的 `HOST_*` 常量与算法。
- 可选槽位或侧栏服务缺失时，插件会降级运行，不影响其他已注册入口。

## 故障排查

### 入口不见了

- 确认 DS Bot 已安装并启用。
- 确认 Starboard 已安装并启用。
- 确认当前是 DSH Web GUI / desktop profile。
- 完全重启 DSH，而不是只刷新页面。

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

## 文档

- [架构说明](docs/ARCHITECTURE.md)
- [贡献指南](CONTRIBUTING.md)

## 许可

[MIT](LICENSE)
