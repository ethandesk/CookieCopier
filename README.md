# 一键提取 Cookie

Chrome / Edge 浏览器扩展，点击工具栏图标即可提取当前网页的 Cookie 并自动复制到剪贴板。

## 功能特性

- 一键提取当前标签页 Cookie
- 自动复制到剪贴板
- 页面顶部绿色 Toast 提示
- 支持 Chrome 与 Edge（Manifest V3）

## 安装

本扩展未上架应用商店，需通过开发者模式安装。安装只需 3 步，无需解压 zip。

### 第一步：打包

双击项目根目录下的 `pack.bat`，或运行：

```bash
npm install
npm run pack
```

打包完成后生成 `dist/一键提取Cookie.zip`（`pack.bat` 会自动在资源管理器中选中该文件）。

### 第二步：打开扩展管理页

- Chrome：地址栏输入 `chrome://extensions` 回车
- Edge：地址栏输入 `edge://extensions` 回车

打开页面右上角的**开发者模式**开关。

### 第三步：拖拽安装

将 `dist/一键提取Cookie.zip` 直接拖入扩展管理页面，确认安装即可。

> Chrome 133 及以上版本需保持开发者模式开启，否则扩展会被自动禁用。

建议将扩展固定到工具栏：点击浏览器右上角「拼图」图标，找到「一键提取Cookie」，点击图钉。

## 使用

1. 打开需要提取 Cookie 的网页（例如你已登录的任意网站）
2. 确保已登录账号（建议按 F5 刷新页面）
3. 点击浏览器右上角的扩展图标
4. 页面顶部闪现绿色提示「提取并复制Cookie成功」
5. Cookie 已在剪贴板中，可直接粘贴使用

首次点击时，部分网站可能提示「想要查看复制到剪贴板的文本和图像」，请选择**允许**。

## 开发

### 目录结构

```
CookieCopier/
├── src/
│   ├── background/       # Service Worker
│   ├── injected/         # 注入到页面的脚本
│   ├── icons/            # 扩展图标
│   └── manifest.json
├── scripts/              # PowerShell 构建脚本
├── pack.bat              # Windows 一键打包
└── package.json
```

### 常用命令

| 命令 | 说明 |
|------|------|
| `npm run build` | 构建到 `.staging/` |
| `npm run pack` | 构建并打包为 zip |
| `npm run format` | Prettier 格式化 JS |
| `npm run format:check` | 检查格式 |

### 代码规范

- Prettier：单引号、2 空格缩进、80 字符行宽
- 不加代码注释
- 改动后运行 `npm run format`

## 技术说明

- **Manifest V3** + ES Module Service Worker
- 点击图标 → `background/index.js` 读取 Cookie → 两次 `executeScript` 注入页面脚本完成复制与 Toast 提示
- 注入脚本（`injected/copy-and-toast.js`）须自包含，不能引用外部变量或使用 import

## License

MIT
