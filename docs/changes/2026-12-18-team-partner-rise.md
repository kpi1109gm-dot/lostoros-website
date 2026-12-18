# Team Partner に「ライズ東京株式会社（ライズマットレス）」を追加

日付: 2026-12-18 / 実装: Claude Code

## 依頼内容

ライズからロゴを受け取ったので掲載する。区分は30万円プラン（Team Partner）。

## やったこと

- **ロゴ**：`assets/partner-rise.png`。受領した2種類のうち、カラー版（JPG 2000×942・紺＋赤）を採用。
  地の白（ほぼ白の 253,254,255）を純白にそろえ、外周の余白を切り詰めて 800×392 のPNGに縮小。色・形は変えていない。
  もう1種類（黒＋赤・透過WebP）は使っていない
- **`content/partners.json`** に `tier: "team"` で追加し、`node tools/build.cjs` でトップ・`/partner/`・`/supporter/` を更新
  - 社名（画像の代替テキスト）：「ライズ東京株式会社」（先方サイト https://www.risetokyo.jp/f/company/profile の会社概要の表記）
  - リンク先：https://www.risetokyo.jp/（公式オンラインショップのトップ。自動で `rel="sponsored noopener"`）
- Team Partner の区分が初めて表示される。OUR PARTNERS は Activation（エール）→ Team（ライズ）→ Business Supporter（7社）の3段。
  CSS は変更なし（Team の1行5社・ロゴ高さ84px の設定のまま）

## 検証

- トップの OUR PARTNERS を 1440 / 1024 / 390px で表示。区分の序列どおり（エール＞ライズ＞Supporter）の大きさで並び、横スクロールなし
- `node tools/build.cjs` を2回続けて実行し、2回目は何も変わらないこと

## 確認事項

- サイト上の社名表記（「ライズ東京株式会社」でよいか、ブランド名「ライズマットレス」とするか）
- 先方のロゴ使用規定（余白・背景色など）があれば合わせる
