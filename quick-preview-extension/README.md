# DLook 快速预览（Quick Preview）

在任意网页上把鼠标停在 DLsite 作品编号（`RJ`/`BJ`/`VJ` + 6～10 位数字）或 DLsite 作品链接上，即可弹出作品卡片：封面、标题、社团、声优等制作人员、发售日、评分、销量、现价、折扣和 DLook 记录的历史最低价。数据来自 [DLook](https://dlook.site/)。

- 只支持 Chrome 和 Edge（版本 116 及以上）。
- 在 DLsite 和 DLook 网站上不启用；DLsite 站内的史低和比价功能请使用 DLook 主扩展。
- 不上架应用商店，只通过 GitHub Release 分发。

## 安装

1. 在 [Releases](https://github.com/CbShuiMu/DLook/releases) 中找到标签为 `quick-preview-v…` 的版本，下载 `dlook-quick-preview-<版本>.zip`。
2. 解压到一个固定的位置（之后不要删除或移动这个文件夹）。
3. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启右上角（Edge 为左侧）的“开发者模式”。
4. 点击“加载已解压的扩展程序”，选择解压出来的 `dlook-quick-preview-<版本>` 文件夹。

## 更新

扩展每天检查一次新版本，有新版本时图标上会显示 `NEW`，点击图标可以看到下载链接。更新方法：下载新 zip，解压覆盖原来的文件夹，然后在扩展页面点击该扩展的“重新加载”按钮。

## 设置

点击扩展图标：
- **启用快速预览**：总开关。
- **在 当前网站 上启用**：只对当前网站关闭或开启。

## 隐私说明

- 扩展只把页面上识别到的作品编号发送给 `dlook.site` 查询，不发送网页地址、网页内容或任何个人信息，请求不携带 Cookie。
- 每天访问一次 `api.github.com` 检查新版本。
- 点击“图片分享”时，会从 `img.dlsite.jp`（或 `dlook.site`）下载该作品封面，在本地生成分享图；二维码也在本地生成（`vendor/qrcode.js`，MIT 许可）。

## 开发

```powershell
python scripts/pack_quick_preview.py
```

打包结果在 `exports/quick-preview/`。发布 Release 时，标签必须是 `quick-preview-v<manifest 中的版本号>`，否则扩展的更新检查找不到。
