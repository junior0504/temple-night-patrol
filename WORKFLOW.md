# WORKFLOW：廟口夜巡

依 AGENTS.md 第 7 章的 STEP 00–13 執行。實際開發工具為 Claude Code（見 SKILLS_REGISTRY.md）。

| 階段 | 內容 | 輸入 | 輸出 | 狀態 |
|---|---|---|---|---|
| STEP 00 | 確認遊戲類型 | 開發者選擇 | 橫向平台動作、台灣廟宇神話、平衡難度 | 完成 |
| STEP 01 | Skills 與環境 | game-skills.txt | SKILLS_REGISTRY.md、PROGRESS.json | 完成（Skills 以替代方案處理） |
| STEP 02 | 開發規範 | AGENTS.md | AGENTS.md 第 12.8、12.9 節 | 完成 |
| STEP 03 | 工作流程 | AGENTS.md | 本文件 | 完成 |
| STEP 04 | GDD | STEP 00 答案 | GDD.md | 完成 |
| STEP 05 | 核心玩法原型 | GDD.md | Phaser＋Vite 專案、可玩關卡 | 完成 |
| STEP 06 | 美術規範 | GDD.md | ART_BIBLE.md | 完成 |
| STEP 07 | 概念藝術 | ART_BIBLE.md | IMAGE_GENERATION.md 第 1 節（以程式繪製的貼圖預覽取代概念圖） | 完成（有限制） |
| STEP 08 | 圖片生成設定 | ART_BIBLE.md | IMAGE_GENERATION.md、config/image-generation.json | 完成 |
| STEP 09 | 特效設定 | GDD.md、ART_BIBLE.md | VFX_DESIGN.md、config/vfx-generation.json | 完成 |
| STEP 10 | 素材生成 | 上述設定 | src/textures.js、src/audio.js、config/asset-manifest.json | 完成 |
| STEP 11 | 數值平衡 | GDD.md、原型 | GAME_BALANCE.md、config/game-balance.json | 完成 |
| STEP 12 | 整合 | 全部 | 完整可玩 Demo | 完成 |
| STEP 13 | 測試交付 | Demo | PLAYTEST.md、README.md、GitHub Pages | 完成（待開發者親自遊玩驗收） |

## 核心玩法可測試完成條件（STEP 05）

- [x] 左右移動有加減速，放開會煞停
- [x] 跳躍高度隨按鍵長短變化；空中可二段跳
- [x] 站在單向平台上不會掉落，從下方可穿過
- [x] 令旗可擊中前方敵人並擊退；可打掉紙錢
- [x] 符咒消耗與自動回復；撞牆或超時消失
- [x] 四種敵人各自的行為正確
- [x] 受傷扣血、無敵閃爍、擊退
- [x] 掉落懸崖扣血並回到香爐；生命歸零扣命；命數歸零顯示失敗畫面
- [x] 香爐可存檔並回滿
- [x] Boss 戰：入口封印、三種招式、第二階段、擊敗後結算
- [x] 結算後 Enter 可重新開始

## 時間不足時的縮減方案（未啟用）

1. 拿掉 Boss 第二階段。
2. 拿掉紙紮人的拋射攻擊。
3. 關卡縮短為兩區。
