# Cookie 工具

Chrome / Edge 浏览器扩展：提取当前网页 Cookie 并自动复制到剪贴板；后台定时保持数据银行 session 活跃，减少闲置后需手动刷新页面的情况。

## 功能特性

- 弹窗内一键提取当前标签页 Cookie，自动复制到剪贴板
- 页面顶部 Toast 提示提取结果
- 数据银行 session 保活（默认每 8 分钟，可改为 5 / 10 分钟）
- 支持 Chrome 与 Edge（Manifest V3）

## 安装

本扩展未上架应用商店，需通过开发者模式安装。安装只需 3 步，无需解压 zip。

### 第一步：打包

双击项目根目录下的 `pack.bat`，或运行：

```bash
npm install
npm run pack
```

打包完成后生成 `dist/Cookie工具.zip`（`pack.bat` 会自动在资源管理器中选中该文件）。

### 第二步：打开扩展管理页

- Chrome：地址栏输入 `chrome://extensions` 回车
- Edge：地址栏输入 `edge://extensions` 回车

打开页面右上角的**开发者模式**开关。

### 第三步：拖拽安装

将 `dist/Cookie工具.zip` 直接拖入扩展管理页面，确认安装即可。

> Chrome 133 及以上版本需保持开发者模式开启，否则扩展会被自动禁用。

建议将扩展固定到工具栏：点击浏览器右上角「拼图」图标，找到「Cookie 工具」，点击图钉。

## 使用

### 提取 Cookie

1. 打开需要提取 Cookie 的网页（例如你已登录的任意网站）
2. 确保已登录账号（建议按 F5 刷新页面）
3. 点击浏览器右上角的扩展图标，打开弹窗
4. 点击「提取当前标签页 Cookie」
5. 弹窗显示「已复制 N 条 Cookie」且页面顶部闪现绿色提示后，Cookie 已写入剪贴板

### 数据银行保活

1. 在浏览器中登录 [数据银行](https://databank.tmall.com/)
2. 点击扩展图标，确认弹窗中「启用保活」已勾选（默认开启）
3. 扩展在后台通过定时任务执行保活，**不要求**数据银行标签页一直处于前台
4. 弹窗中可查看「上次保活」时间与结果；需要时可点「立即保活」

| 能做到 | 做不到 |
|--------|--------|
| 降低闲置导致的 session 过期 | 防止子账号在浏览器中退出登录 |
| 在 Chrome / Edge 内自动续 session | 阻止登录 Cookie 自然过期（数天~数周） |
| 登录态有效时后台保活 | 自动同步 Cookie 到其他程序 |

保活间隔请勿低于 5 分钟。若账号改密码、风控或强制下线，仍须重新登录。

## 开发

### 目录结构

```
CookieCopier/
├── src/
│   ├── background/       # Service Worker（Cookie 提取 + 保活）
│   ├── popup/            # 统一弹窗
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
- Cookie 提取：弹窗发消息 → `background/index.js` 读取 Cookie → 弹窗在获得 `clipboardWrite` 权限的扩展上下文中复制 → 成功后两次 `executeScript` 注入页面 Toast
- 注入脚本（`injected/copy-and-toast.js`）仅负责 Toast，须自包含，不能引用外部变量或使用 import
- 数据银行保活：定时请求首页与 `getSaasProjectInSameDepartment` 接口，由浏览器自动携带/更新 `db_base`、`db_smart` 等 session Cookie；未登录时自动跳过

## License

MIT
