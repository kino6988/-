# 找停車場

輸入地址、地標、店名或用目前位置，找全台灣附近的停車場，再開啟 Google 或 Apple 地圖導航。純靜態網站，推送到 main 後 GitHub Pages 會自動更新。

## 檔案
- `core.js` 純計算（搜尋、地址換算、排序）；`app.js` 畫面；`sw.js` 離線快取，更新檔案時，`version.txt`、`app.js` 的 `VER`、`index.html` 的 `?v=`、`sw.js` 的快取名稱要一起加 1
- `lots.json` 停車場；`poi.json` 地標；`shops/` 店家；`roads.json` 路名；`addr/` 各縣市門牌

## 從其他 App 帶入地點
網址後面加上 `#` 和展開後的 Google 地圖網址，就會直接顯示那個地點附近的停車場。iPhone 捷徑的設定步驟在頁面最下方。

## 資料來源與授權
- 台北市、新北市、桃園市、台中市、嘉義市、基隆市政府停車場開放資料；交通部觀光署景點資料（政府資料開放授權條款）
- © OpenStreetMap contributors（ODbL）；Overture Maps Foundation（地點與門牌）
- 地圖元件 Leaflet 1.9.4（BSD-2-Clause，見 `vendor/`）；底圖由 OpenStreetMap 提供

## 限制
- 沒有即時空位。其他縣市的停車場來自地圖標示，費率與車位數多半不明，請以現場為準。
- 宜蘭縣、南投縣、嘉義市、連江縣沒有門牌資料，只能用地標或店名搜尋。
