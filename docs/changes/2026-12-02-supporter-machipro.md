# Business Supporter に「まちのプロデューサーズ（まちプロ）」を追加

日付: 2026-12-02 / 実装: Claude Code

## 依頼内容

まちプロのロゴを追加する。50,000円プランなので、これまでの6社と同じ区分（Business Supporter）。
先方サイト：https://machi-pro.tokyo/

## やったこと

- **ロゴ**：`assets/partner-machipro.png`。受領した透過PNG（1684×1915）の外周の透明な余白を切り詰め、
  600×688 に縮小した。色・形は変えていない
- **`content/partners.json`** に1社分を追加（`tier: "supporter"`、7社目）し、`node tools/build.cjs` で
  トップ・`/partner/`・`/supporter/` の OUR PARTNERS を更新
  - 社名（画像の代替テキスト）は先方サイトの会社概要の表記「株式会社まちのプロデューサーズ」
  - リンク先 `https://machi-pro.tokyo/`（自動で `rel="sponsored noopener"`）
- **並び**：PCの Business Supporter を **1行6社 → 1行7社** に変更（`css/style.css` の `.pt-grid--supporter`）。
  6社のままだと、まちプロだけが2行目に1社だけ残るため。ロゴの高さ（64px）は変えていない。
  タブレットは4社＋3社、スマホは3社×2段＋1社（どちらも以前の設定のまま）
- CSSの読み込みの版を `?v=20261202` に更新（全ページ）

## 検証

- `/supporter/` を 1440 / 1024 / 390px で表示し、7社の並びを確認。横スクロールなし
- `node tools/build.cjs` を2回続けて実行し、2回目は何も変わらないこと

## 確認事項

- ロゴは縦長の丸いマーク（横長版ではない）のため、ほかの社より小さめに見える。横長版を受け取れたら差し替えるとよい
- サイトに載せる社名の表記（「株式会社まちのプロデューサーズ」でよいか、「まちプロ」とするか）
