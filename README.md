# Fire Rescue • Phoenix — Amazfit Balance 動態錶盤

專為 **華米 Amazfit Balance（480×480，Zepp OS 3.x）** 打造的火焰鳳凰動態數位錶盤。

![Preview](preview_full.png)

## 特色功能

1. **動態火焰鳳凰主視覺**：12 幀無縫循環 `IMG_ANIM` 動畫（羽翼呼吸律動、火光閃爍與上升火星），息屏自動暫停省電。
2. **大字體清晰數位時間 ＋ 外圈掃頻秒針**：發光金橘漸層 `HH:MM` 大字體與 `:SS` 秒數顯示，搭配外圈 15Hz 滑順火焰彗星尾掃頻秒針（`TIME_POINTER`），並內建低功耗 **AOD 息屏模式**。
3. **繁體中文日期星期 ＋ 4 組可自訂數據區**：
   - 上方顯示繁體中文日期與星期（如 `12月27日 週日`）。
   - 支援 4 組錶端自訂項目（長按錶盤 → 編輯）：**右上區（預設電量）、左下區（預設步數）、右下區（預設心率）、下方區（預設血氧 SpO2）**。
   - 每組皆可切換：**電量、步數、心率、血氧、卡路里、距離、壓力、PAI、站立**。

## 下載與安裝

- 前往本專案的 **[Releases](https://github.com/f78914-ux/amazfit-balance-fire-phoenix/releases/latest)** 直接下載編譯好的 `.zab` 安裝檔。
- 若使用開發者模式直接推送至手錶：
  ```bash
  npm install
  npx zeus login
  npx zeus preview --target "Amazfit Balance"
  ```
  在手機 Zepp App（我的 → 設定 → 關於 → 連點 Zepp Logo 7 次開啟開發者模式）中，進入 **我的 → Amazfit Balance → 開發者模式 → 掃描** 即可安裝。
