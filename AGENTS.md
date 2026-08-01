# CookieCopier — Codex 工作说明

## 项目概览

这是一个 Chrome / Edge Manifest V3 扩展。用户点击工具栏图标后，扩展读取当前标签页的 Cookie 并复制到剪贴板。

## 目录结构

- `src/background/`：Service Worker；入口为 `index.js`，Cookie 读取逻辑在 `cookie-reader.js`
- `src/injected/`：注入到页面的复制与 Toast 脚本
- `src/icons/`：扩展图标
- `scripts/`：PowerShell 构建与打包脚本（`build.ps1`、`pack.ps1`）

## 实现约束

1. 两次 `chrome.scripting.executeScript` 调用不可合并：先以 `files: ['injected/copy-and-toast.js']` 注入并定义函数，再以 `func` 和 `args` 传递 Cookie 字符串。
2. `src/injected/` 内脚本必须完全自包含：不得使用 import，也不得依赖注入环境以外的变量。
3. 不得对 `chrome://` 或 `edge://` 页面执行注入。
4. 保持改动最小，不引入与需求无关的依赖或重构。
5. 除非代码本身难以理解，否则不要新增注释。

## 代码风格与验证

- 使用 Prettier：单引号、2 空格缩进、80 列行宽、保留分号。
- 修改 JavaScript 后运行 `npm run format`。
- 提交前运行 `npm run format:check`。
- 打包命令为 `npm run pack`，产物为 `dist/一键提取Cookie.zip`；Windows 下也可运行 `pack.bat`。

## Git 与开源发布

- 提交信息使用中文，格式为 `<类型>：<简要说明>`，例如 `修复：跳过受限页面`。
- 不在提交、文件内容或元数据中添加 Codex、Cursor 或其他 AI 工具的署名（包括 `Co-authored-by`）。
- 未经用户明确要求，不修改 Git 用户配置、不改写已推送历史、不创建 GitHub Release、不上传 Release 附件。
- 发布前检查并移除姓名、邮箱、电话、本地绝对路径、雇主或内部业务信息、密钥、Token、会话数据和设计源文件。
- 构建产物、依赖、IDE 配置及敏感文件应保持忽略，尤其是 `dist/`、`node_modules/`、`.cursor/`、`.env*` 和设计源文件。
- 可在发布前使用以下命令辅助检查：

  ```powershell
  git grep -iE "(@gmail|@qq|@163|@outlook|@hotmail|phone|手机|公司)" -- ':!node_modules' ':!vendor'
  git log --format="%an <%ae>" -5
  ```

## 仓库规则文件

本文件是本仓库的唯一 AI 协作说明。不要重新创建 `.cursor/` 规则文件；如需更新协作约束，直接修改本文件。
