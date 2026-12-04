# 廟口夜巡

> 鬼門提早開了一道縫。廟裡的將爺們出巡未歸，只剩你這個見習小將——
> 拿起令旗與符咒，從廟口一路巡到後山，把魔神仔請回去。

**線上遊玩：** [《廟口夜巡》](https://junior0504.github.io/temple-night-patrol/)

生成式影音創作課程｜AI 遊戲開發作業（依吳英豪老師提供的 AGENTS.md 規格驅動流程製作）

## 遊戲介紹

台灣廟宇神話主題的 2D **橫向平台動作**遊戲。一條連續關卡分成四區：

1. **廟口**：教學區，學會跳躍、二段跳、令旗與符咒。
2. **夜市**：攤販屋頂與木板平台，紙紮人會丟紙錢。
3. **後山墓仔埔**：鬼火、踏石跳躍、殭屍成群。
4. **魔神仔的巢**：兩階段 Boss 戰。

通關後依時間、倒下次數、金紙收集率給 S / A / B / C 評價。

## 操作方式

| 按鍵 | 功能 |
|---|---|
| ← → / A D | 移動 |
| Z / 空白鍵 / ↑ | 跳躍（空中再按一次二段跳） |
| X / J | 揮令旗（近戰，可打掉紙錢） |
| C / K | 擲符咒（遠程，會自動回復） |
| Enter | 開始／重新開始 |
| P / Esc | 暫停 |

## 安裝與啟動

需要 Node.js 18 以上。

```bash
npm install      # 安裝相依套件
npm run dev      # 啟動開發伺服器，開啟 http://localhost:5173
npm run build    # 建置到 dist/
npm run preview  # 預覽建置結果
```

推送到 GitHub 的 `main` 分支後，`.github/workflows/deploy.yml` 會自動建置並發布到 GitHub Pages。

## 使用技術

- Phaser 3.90（Arcade Physics、Tilemap、粒子系統、Tween）
- JavaScript（ES Modules）、HTML、CSS
- Vite 6
- Web Audio API（所有音效與配樂即時合成）

## 已完成功能

- 加速度移動、土狼時間、跳躍緩衝、可變跳躍高度、二段跳、單向平台
- 令旗近戰（含打掉飛行道具）、會回復的符咒遠程攻擊
- 遊魂、殭屍、紙紮人、鬼火四種敵人
- 魔神仔 Boss：飛撲＋地波、扇形飛葉、召喚遊魂，生命低於一半進入第二階段
- 香爐存檔點、平安符補血、金紙收集、3 條命
- 視差捲動背景、燈籠光暈、命中頓幀、鏡頭震動、粒子特效
- 五聲音階配樂（道中／Boss 兩首）與木魚、鑼聲
- 評價系統與最佳紀錄（localStorage）
- 「直接挑戰魔神仔」練習模式

## 素材來源與生成方式

**沒有使用任何外部圖檔、音檔或付費素材。**

- 圖像：`src/textures.js` 在遊戲啟動時以 Canvas 依 ART_BIBLE.md 的色票逐像素繪製（角色以字元點陣定義）。
- 聲音：`src/audio.js` 以 Web Audio 振盪器與雜訊合成音效，並用簡單的音序器播放配樂。

## 專案結構

```
index.html              頁面與側邊說明面板
src/main.js             Phaser 設定與面板按鈕
src/scenes/BootScene.js 生成貼圖與動畫
src/scenes/GameScene.js 遊戲主體（玩家、敵人、Boss、道具、特效）
src/scenes/UIScene.js   HUD 與標題／暫停／結算畫面
src/level.js            關卡配置
src/textures.js         程式生成像素美術
src/audio.js            程式合成音效與配樂
config/game-balance.json 所有遊戲數值（程式直接讀取）
```

## 規格文件

| 文件 | 內容 |
|---|---|
| [AGENTS.md](AGENTS.md) | 老師提供的 AI 開發規範＋本專案追加紀錄 |
| [WORKFLOW.md](WORKFLOW.md) | 開發階段與完成條件 |
| [GDD.md](GDD.md) | 遊戲設計文件 |
| [ART_BIBLE.md](ART_BIBLE.md) | 美術規範 |
| [IMAGE_GENERATION.md](IMAGE_GENERATION.md) | 圖像生成方式與素材清單 |
| [VFX_DESIGN.md](VFX_DESIGN.md) | 特效設計 |
| [GAME_BALANCE.md](GAME_BALANCE.md) | 數值平衡 |
| [SKILLS_REGISTRY.md](SKILLS_REGISTRY.md) | 工具與 Skills 狀態 |
| [PLAYTEST.md](PLAYTEST.md) | 測試紀錄 |
| [PROGRESS.json](PROGRESS.json) | 開發進度 |

## 使用的 AI 工具與 Skills

本專案由 Claude Code 依 AGENTS.md 流程開發。game-skills.txt 列出的 Skills（game-feel、pixelfx、agent-sprite-forge 等）未安裝，以程式生成美術與 Phaser 內建功能替代，詳見 SKILLS_REGISTRY.md。

## 已知限制

- 美術為程式生成像素圖，細節有限。
- 只有一個關卡；只支援鍵盤。

## 後續改善方向

- 第二關「鬼門關」與新 Boss。
- 能力解鎖（衝刺、下劈）。
- 手把與觸控操作。
