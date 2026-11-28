# Windows 11 Web Edition

🌐 **Live Demo**: [https://windows.wusper.com](https://windows.wusper.com)

一個純前端打造的 **Windows 11 網頁版體驗**，部署於 Cloudflare Pages，完整還原 Fluent Design（Mica / Acrylic 毛玻璃）、首次開機引導（OOBE）、鎖定畫面、視窗管理系統與多款內建應用程式（含多分頁 Google Chrome）。

## ✨ 功能特色

- **開機與首次開機引導 (OOBE)**：首次進入自動播放 Windows 11 開機畫面、地區/鍵盤/帳戶/隱私設定精靈、「嗨 / 正在為你準備就緒」動態漸層過場與 Web Audio 開機音效（可在「設定 > 系統」或鎖定畫面隨時重播）。
- **高擬真桌面與動畫**：Windows 11 Bloom 原版深淺桌布、桌面圖示、框選（Marquee Selection）、右鍵 Fluent 選單、工作列（置中圖示、開啟指示條、小工具天氣、快速設定、通知中心與月曆）。
- **完整視窗管理員**：拖曳、8 方向縮放、最小化/最大化/關閉彈簧動畫、螢幕邊緣自動貼齊（Aero Snap），以及懸停最大化按鈕即可開啟的 **Windows 11 貼齊版面（Snap Layouts）**。
- **Google Chrome 瀏覽器**：多分頁管理、網址列與搜尋引擎整合、書籤列、Google 新分頁捷徑、前進/後退/重整，並附有 X-Frame-Options 提示與新分頁直開功能。
- **內建應用程式與本機虛擬檔案系統 (`localStorage`)**：
  - 檔案總管（支援新增/刪除/資源回收筒還原）
  - 系統設定（即時切換深色/淺色模式、6 款原版桌布、更改使用者名稱、重跑 OOBE）
  - 記事本（支援 `Ctrl+S` 存檔至虛擬檔案系統）
  - 小算盤、終端機（PowerShell 模擬指令）、小畫家（可存檔至圖片）、相片（可設為桌布）、時鐘（含碼錶）、工作管理員（即時圖表與結束工作）。

## 🚀 本地執行

本專案無須任何建置步驟（Zero-build ES Modules），直接以靜態伺服器啟動即可：

```bash
python3 -m http.server 8080
```

## 📄 授權與致謝

- 程式碼採用 [MIT License](LICENSE) 開源。
- 部分 Windows 11 桌布與系統圖示素材參考自開源社群 [win11React](https://github.com/blueedgetechno/win11React)（僅供學習與展示用途，Windows 11 與 Google Chrome 商標歸 Microsoft 與 Google 所有）。
