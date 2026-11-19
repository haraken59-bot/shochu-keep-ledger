# Ver.35.2 安全移植確認（2026-11-16）

## 基底と公開照合

- 公開repository: haraken59-bot/shochu-keep-ledger、main e0cfe50c2e9351e8d3186b46cd7abfe4c8b536f4。
- Pages run39095887469 completed/success。同コミットは38f1e4c45a64c564f508c0a8b340d3801b6604d2の文書追記子コミット。
- 既存コピー: C:/Users/User/.codex/.chatgpt-projects/g-p-6a9873f4e65081918c0678d3f83d6e3a/outputs/shochu-master-20261018。HEAD一致、作業差分なし。
- 公開GETでindex.html/app.js/styles.css/service-worker.js/manifest.webmanifestを照合し、HTTP200・GitHub固定コミット・既存コピーと一致（改行正規化）。
- 新開発候補: 本チェックアウトworktrees/ver35.2-current、ver35.2-next-bottle。公開元を汚さないため同じ正本コミットから独立clone。未コミット・未公開。

## 移植方法と範囲

旧候補のgit diffからapp.js/index.htmlと関連テストのhunkだけをapply_patchで適用。旧ファイル全体を上書きしていない。新しいテストのみ新規追加。旧STATUS/設定/キャッシュをコピーしていない。

変更既存関数: saveBottleRemaining、finishAndOpenNextBottleForm、prepareCurrentForm、commitBottleDraftOnce、commitBottleDraft、submitCurrentBottle。追加: 保存ガード/巻戻し、3択表示/選択、状態フラグ、イベント。HTMLは3択dialogのみ。

test-transplant.cjsはその他193関数、共通店舗loadStoreNavigationと保存イベントを含む末尾ブロック、SW/styles/manifest/configの不変を確認する。機能追加削除行が旧候補と一致することも確認。

## 再実行結果

|確認|結果・範囲|
|---|---|
|次ボトル3択・3本連続・別ID・重複防止|test-next-bottle.cjs成功、隔離Edge・架空端末データ|
|0%保存失敗と再試行・旧日付・来店日・通常取り消し|同テスト成功、実アプリコード|
|次ボトル同期ペイロード|test-next-bottle-sync.cjs成功、実関数＋合成RPC。実DBではない|
|通常同期/競合/来店分離/来店同期|test-normal-sync、test-visit-separation、test-visit-sync成功|
|既存保存判定|test-zero-syncの7ケース/排他成功|
|共通店舗|test-shared-store-after-port成功。複数ジャンル/モード、本人不一致/曖昧/テスト店舗拒否、競合応答、既存期待値付きRPC引数|
|基本定休日/バックアップ|同テストの設定とバックアップ往復成功|
|PWA|test-normal-returnを現行JS35.1-store-20261018に合わせて実行、通常/オフライン起動成功|
|JS例外・本番通信|隔離ブラウザJS例外0、実DB要求0|
|OCR・写真・GPS・ナビRPC|既存関数と定義は不変。実認識/画像保存/測位/実RPCは未確認|
|Android/実DB同期|未確認。DB操作・本番テストデータなし|

## 公開前

実機・実通信の残件確認と、公開候補のJS/SW更新・別途承認が必要。今回公開せず、表示/配信番号は正本のVer.35.1のまま。文書上の候補Ver.35.2を維持。親の旧候補を公開に使わない。
