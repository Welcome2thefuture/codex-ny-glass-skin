# Codex 纽约双城玻璃皮肤 (New York Glass Skin)

Codex / ChatGPT macOS 客户端的半透明磨砂玻璃皮肤与实时热加载注入器，基于纽约曼哈顿晚霞背景图（`Codex.png`）与深紫通透玻璃质感面板设计。

## 包含文件

- `glass.css`：玻璃面板、磨砂模糊、设置页与对话区高对比度文字与按钮样式（含设置页白底卡片与控件统一玻璃化）
- `panels.mjs`：DOM 区域识别（侧栏、输入区、设置页浅色元素自动标记）与样式热注入脚本
- `live.mjs` / `pipe.cjs`：CDP 管道通信与实时热重载守护进程（修改 `glass.css` 或 `panels.mjs` 后自动刷新）
- `nyglass-guard.mjs`：macOS 后台守护脚本（配合 `LaunchAgent` 使用，从原图标启动时自动升级为带皮肤版本；自动按目录壁纸与当前用户主目录适配）
- `Codex.png`：纽约曼哈顿晚霞背景壁纸
- `launch.sh` / `启动Codex.command`：一键启动脚本
- `Codex实机验收.txt`：实机验收记录

## 使用方式

1. 完全退出当前正在运行的 ChatGPT / Codex 客户端。
2. 双击或运行 `./启动Codex.command` 启动带皮肤的版本。
3. 如需恢复原生外观，正常退出后从原应用图标启动即可。
