# OpenMetaphysics

**[繁體中文](README.md) | [English](README.en.md)**

AI 時代最被低估、亦最為需要的學科。

線上版本：https://openmetaphysics.dawnstudio.app/

狀態：第一殿「咩係真」、第二殿「咩存在」、第三殿「心係乜」、第四殿「因果係乜」、第五殿「咩冇變」、第六殿「你自由嗎」及第七殿「真理係乜」已開放（2026-12-31）。三條橋樑已開通（2027-01-01）：各殿每一課均可在 OpenTeacher 反過來教，見 https://openteacher.dawnstudio.app/#path=openmetaphysics ；各課問題則在 OpenAcademy 隔一段漸長時間再問，見 https://openacademy.dawnstudio.app/learn/metaphysics ；另有三課與 OpenBook 一本書的說法互相連結，見 https://openbook.dawnstudio.app/the-secret#halls 。Dawn 各學堂的正門 OpenSchool，書架上亦有一道門通往各殿，見 https://openschool.dawnstudio.app/#shelf 。下一步：OpenBook 第二本書上線後，在書中重遇更多問題。

第一殿：https://openmetaphysics.dawnstudio.app/what-is-real

第二殿：https://openmetaphysics.dawnstudio.app/what-exists

第三殿：https://openmetaphysics.dawnstudio.app/what-is-a-mind

第四殿：https://openmetaphysics.dawnstudio.app/what-is-a-cause

第五殿：https://openmetaphysics.dawnstudio.app/what-stays-the-same

第六殿：https://openmetaphysics.dawnstudio.app/are-you-free

第七殿：https://openmetaphysics.dawnstudio.app/what-is-truth

來源：Dawn 紀錄中的創始構想檔案（2026-11-21）。

## 開發

- 測試：`node --test tests/*.test.mjs`，以及 `npm ci --prefix tests/browser && npm test --prefix tests/browser`（以 `BASE_URL=https://…` 測試線上版本）。
- 新殿堂：寫好內容檔，執行 `node scripts/new-hall.mjs <content.json>`（格式見 script 開首），於根目錄產生 `<slug>.html`；將它加入 `dawn-chrome.json` 與 `sitemap.xml`，以 `tests/browser/og.mjs` 繪製 `og-<slug>.png`，再執行 `node scripts/dawn-chrome.mjs sync`、`node scripts/lessons.mjs` 及 `dawn-publish.mjs sync .`。每項陳述只附一個標籤，見 `tests/halls.test.mjs`。
- `/lessons.json`（格式 `openmetaphysics.lessons/v1`）列出每一課，供其他 Dawn 產品讀取：id、連結、標題、陳述所附標籤、讀者問題、查核日期及出處。讀取者為 OpenTeacher（`src/lib/teachback.js`）、OpenAcademy（`learn/halls.js`）及 OpenBook（`halls.js`），三者每日各有 contract check。此檔由頁面生成：改動殿堂後執行 `node scripts/lessons.mjs`，否則 `tests/lessons.test.mjs` 會變紅。課堂 id 永久不變，因學習者的進度以它儲存。
- 以手機畫面查看頁面：`npm run look --prefix tests/browser -- <url> "<css selector>" [file.png]` 印出畫面文字，並儲存截圖。
- Push 至 `main` 即部署。
