# SKILLS REGISTRY

## 實際開發工具

課程 AGENTS.md 預設以 Codex 作為主要 AI 開發工具；本專案實際使用 **Claude Code**（Anthropic）完成規格整理、程式撰寫、素材生成與瀏覽器測試。

## game-skills.txt 所列 Skills 狀態

| Skill | 來源 | 狀態 | 說明／替代方案 |
|---|---|---|---|
| game-feel | gamedev-skills/awesome-gamedev-agent-skills | 未安裝 | 手感設計（土狼時間、跳躍緩衝、頓幀、擠壓回彈、鏡頭震動）由 AI 直接實作 |
| game-ui-ux | 同上 | 未安裝 | HUD 與結算畫面依 ART_BIBLE.md 直接設計 |
| level-design | 同上 | 未安裝 | 關卡以 `src/level.js` 的建構函式手工設計，含教學節奏與難度曲線 |
| procedural-gen | 同上 | 未安裝 | 背景與 Boss 毛髮使用固定種子亂數生成 |
| shader-programming | 同上 | 未安裝 | 未使用自訂 Shader；光暈用加法混合貼圖 |
| pixelfx | patch-gg/pixelfx | 未安裝 | 改用 Phaser 粒子＋Tween＋程式像素貼圖（見 VFX_DESIGN.md） |
| agent-sprite-forge | 0x0funky/agent-sprite-forge | 未安裝 | 改用程式生成像素美術（見 IMAGE_GENERATION.md） |
| mattpocock/skills | mattpocock/skills | 未安裝 | 需求釐清以 AGENTS.md 訪談流程替代 |

上述 Skills 是給 Codex 的安裝指令（`npx skills@latest add ...`），本次未在 Claude Code 環境中安裝，因此全部標記為「未安裝」，沒有宣稱已驗證。

## 環境

| 工具 | 版本 | 狀態 |
|---|---|---|
| Node.js | 22.15.0 | 可用 |
| npm | 10.9.2 | 可用 |
| Git | 2.49.0 | 可用 |
| Phaser | 3.90.0 | 可用 |
| Vite | 6.4 | 可用 |
| 圖片生成工具 | — | 無（以程式生成取代） |
| 付費 API | — | 未使用 |
