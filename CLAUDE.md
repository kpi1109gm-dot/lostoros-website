# CLAUDE.md — 合同会社LosToros コーポレートサイト

新しいセッションで前提説明なしに作業を再開するための引き継ぎ書。
最終更新: 2026-12-25

**まず「作業開始時に必ず最新へ同期する」を読むこと。**
このリポジトリは Claude Code・Codex・手作業が交代で触るため、
作業コピーが古いまま始まると他の人の変更を巻き戻す。

**依頼者は COO・池田海さん**（ikeda@lostoros.net）。代表の千田さんではないため、
千田さん個人のアカウントが必要な作業は依頼できない。
非エンジニアなので、専門用語は噛み砕き、画面操作は手順を1つずつ示すこと。

---

## プロジェクト概要

- **目的**: 陸上スプリントチーム「LosToros Track Team」を運営するスポーツ事業ブランド、
  合同会社LosTorosのコーポレートサイト。**企業パートナー獲得が最大の目的**
- **対象**: パートナー検討中の企業担当者、メディア、イベント主催者
- **公開URL**: https://lostoros.net （www も同URLへ転送・HTTPS有効）
- **公開日**: 2026-08-03。Google検索は登録済みで「合同会社ロストロス」等で表示される

### 会社情報（クライアント提供・確定）

- 会社名: 合同会社LosToros（ロストロス） / チーム名: LosToros Track Team
- 由来: スペイン語で「闘牛」
- コンセプト: 道なき道を切り拓き、最速へ突き進む
- ビジョン: 陸上スプリントを、誰もが熱狂するスポーツエンターテインメントへ
- ミッション: 競技者の価値を、企業や社会の価値に変換する
- CEO 千田杜真寿（100m・200m）/ COO 池田海（110mH）。両名とも現役選手
- サイト表示の問い合わせ先は chida@lostoros.net。
  **フォーム送信は chida@ と ikeda@ の両方に届く**

---

## 技術構成

- **フロントエンド**: 素のHTML / CSS / JavaScript。**ビルドツール・フレームワークなし**
  - 外部JSライブラリはゼロ（vanilla JSで実装）
  - フォントのみ Google Fonts をCDN読み込み
  - 例外：Googleアナリティクス（`js/analytics.js` に測定IDを入れた場合のみ読み込む）
- **バックエンド**: `server/` に Express。お問い合わせフォームの受信専用
  - 依存: express / cors / nodemailer。実行環境は Node.js 22 以上（`engines`）
- **PHPは一切使っていない。** 2026-10のPHP脆弱性（PHP2Shell）の影響はないことを確認済み
  （[変更記録](docs/changes/2026-10-22-security-review.md)）

### ホスティング（3つ存在する。混同注意）

| 用途 | 稼働場所 | 状態 |
|---|---|---|
| **本番サイト（lostoros.net）** | **GitHub Pages** | 現行。`server: GitHub.com` を確認済み |
| **フォーム受信API** | **Render Web Service `lostoros-api`（Starter $7/月）** | 現行・稼働中 |
| Render Static Site `lostoros-site` | Render | 作成済みだが**未使用**。将来の移行先候補 |

- ドメイン `lostoros.net` は **Wixで契約**（更新期限 2027-06-14）。
  DNSレコードのみGitHub Pagesへ向けている。ネームサーバーはWixのまま
- **1年間はこの構成のまま運用する方針**（池田さん判断）

### 作業開始時に必ず最新へ同期する（最優先）

**作業コピーが古い状態で始まることがある。** 何かを変更する前に必ず実行する:

```bash
git fetch origin
git checkout claude/lostoros-corporate-site-dzn7az
git reset --hard origin/claude/lostoros-corporate-site-dzn7az
git log --oneline -3
```

2026-09-30のセッションは、作業コピーが2026-09-21時点のまま始まった。
確認せずに変更していたら、**Codexの変更（9/22）と別セッションの変更（9/28）
の計5コミットを巻き戻すところだった。**

このリポジトリは Claude Code・Codex・手作業が入れ替わりで触る。
**「前回の自分のコミットが最新」とは限らない。**
`git log --oneline -3` の日付が、この引き継ぎ書の「最新変更」と合うか必ず確かめる。

### デプロイ手順

```bash
git add -A
git commit -m "変更内容"
git push -u origin claude/lostoros-corporate-site-dzn7az
```

- GitHub Pages が数分で自動再デプロイ（**公開元は `main` ではなくこのブランチ**）
- Renderも同ブランチを監視し、`server/` の変更で自動再デプロイ
- 確認: `curl -sSI https://lostoros.net/` / `curl -sS https://lostoros-api.onrender.com/healthz`

---

## 別のPC・別環境から作業を再開する

**作業に必要なものはすべてクラウド側にある。手元のPCには何も保存されていない。**
PCを買い替えても、返却しても、**サイトは動き続ける**。

| もの | 置き場所 | PCを変えたときの影響 |
|---|---|---|
| サイトのソース一式 | GitHub `kpi1109gm-dot/lostoros-website` | なし |
| 公開中のサイト | GitHub Pages | なし。動き続ける |
| お問い合わせフォームの受信 | Render `lostoros-api` | なし |
| ドメイン `lostoros.net` | Wixで契約 | なし |
| この引き継ぎ書 | リポジトリ内の CLAUDE.md | なし |
| 作業の会話履歴 | Claudeのアカウント | ブラウザでログインすれば見られる |

**注意: このリポジトリは公開（Public）設定。** パスワード・APIキー・
未公開の契約条件は絶対に書かない。メール送信の認証情報はすべて
Renderの環境変数にあり、リポジトリには入っていない（2026-09-30に全履歴を点検済み）。

### 再開手順

1. ブラウザで **https://claude.ai/code** を開く（オーナーのGoogleアカウントでログイン）
2. リポジトリ **kpi1109gm-dot/lostoros-website** を選ぶ
3. ブランチに **`claude/lostoros-corporate-site-dzn7az`** を指定する（`main` ではない）
4. 最初に「**CLAUDE.mdを読んで現状を把握してから始めて**」と伝える
5. 続きの作業を依頼する

**必要なのはブラウザとアカウントだけ。** 特定のPCやソフトのインストールは不要。

### 変更の記録を残す慣習

大きめの変更をしたら `docs/changes/YYYY-MM-DD-内容.md` に記録を残す。
**誰が（Claude Code / Codex / 手作業）・何を・なぜ**変えたかを書く。
複数のツールが交代で触るため、これがないと経緯を追えなくなる。


---

## ディレクトリ構造

```
index.html                    トップページ（入口。動画・Business Supporter・各ページへの案内）
about/index.html              私たちについて＋理念
business/index.html           5つの事業
members/index.html            創業メンバー
partner/index.html            パートナーシップ
news/                         NEWS（一覧・各記事・RSS）。**すべて自動生成**（tools/build.cjs）。直接書き換えない
contact/index.html            お問い合わせフォーム（サイトで唯一のフォーム）
supporter/index.html          Business Supporter専用ページ（営業先に送る用・専用OGPあり）
privacy/index.html            プライバシーポリシー
css/style.css                 全スタイル（全ページ共通）
js/main.js                    スクロール演出・ナビ・お問い合わせフォーム送信・種別の引き継ぎ・BUSINESS折りたたみ
js/analytics.js               Googleアナリティクス。測定ID未設定の間は何もしない
CNAME                         "lostoros.net"
.nojekyll                     GitHub PagesのJekyll処理を無効化
robots.txt                    AI検索クローラー（GPTBot/ClaudeBot等）も明示的に許可
sitemap.xml                   検索エンジン向け
favicon.ico                   ルート必須（Googleが最初に見に来る）
render.yaml                   Render Blueprint（static site + web service）
tools/build.cjs               自動生成部分をまとめて更新する入口（パートナーロゴ・NEWS・<wbr>）。後述
tools/partners.cjs            content/partners.json → OUR PARTNERS（3ページ）
tools/news.cjs                content/news/*.md → /news/・記事ページ・トップのNEWS・RSS・sitemap
tools/wbr.cjs                 日本語の文節ごとに <wbr> を入れる作業用スクリプト（表示には不要。後述）
tools/lib.cjs                 上の3つの共通部品
content/
  partners.json               パートナーロゴの一覧（社名・区分・ロゴ・URL）。**ロゴの追加はここ**
  news/*.md                   NEWSの原稿（1記事1ファイル）。_template.md はひな形（公開されない）

assets/
  hero-video.mp4              ヒーロー全面背景・PC用（1440x2560・24秒・無音・5.1MB）
  hero-video-mobile.mp4       同・スマホ用（810x1440・24秒・無音・2.4MB）
  hero-poster.jpg             動画読み込み前の静止画（動画の先頭フレームと一致させる）
  team-duo.jpg / .webp        2ショット写真（CONTACT・/supporter/の全面背景）。
                              <picture>でWebP（品質90・202KB）を優先、JPGは予備
  member-01.jpg / member-02.jpg  千田さん / 池田さんのポートレート（800x1067）
  logo-lockup.png             マーク+文字の横組みロゴ（ヘッダー・フッター・白）
  wordmark.png                文字のみロゴタイプ（ヒーロー巨大表示・白）
  logo.png                    闘牛マーク単体（赤・透過）
  favicon-{48,96,144,192,512}.png / apple-touch-icon.png
  ogp.jpg                     SNSシェア用カード（1200x630）
  ogp-supporter.jpg           /supporter/ 用のシェアカード（赤いバッジに価格、その右に
                              「オンラインで申し込み・12ヶ月ごとに自動更新」を焼き込んである）。
                              **価格を変えたら画像を作り直し、`supporter/index.html` の
                              og:image と twitter:image の `?v=` も上げる**（後述）
  partner-freezia.png         パートナー企業ロゴ（FreeZia Sports・掲載許諾済み）
  partner-4assist.png         パートナー企業ロゴ（株式会社フォーアシスト・2026-10-12掲載・FreeZia Sportsと同格）
  partner-okigai.png          パートナー企業ロゴ（OKIGAI・2026-11-05掲載）
  partner-authense.svg        パートナー企業ロゴ（Authense司法書士法人・2026-11-05掲載）。
                              **ブランドガイドラインあり**（色 #143377 / #C1A581、周囲の余白、改変禁止）
  partner-nbca.png            パートナー企業ロゴ（日本ビジネスコンディショニング協会・横長版・2026-11-05掲載）。
                              元データは協会提供のJPG（889×341）。SVGやAI形式を受け取れたら差し替えるとなお良い
  partner-basefood.png        パートナー企業ロゴ（BASE FOOD・2026-11-06掲載）。BASE UP SPORTS PROJECT事務局から受領。
                              透過PNG 2000×720 を 1000×360 に縮小（色・形は変更なし）
  partner-yell.png            パートナー企業ロゴ（株式会社エール・2026-12-14掲載・Activation Partner）。YELL_logo.ai から書き出した透過PNG 800×490
  partner-rise.png            パートナー企業ロゴ（ライズ東京株式会社「RISE ライズマットレス」・2026-12-18掲載・Team Partner）。
                              カラー版JPG 2000×942 の余白を切り詰め 800×392 のPNGに縮小（色・形は変更なし）
  partner-machipro.png        パートナー企業ロゴ（株式会社まちのプロデューサーズ「まちプロ」・2026-12-02掲載・Business Supporter）。
                              透過PNG 1684×1915 の余白を切り詰め 600×688 に縮小（色・形は変更なし）
  news/                       NEWS記事の写真・PDF

server/index.js               Express。POST /api/contact と GET /healthz
docs/
  project-brief.md            制作ブリーフ・受領素材の記録
  design-analysis.md          参考サイトのデザイン分解メモ
  publishing-guide.md         GitHub Pages公開手順
  render-guide.md             Render設定・メール送信・ドメイン移行手順
  supporter-onboarding.md     加入企業が入ったときの対応とロゴ掲載手順（区分ごとの掲載。2026-11-27改訂）
  news-guide.md               NEWSの運用手順（池田さんの依頼方法・作業者の手順・原稿の書き方）
  changes/                    大きな変更ごとの記録
.claude/skills/reference-build/  「参照→分解→実装」フローのSkill
```

---

## ページ構成（2026-10-23に複数ページ化）

| URL | 内容 |
|---|---|
| `/` | トップ。ヒーロー（全面動画＋加入CTA）→ マーキー → チームの短い紹介 → (001) BUSINESS SUPPORTER（Square決済）→ (002) NEWS（最新3件・自動生成）→ (003) EXPLORE（4ページへの入口カード）→ (004) PARTNERS（ロゴ・FOUNDING PARTNER）→ (005) CONTACT（写真の帯）→ フッター |
| `/about/` | (001) ABOUT（会社概要の表を含む）→ (002) PHILOSOPHY |
| `/business/` | (001) BUSINESS（5事業） |
| `/members/` | (001) MEMBERS（千田さん・池田さん） |
| `/partner/` | (001) PARTNER（WHY・EXAMPLES・PLAN・OUR PARTNERS・FOUNDING PARTNER） |
| `/contact/` | お問い合わせフォームのみ。**サイトで唯一のフォーム** |
| `/supporter/` | Business Supporter専用ページ。ヒーロー → (001) PLAN（特典・流れ・Square決済）→ (002) ATHLETES → (003) PARTNERS。**営業先にはこのURLを送る**（価格入りのシェアカードが出る） |
| `/privacy/` | プライバシーポリシー。フッターとお問い合わせフォームからリンク |
| `/news/` | NEWS一覧（年ごと・カテゴリで絞り込み）。**自動生成**（2026-11-27〜） |
| `/news/<原稿名>/` | NEWS記事ページ。**自動生成**。原稿は `content/news/<原稿名>.md` |

- about / business / members / partner の末尾には共通の帯（`.page-end`）がある：
  「REACH OUT」＋赤い「お問い合わせはこちら →」（`/contact/#contact-form`）＋ほかの3ページへのカード
- **ヘッダーのメニューとフッターのリンクは、8ページそれぞれのHTMLに書かれている**（共通部品の仕組みはない）。
  メニュー名やリンク先を変えるときは**8ファイルすべて**を直す。現在のページには `aria-current="page"` を付ける。
  メニューは ABOUT / 年額5万円で参画 / BUSINESS / MEMBERS / PARTNER / **NEWS** / CONTACT / **Instagramのアイコン**
  （NEWSとInstagramは2026-11-27追加。Instagramは新しいタブで開く。PCはアイコンだけ、スマホのメニューは「Instagram」の文字つき）。
  フッターのリンクの最後にも Instagram がある。
  **NEWSのページ（一覧・記事）は `about/index.html` のヘッダー・フッターを写して作るので、8ページを直したあと `node tools/build.cjs` を実行する**
- 事業ごとの「相談する」ボタンは `/contact/?type=種別#contact-form` へ移動し、
  `js/main.js` が `type` を読んで種別を選ぶ。**種別の文言と `data-inquiry` は完全一致させる**
- 旧URL（`/#about` `/#philosophy` `/#business` `/#members` `/#partner` `/#contact` `/#contact-form`）は
  `index.html` の `<head>` 内のスクリプトで新しいページへ転送している。送付済みのリンクのため残すこと
- **日本語の文章には文節ごとに `<wbr>`（ここで改行してよい目印）が入っている**（2026-11-01〜）。
  CSSの `word-break: keep-all` と組み合わせ、スマホで「る。」のように1〜2文字だけ改行されるのを防ぐ。
  **文章を書き換えたら `npm install --no-save budoux@0.8.4 && node tools/wbr.cjs` を実行**（何度実行しても同じ結果。
  `node tools/build.cjs` も最後に同じ処理をする）。**BudouX は 0.8.4 に固定**：最新版（0.10系）だと既存の全ページの改行位置が変わる。
  実行し忘れても壊れはせず、その文章が普通の折り返しになるだけ。`<wbr>` は画面にも検索にも影響しない
- 下層ページの見出しは最初の1つが `<h1>`（各ページh1は1つだけ）。画像・CSS・JSのパスは `/` から始まる絶対パス

### 最新変更：読みやすさの改修（Claude Code・2026-12-25）

飾りの英語ラベル・番号を全廃し（トップの赤い流れる帯は日本語のスローガンにして継続）、見出しとメニューを日本語に統一。書体は Noto Sans JP（Goldman は大きな価格の数字だけ）。
`/partner/` はロゴを最初に出し、重複していた説明を削除。**英語のサブタイトル・番号・等幅フォント・15px未満の文字（札・フッターを除く）・長い説明文を新しく足さないこと**。
トップは ヒーロー → 帯 → 2人の紹介 → パートナー → Business Supporter → 各ページ → ニュース → お問い合わせ の順。強調は `.mark-red`（赤地に白文字）。
このファイルのこれより下に出てくる `(001) …` や WHY / EXAMPLES などの記述は改修前のもの。
詳細は [変更記録](docs/changes/2026-12-25-readability.md)

### 以前の変更：NEWS にライズ東京株式会社との契約締結のプレスリリースを掲載（Claude Code・2026-12-22）

依頼者から受け取った原稿をそのまま `content/news/20261222-rise-partnership.md` に入れて公開（`/news/20261222-rise-partnership/`）。
同日、一度「まだ本番に載せないで」で下書きに戻したあと、写真（依頼者提供・2000×1500 を 1600×1200 に縮小した
`assets/news/20261222-rise-partnership.jpg`）を受け取って改めて公開した。写真はモノクロ化していない（NEWSの方針どおり）

### 以前の変更：Team Partner に「ライズ東京株式会社（ライズマットレス）」を追加（Claude Code・2026-12-18）

依頼者の指示で、ライズ東京株式会社（RISE／ライズマットレス・https://www.risetokyo.jp/）のロゴを **Team Partner（30万円プラン）** として掲載。
Team Partner の区分が初めて表示された（OUR PARTNERS は Activation → Team → Business Supporter の3段）。
詳細は [変更記録](docs/changes/2026-12-18-team-partner-rise.md)。

- ロゴ `assets/partner-rise.png`：受領したカラー版JPG（2000×942・紺＋赤）の地の白を純白にそろえ、外周の余白を切り詰めて 800×392 のPNGに縮小（色・形は変更なし）。
  黒＋赤の透過版（WebP）も受領したが、カラー版を採用
- 社名（画像の代替テキスト）は先方サイトの会社概要の表記「ライズ東京株式会社」
- CSSは変更なし

### 以前の変更：Activation Partner に株式会社エールを掲載（2026-12-14）

git の記録より：株式会社エール（https://www.kkyell.co.jp/）を **Activation Partner** として掲載し、ロゴを提供データ（YELL_logo.ai）から書き出した透過PNG（`assets/partner-yell.png`・800×490）に差し替え。
あわせて NEWS にパートナーシップ契約締結のプレスリリースを掲載

### 以前の変更：Business Supporter に「まちのプロデューサーズ（まちプロ）」を追加（Claude Code・2026-12-02）

依頼者の指示で、株式会社まちのプロデューサーズ（https://machi-pro.tokyo/）のロゴを OUR PARTNERS に追加（7社目・Business Supporter・50,000円プラン）。
詳細は [変更記録](docs/changes/2026-12-02-supporter-machipro.md)。

- ロゴ `assets/partner-machipro.png`（受領した透過PNG 1684×1915 の外周の透明余白を切り詰め、600×688 に縮小。色・形は変更なし）
- 7社が1行に収まるよう、Business Supporter の PC の並びを **1行6社 → 1行7社** に変更（ロゴの高さ64pxは同じ）。
  タブレットは4社＋3社、スマホは3社×2段＋1社
- CSSの版は `?v=20261202`

### 以前の変更：スクロールのカクつき改善・Instagramへのリンク（Claude Code・2026-11-27）

池田さんの「じゃっかんスクロールがカクつく」「インスタに飛べるようにもして」を受けて実施。
詳細は [変更記録](docs/changes/2026-11-27-scroll-and-instagram.md)。

- **カクつきの原因は以前からあった2つ**（11/6時点のサイトでも同じだった）：画面全体に重ねていた粒子の層（`.grain`。
  `position: fixed` ＋ `mix-blend-mode: soft-light`）と、ヒーロー動画への CSS `filter`。
  粒子は**画面の色を最大3/255しか変えていなかった**（目では見分けられない）ため削除。
  動画の filter は外し、`brightness(.92)` の分だけ暗幕を濃くした（見た目の差は平均1/255）。
  PCのスクロールで描画が間に合わないコマが 14〜16回 → 1〜2回
- **Instagram**：全ページのヘッダー（PCはアイコン、スマホのメニューはアイコン＋文字）とフッターにリンクを追加。
  NEWS の Instagram 開設記事は**開設日 2026-11-01**（池田さん確認）に直し、URL も `/news/20261101-instagram-open/` に変更
- NEWS の原稿で `→ [文字](URL)` と1行に書くとボタンになる書き方を追加（docs/news-guide.md）
- CSS/JSの版は `?v=20261127b`

### 以前の変更：NEWSの新設とパートナーロゴの区分分け（Claude Code・2026-11-27）

池田さんの依頼で2つを実施。詳細は [変更記録](docs/changes/2026-11-27-news-and-partner-tiers.md)。

- **NEWS（お知らせ・プレスリリース）**：`/news/` 一覧・記事ページ・トップの (002) NEWS（最新3件）・RSS・sitemap を
  **`content/news/*.md` の原稿から `node tools/build.cjs` で自動生成**。カテゴリは プレスリリース / お知らせ / 大会・活動 / メディア掲載。
  運用手順は [docs/news-guide.md](docs/news-guide.md)。最初の3記事はサイト公開（8/3）・Instagram開設（11/1）・NEWS開設（11/27）
- **パートナーロゴの区分分け**：営業資料 v4.2 のプラン（Founding / Official / Activation / Team / Business Supporter）ごとに
  見出しを付け、上位ほど大きく並べる（鹿島アントラーズのパートナー一覧を参考）。ロゴは **`content/partners.json`** に書けば
  3ページがそろう。**0社の区分は出さない**。
  **掲載中の6社はすべて Business Supporter**（同日 池田さん確認）。「BUSINESS SUPPORTER」の段に並ぶ（PC1行6社）。
  手順は [docs/supporter-onboarding.md](docs/supporter-onboarding.md)
- **同日中に本番へ反映済み**（公開ブランチへ push）
- 全8ページのメニュー・フッターに NEWS を追加。CSS/JSの版は `?v=20261127`

### 自動生成の仕組み（2026-11-27〜）

```bash
npm install --no-save budoux@0.8.4   # 初回（またはコンテナ再起動後）だけ
node tools/build.cjs                 # パートナーロゴ・NEWS・<wbr> をまとめて更新（何度実行しても同じ結果）
```

- 生成される場所：`news/` 一式、`index.html`・`partner/index.html`・`supporter/index.html` の `<!-- PARTNERS:START -->`〜`END`、
  `index.html`・`sitemap.xml` の `<!-- NEWS:START -->`〜`END`。**これらは直接書き換えない**（次の実行で上書きされる）
- サイトは引き続き素のHTML。生成したHTMLをコミットして公開する（GitHub Pages側でビルドはしない）
- 書き方の間違いはファイル名と理由を表示して止まる。⚠ の警告は止まらないが確認する

### 以前の変更：パートナーロゴにBASE FOODを追加（Claude Code・2026-11-06）

池田さんの依頼で BASE FOOD（ベースフード）を OUR PARTNERS に追加（6社目・同格）。
リンク先と社名表記は先方（BASE UP SPORTS PROJECT事務局）の指定どおり。
6社になったため、**PCは横1列に6社・タブレット（601〜1100px）は3社×2段・スマホは2社×3段**の格子に変更。
詳細は [変更記録](docs/changes/2026-11-05-partners-okigai-authense-nbca.md) の追記。

### 以前の変更：パートナーロゴ3社を追加（Claude Code・2026-11-05）

池田さんの依頼で OKIGAI・Authense司法書士法人・NBCA（日本ビジネスコンディショニング協会）を
OUR PARTNERS に追加（既存2社と同格・計5社）。PCは1列に5社、スマホは2列（最後の1社は中央）。
Authenseはブランドガイドラインに合わせて色を指定値に直し、周囲の余白を確保した。
ロゴに触れたときの効果は「薄くする」から「少し浮かせる」に変更（色を変えて見せないため）。
スマホではロゴを2列に並べる。詳細は [変更記録](docs/changes/2026-11-05-partners-okigai-authense-nbca.md)。

### 以前の変更：スマホで1〜2文字だけ改行される問題を修正（Claude Code・2026-11-01）

池田さんの指摘（「る。」「お」だけが次の行に落ちる）を受けて実施。詳細は
[変更記録](docs/changes/2026-11-01-line-breaks.md)。
全8ページ×スマホ9幅で自動検出し、修正前70か所 → 修正後は幅320pxの1か所のみ。

### 以前の変更：「SPRINT INTO THE UNKNOWN」を削除（Claude Code・2026-10-31）

池田さんの指示で、ヒーロー・マーキー・8ページのフッターからタグラインを削除。
**今後このタグラインは使わない。** 詳細は [変更記録](docs/changes/2026-10-31-remove-sprint-into-the-unknown.md)。
同日、会社の公式Instagram（`lostoros_trackteam`）を構造化データの `sameAs` に追加。

### 以前の変更：複数ページ化（Claude Code・2026-10-23）

池田さんの「文字が多く、内容が増えて見づらい」という相談を受けて実施。詳細は
[変更記録](docs/changes/2026-10-23-multipage.md)。

- **文面は一字も変えずに**各ページへ移した（元のトップの文章303か所を機械照合し、欠落0）
- トップのスマホでの長さ 16,120px → 6,133px、PC 15,014px → 5,803px
- お問い合わせは「案A：専用ページ＋各ページ末尾にボタン」（池田さん選択）
- sitemap.xml に新しい5ページを追加。**Search Consoleでサイトマップの再送信を池田さんに依頼**

### 以前の変更：サイト点検にもとづく改善（Claude Code・2026-09-28）

池田さんの「今できる対応をすべて」という依頼で実施。詳細は
[変更記録](docs/changes/2026-09-28-site-review.md)。

- PCで見出しが「SUPPORT／ER」と単語の途中で折り返されていたのを修正
- **白いセクションの上でヘッダーのロゴとメニューが見えなかった**のを修正（公開当初からの不具合）
- BUSINESSの提供内容リストを、スマホでは「＋提供内容を見る」で開く形に（PCは常に表示）。
  スマホのページ全体で約1,000px短縮（17,040px → 16,045px）
- ABOUTの「単なる陸上クラブでも、スクールでもありません。」を削除
  （以前FAQから同趣旨の文を消した池田さんの方針「余計な角は立てない」に合わせた）
- `/supporter/`・`/privacy/` を新設。Googleアナリティクスを実装（同日中に測定IDを設定し計測開始）
- 2ショット写真をWebP化（349KB → 202KB）、スマホの8px文字を10pxに

### 価格・条件の記載箇所（変更時はすべて直す）

年額50,000円（**税別**。請求額は税込55,000円）・12ヶ月自動更新・3特典は次の場所に書かれている。
`index.html`：ヒーロー（`.hero-offer`）、`#supporter`、固定CTA（`#supporterSticky`）／
`partner/index.html`：`.pt-plan-entry`／`about` `business` `members` `partner` の固定CTA（`#supporterSticky`）／
`supporter/index.html`：ヒーロー、`#plan`／
`assets/ogp-supporter.jpg`（画像の赤いバッジに焼き込み。作り直しが必要。
**あわせて og:image / twitter:image の `?v=` を上げないとSNSが古い画像を出し続ける**）／
`js/analytics.js` の `value` と `price`（**請求額に合わせて 55000**）。
**Squareの決済リンクは `index.html` と `supporter/index.html` に1か所ずつ。**

### シェア画像（OGP）を差し替えたときの注意

**SNSはシェア画像をURL単位でキャッシュする。** ファイルを上書きしただけでは、
X・Facebook・LINE・Slackなどは**古い画像を出し続ける**（数日〜数週間）。

- 画像を差し替えたら、`supporter/index.html` の `og:image` と `twitter:image` の
  `?v=` を必ず上げる（例 `?v=202610` → `?v=202611`）。URLが変わればキャッシュを素通りする
- JSON-LD の `primaryImageOfPage` は正規URLを指すため `?v=` を付けない
- すでに送ってしまったリンクの表示を更新したいときは、各サービスの
  キャッシュ削除ツール（Facebookのシェアデバッガー等）で取り直させる
- GitHub Pagesの画像は `cache-control: max-age=600`。ブラウザのキャッシュは10分で切れるので、
  **自分で見るときはスーパーリロードか時間をおけば新しい画像になる**

### アクセス解析（Googleアナリティクス 4）

- **測定ID `G-YTYQ8HKRXS`**（ストリーム名「合同会社LosToros（ロストロス）」・2026-09-28設定）。
  `js/analytics.js` の `GA_MEASUREMENT_ID` に記載。空にすると計測が止まる
- GAプロパティは池田さんのGoogleアカウント（ikeda@…）で作成。拡張計測機能はON
- 標準の計測に加えて次のイベントを送る:
  `begin_checkout`（Squareへ進むボタン・税込55,000円）/ `supporter_cta`（加入案内ボタン・設置場所つき）/
  `inquiry_cta`（事業ごとの相談ボタン）/ `generate_lead`（フォーム送信成功）/
  `section_view`（1秒以上表示されたセクション。どこで離脱したかを見る）
- `begin_checkout` と `generate_lead` はGA側で「キーイベント」に登録済み
- プライバシーポリシーにGA利用を明記済み（GAの規約上必要）

### Business Supporterの加入導線強化（Codex・2026-09-21）

**直近の最優先は年額50,000円（税別）のBusiness Supporter加入獲得。**
企業支援の実績は現時点ではないため、実績セクション追加は後日とする（池田さん指示）。

- トップに3特典・年額・自動更新と `#supporter` への加入CTAを追加。
- 既存の申込セクションをチーム紹介の直後へ移動。番号を全体で更新。
- ナビのPHILOSOPHY枠を「年額5万円で参画」に変更（理念の本文は残す）。
  CONTACTは `#contact-form` へ直接移動する。
- 決済リンクは `#supporter` 内の1か所に集約。PARTNER内の加入CTAも内容確認へ誘導。
  **決済は外部Squareページで完結する。埋め込み決済ではない。**
- 幅860px以下の固定CTAは `.hero`・`#supporter`・`#contact-form`・`.page-end`・`.site-footer` が
  少しでも見えている間、およびモバイルメニューが開いている間は非表示（`.page-end` は2026-10-23追加）。
  `/contact/`・`/supporter/`・`/privacy/` には固定CTAを置いていない。
  IntersectionObserver非対応時も非表示とし、通常リンクを使う。
- JS末尾の独立IIFEで制御。HTMLは `hidden` で開始。CSSは末尾の
  `Supporter conversion` ブロックにまとめている。
- 320px幅での見出し・事業欄・パートナー例・CONTACTのはみ出しも修正。
- 金額・特典・自動更新条件・Squareリンク・受信APIは変更なし。
  未確認の解約期限・返金条件・交流会日程・ロゴ掲載時期は創作しない。
- ローカル検証：PC / 390px / 320px表示、ページ内リンク、メニュー、固定CTAの
  表示切替、問い合わせへの移動、JS構文・差分チェック。実決済とメール送信は未実施。

詳細と再確認手順は [変更記録](docs/changes/2026-09-21-supporter-conversion.md) を参照。
別の作業環境から再開するときは、公開ブランチの最新を取得してから編集すること。
古いローカル変更をそのままpushして本変更を上書きしない。

### BUSINESS：5事業領域（2026-08-10に再編）

`TRACK TEAM` / `BRAND PARTNERSHIP` / `SPORTS & COMMUNITY` /
`CREATIVE & CONTENT` / `HEALTH & PRODUCTIVITY`

- 各事業は「事業名 → 一言 → 提供内容リスト → この事業について相談する」の統一フォーマット
- TRACK TEAM には「CORE — すべての事業の起点となるブランド資産」を明示
- 健康経営は 分析→設計→実行→評価→改善 の一気通貫を図示
- **CTAの `data-inquiry` 属性が問い合わせ種別を引き継ぐ**（js/main.js で実装）。
  種別の選択肢を変えるときは `data-inquiry` の値と完全一致させること

### PARTNER セクション

HERO →「WHY PARTNER WITH LOSTOROS」(5項目) → 「PARTNERSHIP EXAMPLES」(5例) →
「PARTNERSHIP PLAN」→ OUR PARTNERS（ロゴ）→ FOUNDING PARTNER 募集 → CTA(2導線)

- **個別プランは商談導線、Business Supporterは `#supporter` で条件確認後にSquare決済へ進む**
- **Business Supporter の案内に「商談不要」「商談なし」の表現は使わない**（2026-10-23 池田さん指示）。
  言い換えは「オンラインでお申し込みいただけます」。シェア画像の文言も同じ
- **上位区分（2026-12-18時点）**：Activation Partner = 株式会社エール ／ Team Partner = ライズ東京株式会社（ライズマットレス）。
  エール → https://www.kkyell.co.jp/ ／ ライズ東京 → https://www.risetokyo.jp/
- Business Supporter のロゴは **FreeZia Sports・株式会社フォーアシスト・OKIGAI・Authense司法書士法人・
  一般社団法人 日本ビジネスコンディショニング協会（NBCA）・BASE FOOD・株式会社まちのプロデューサーズ** の7社で、**全社 Business Supporter**
  （2026-11-27 池田さん確認。まちのプロデューサーズは 2026-12-02 追加）。「BUSINESS SUPPORTER」の段に、PCは1行7社・タブレットは4社・スマホは3社で並ぶ。
  **2026-11-27から、ロゴは `content/partners.json` に書いて `node tools/build.cjs` を実行する**（3ページが自動でそろう）。
  区分ごとの1行の社数とロゴの高さは `css/style.css` の「パートナーの区分」（`.pt-grid--区分名`）で決めている。
  以前の区分なしの並べ方（`.pt-logos`）は廃止した
- 各ロゴは先方サイトへのリンク（新しいタブ・`rel="sponsored noopener"`）。
  FreeZia Sports → https://freeziasports.com/ ／ フォーアシスト → https://www.4assist.co.jp/ ／
  OKIGAI → https://okigai.jp/ ／ Authense司法書士法人 → https://authense-js.jp/ ／
  NBCA → https://www.nbca.or.jp/ ／ BASE FOOD（社名表記「BASE FOOD（ベースフード）」）→ https://shop.basefood.co.jp/
- **Authense司法書士法人のロゴはブランドガイドラインに従う**：色は Authense Blue `#143377`・Gold `#C1A581`、
  周囲に「t」の幅ぶんの余白（SVGに含めてある）、縦横比の変更・回転・影・色の変更・暗い背景は禁止。
  そのためロゴのリンクに触れたときは**薄くせず少し浮かせるだけ**にしている（全社共通）
  **協賛関係のリンクには `rel="sponsored"` を必ず付ける**（付けないとGoogleのガイドライン違反とみなされる恐れ）
- **区分（2026-11-27〜）**：`founding`（Founding Partner・500万円〜・最大3社）/ `official`（Official Partner・300万円）/
  `activation`（Activation Partner・100万円）/ `team`（Team Partner・30万円）/
  `supporter`（Business Supporter・5万円。ロゴなし・社名のみも可）。上から順に、上位ほど大きく表示。
  founding / official は `/partner/` で紹介文（`description`）も出せる。**0社の区分は表示しない**
- **各パートナープランの名称・金額・内容は営業資料 v4.2（2026-11-27受領）にある**。ただしサイトの PARTNERSHIP PLAN は
  引き続き「企業ごとに設計します」のまま（料金は商談で見せる方針・決定事項7）。区分名はロゴの見出しにだけ使う

---

## デザイン方針

### 配色（`css/style.css` の `:root`）

| 変数 | 値 | 用途 |
|---|---|---|
| `--ink` | `#0c0c0d` | 黒背景 |
| `--ink-soft` | `#161618` | やや明るい黒 |
| `--paper` | `#f4f2ec` | 白背景・白文字 |
| `--red` | `#c8102e` | 唯一のアクセント色（闘牛の赤） |

**色数を極端に絞ることがこのデザインの核**。赤は「ここぞ」の1点のみ。
自社の写真・動画はすべて `filter: grayscale(1)` でモノクロ化する。

### フォント

| 変数 | フォント | 用途 |
|---|---|---|
| `--disp` | Goldman | 大きな価格の数字（「50,000」）だけ |
| `--jp` | Noto Sans JP | それ以外すべて（見出し・本文・数字・メールアドレス） |

ロゴは**フォントではなく画像**（`wordmark.png` / `logo-lockup.png`）。
表記は **LとTのみ大文字の `LosToros`** が正式。

### ロゴ・ファビコン

- ファビコンは**黒地に白の闘牛マーク**。元ロゴは赤だが検索結果の白背景で沈むため反転
- Googleの要件により **48pxの倍数の正方形**（48/96/144/192/512）。`/favicon.ico` はルート必須

### パートナーロゴの扱い（重要）

- **他社ロゴは改変しない**。モノクロ化もしない（先方のブランド規定に触れる可能性）
- 原色のロゴを正しく見せるため、**白地（#fff）の帯に枠線なしで配置**する。
  Bath Rugby等のパートナー掲載を参照した結果、これが最も自然
- **空き枠（OPEN）は並べない**。パートナー不在の印象を与えるため、
  募集は FOUNDING PARTNER のメッセージで表現する

### レイアウトとトーン

- 2026-10-23から**複数ページ構成**（上の「ページ構成」参照）。黒(`section--ink`)と白(`section--paper`)を交互に配置し、
  白セクションの上辺は `clip-path` で斜めに切ってスピード感を出す
- セクション見出しは**日本語1つだけ**（番号・英語の併記はしない。2026-12-25〜）
- メンバー紹介は**写真左・テキスト右**を縦に積む（千田さんが上）
- アニメーションは IntersectionObserver。`prefers-reduced-motion` を尊重

---

## これまでの主要な決定事項（理由つき）

1. **参考サイト freegamemgmt.com を「分解して翻訳」**
   - 「AIっぽい平均的なHPは嫌」という要望。丸コピーは著作権上NGなので、
     配色・タイポ・レイアウトの本質だけ抽出して闘牛×スプリントに置換
2. **フレームワークを使わず素のHTML/CSS/JS**
   - 依存が増えると引き継ぎが困難。この規模なら不要でGitHub Pagesにそのまま置ける
3. **ホスティングはGitHub Pages、ドメインはWixのまま**
   - Wixのサイトプランを諦めずに済み、**社用メールも影響を受けない**
4. **フォームはFormspreeではなくRenderの自前API**
   - 池田さんが知り合いのエンジニアに相談してRenderを希望したため
5. **`lostoros-api` を有料プラン（Starter $7/月）に**
   - 無料プランではSMTPが遮断されメールが届かない（後述）。
     有料化で解決し、サーバー休止による待ち時間もなくなった
6. **「スポンサー」ではなく「パートナー」で統一**（2026-08-10）
   - 「企業に応援してもらう」関係ではなく「企業と共に価値をつくる」位置づけにするため。
     5万円プランも当初 Business Supporter だったが Business Partner に統一した。
   - **ただし2026-09-21に5万円プランのみ Business Supporter へ戻した**（池田さん判断）。
     Squareの商品名が「LosToros Business Supporter」で、そちらに合わせたため。
     **「パートナー」で統一する方針自体は、それ以外の箇所では今も有効**
     （PARTNERセクション名・パートナーシップ・OUR PARTNERS などは変更していない）
7. **営業資料の情報を全部は載せない**
   - 料金プラン表・比較表・資金使途は商談で見せる情報。
     サイトに載せると読ませる圧が強くなり問い合わせのハードルが上がる
8. **FAQセクションを削除**（2026-08-10）
   - スクロール量が増え離脱が懸念されたため。
     **表示と構造化データは一致必須**なので、FAQPageのJSON-LDも同時に削除した。
     復活させるなら別ページ（/faq）に切り出すのが望ましい
9. **Business Supporter の申込をSquare決済に一本化**（2026-09-21）
   - Squareの決済ページが**会社名・ご担当者名・電話・メールをすべて収集する**ため、
     サイト側の申込フォームは必須項目が完全に重複していた。
     同じ項目を2回入力させると離脱するため、**サイトのフォームを廃止**し
     ボタンから決済ページへ直接飛ばす形にした（池田さんの判断）
   - 失われたのは「ご連絡事項（任意）」のみ。お問い合わせフォームで代替できる
   - **決済は年額50,000円（税別）のサブスクリプションで、12ヶ月ごとに自動更新される。
     Squareが実際に請求するのは税込55,000円**（2026-10-07にSquare・サイトとも税別表記へ統一）。
     サイトに自動更新の明記が必須（`.sp-renew` と CTA下の注記）。
     金額や更新条件をSquare側で変えたら、**サイトの記載も必ず合わせること**
   - 決済リンク: `https://checkout.square.site/merchant/ML0T9EW3MMN9M/checkout/W4OKDYD2RMRS367KOMCCIICW`
     （`index.html` の `#supporter` と `supporter/index.html` の `#plan` に1か所ずつ。
     それ以外の加入ボタンはすべて内容確認のセクションへ移動させてから決済へ進ませる）

---

## ハマったポイント・注意点

### 1. Renderの無料プランはSMTPを遮断している（最大の落とし穴）

- 2025年9月からポート25/465/587への送信がブロック。設定が正しくても
  **約2分でタイムアウト**する
- 解決策は2つ。現在は**方式B（有料化）**
  - 方式A: `RESEND_API_KEY` を設定すると `server/index.js` が自動でHTTP API送信に切り替わる（実装・テスト済み）
  - 方式B: Starterプラン以上 ← **現在こちら**
- `/healthz` が `{"mail":true,"mode":"smtp"}` を返しても、
  無料プランでは**実際には送れない**。healthzだけで判断しないこと

### 2. CSSの落とし穴（実際に2回踏んだ）

- **グリッド/フレックスの項目は既定で中身より縮まない**。
  大きなロゴ画像を入れると列が広がり枠外へはみ出す → `min-width: 0` が必要
- **同じ詳細度なら後に書いた方が勝つ**。`.cfield input { width:100% }` が
  後方にあるため、チェックボックスは `input[type="checkbox"]` で詳細度を上げて打ち消している
- **`mix-blend-mode` は固定ヘッダー本体に指定する**。`position:fixed` + `z-index` の要素は
  独立した重なり層になるので、中のロゴやナビに指定しても背景のページとは合成されない。
  公開当初から白セクション上でロゴが白く消えていた原因（2026-09-28に修正）。
  メニューを開いている間は `.is-menu-open` で反転を止めている
- **WebP用の `<picture>` は `display: contents`、中の `<source>` は `display: none`**。
  これをしないと、グリッドの中で `<source>` が1マスを占有し、写真が隣の列にずれる
- **英語見出しの `<br class="pc">` の前には半角スペースを入れる**。スマホではbrが消えて
  「BRANDPARTNERSHIP」のように単語がつながる
- **画面に固定した全面の層に `mix-blend-mode` を付けない／再生中の動画に CSS `filter` をかけない**。
  スクロールのたびに画面全体の描き直しが起きてカクつく（2026-11-27に粒子の層と動画の filter を外して解消）。
  ヘッダーの `mix-blend-mode: difference` は計測で影響が小さかったため残している

### 3. Wixの DNS設定は「@」が使えない

- ルートドメインのAレコードは**ホスト名を空欄**にする（`@` は弾かれる）
- **MX・TXTレコードには絶対に触らない**。触ると社用メールが止まる
- 社用メールの中身は **Google Workspace（Wix経由で購入）**。MXは `aspmx.l.google.com` 系、
  SPFは `include:_spf.google.com`。2026-10-23時点で **DKIM（`google._domainkey`）と
  DMARC（`_dmarc`）は未設定**。設定する場合は既存のMX・TXTを消さず「追加」のみ行う
- メンバーを増やすときは Wix の「Business Email」→「Add Users」でメールボックスを追加購入する
  （サイトプランの変更は不要）。購入後に Google管理コンソールでユーザーを作成する
- ネームサーバー変更は不可だが、DNSレコード編集（ポインティング方式）は可能

### 4. GitHub Pagesの公開ブランチは `main` ではない

- `claude/lostoros-corporate-site-dzn7az` が公開元。間違えると本番に反映されない

### 5. コンテナ再起動で作業ファイルが消えることがある

- 作業ディレクトリが初期状態（README.mdのみ）に戻る場合がある。
  **リモートには残っている**ので復旧できる:
  `git fetch origin <branch> && git reset --hard origin/<branch>`

### 6. ヒーロー動画の扱い（2026-08-14に方針変更）

当初は「画質は絶対落としたくない」という要望から音声削除のみの無劣化運用だったが、
**4K素材（2160x3840・24秒・137MB）の受領に伴い再エンコード方式へ変更した**。理由:

- GitHubは1ファイル100MBが上限。137MBはそもそもリポジトリに置けない
- 137MBのままでは閲覧者の待ち時間が実用外

**画質は落ちていない。** 元が404x720と低解像度だったため、圧縮しても解像度が3.5倍になり
実際の見え方は大幅に向上している。CRF 23/26/28/31 を等倍で比較して差が出ないことを
確認した上で、現行とほぼ同容量に収まる CRF 31 を採用している。

- 元素材は4K・24fps・被写界深度が浅い（背景がボケた柔らかい絵）ため、
  高いCRFでも破綻しない。次回も等倍比較で確認してから決めること
- **エンコード時点でモノクロ化している**（`format=gray`）。カラーで使いたくなったら元素材から作り直す。
  以前は CSS でも `filter: grayscale(1) contrast(1.06) brightness(.92)` をかけていたが、
  スクロールがカクつく原因になるため2026-11-27に外し、明るさの分は暗幕（`.hero-video::after`）で補っている
- **素材は 18.28秒からロゴのアウトロ（黒背景＋闘牛マーク・約5.7秒）が始まる。
  ループ背景では24秒に1回、全体の約24%が黒画面になる。**
  一度これを避けて18.28秒でカットしたが、比較ページで見比べた結果
  **池田さんの判断で全編24秒（ロゴあり）を採用**した（2026-08-14）。
  短縮版に戻す場合は下のコマンドに `-t 18.28` を足すだけでよい
- 再現コマンド（PC用）:
  ```
  ffmpeg -i src.mp4 -an \
    -vf "scale=1440:2560:flags=lanczos,format=gray,format=yuv420p" \
    -c:v libx264 -profile:v high -preset slow -crf 31 \
    -pix_fmt yuv420p -movflags +faststart assets/hero-video.mp4
  ```
  スマホ用は `scale=810:1440` / `-crf 30`
- **元の137MBファイルはリポジトリに入れていない**。池田さんのGoogleドライブが原本

### 7. この作業環境の癖

- 外部サイトをブラウザで開くには追加設定が必要:
  ```js
  chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',        // playwright install は不要
    args: ['--no-sandbox', '--ssl-version-max=tls1.2'],  // TLS1.3がプロキシに弾かれる
    proxy: { server: process.env.HTTPS_PROXY },
  })
  ```
  ローカル(127.0.0.1)へは proxy を外すこと
- `pkill -f "node index.js"` は**自分のシェル自身にマッチして落ちる**。PIDを特定して kill する
- コンテナ再起動後は Pillow / playwright の再インストールが必要な場合がある
- **ローカル確認でGoogle Fontsを効かせる方法**：ブラウザはプロキシなしで起動し、
  `fonts.googleapis.com / fonts.gstatic.com` へのリクエストだけを
  `playwright.request.newContext({ proxy })` 経由で取得して `route.fulfill` で返す。
  フォントなしで測ると見出しの折り返し判定が狂う
- **画像生成用のフォントファイル**は GitHub（raw）からは403で取れない。
  Google Fonts API（`fonts.googleapis.com/css2?family=...`）を古いUser-Agentで叩くと
  TTFのURLが返る。日本語は `&text=使う文字` を付けると必要な字だけの小さなファイルになる

### 8. 検索から一時的に消えた（2026-08-17に解消）

`site:lostoros.net` が0件になり、Search Consoleは
**「クロール済み - インデックス未登録」**を表示していた。**サイト側の不具合ではない。**

- Googlebotのクロールは成功。noindex・robots.txt・DNS・canonical すべて正常だった
- 原因は**ドメインが新しく（取得から約2か月）、1ページのみで、外部リンクが実質ゼロ**だったこと。
  Search Consoleの「参照元ページ」は3件で、うち2件は無関係な海外・国内のスパム掲示板
- 対処: ①インデックス登録をリクエスト ②SNSプロフィールにURL記載
  ③構造化データに `sameAs` 追加 ④sitemapのlastmod更新
- 結果、**「合同会社ロストロス」で1位表示に復帰**（法人情報サイトより上）

**同じ症状が出たら、まず設定を疑うのではなくSearch Consoleの文言を見ること。**
「クロール済み - インデックス未登録」は設定ミスではなく、Googleの評価待ちを意味する。

なお**検索結果のファビコンはページ本体より遅れて反映される**（別クローラー・別スケジュール）。
出ていなくてもアイコンを作り直さないこと。取得がやり直しになって余計に遅くなる。

---

## 未対応のTODO

- [x] ~~**パートナープランの詳細**~~ → 営業資料 v4.2 で受領（2026-11-27）。ロゴの区分分けに反映。
      PARTNERSHIP PLAN の本文に金額を載せるかは未定（現状は載せない方針）
- [x] ~~**現在のパートナー6社の区分**~~ → 全社 Business Supporter と確認（2026-11-27）。`supporter` に設定済み
- [x] ~~**Googleアナリティクスの測定ID**~~ → 設定済み（2026-09-28）
- [x] ~~**GAでキーイベントを指定**~~ → `begin_checkout` と `generate_lead` を登録済み（2026-09-28・池田さん作業）。
      作成方法は「コードを使用して作成」、デフォルト値は「設定しない」（サイト側が金額を送るため）。
      ※「コードなしで作成」は page_view を条件にした別イベントが作られてしまうので使わない
- [ ] **利用規約ページ**。Business Supporter 申込前の規約確認用。**解約の方法・返金の有無・
      特典の提供時期**が未決定。サイトには「解約はいつでも可能」とだけあり、方法の記載がない
- [ ] **特定商取引法に基づく表記**。企業向け取引なら不要の可能性が高いが、個人事業主の申込も
      あり得るため置くのが無難。所在地・電話番号が必要。最終判断は専門家へ（未確認）
- [ ] **インボイス登録番号・領収書の発行方法**。企業の経理から必ず聞かれる。登録の有無は**未確認**
- [x] ~~**プライバシーポリシー**~~ → `/privacy/` に掲載（2026-09-28）。
      所在地は「ご請求に応じて遅滞なくお知らせします」としている（法令上この形も認められる）。
      **千田さん・池田さんの内容確認は未了**。所在地を載せる場合は窓口の表に追記
- [x] ~~**Business Supporter専用ページ**~~ → `/supporter/` に掲載（2026-09-28）
- [ ] **BUSINESSの「BRAND PARTNERSHIP」とPARTNERの「WHY」「EXAMPLES」の内容が重複**。
      統合すればさらに短くなるが、修正案PDFで承認された文面を削ることになるため池田さんの判断待ち
- [x] ~~**活動報告（NEWS）**~~ → `/news/` を新設（2026-11-27）。最初の3記事は池田さんの確認待ち。
      **公開後に Search Console で sitemap.xml の再送信を池田さんに依頼**。大会出場の予定・結果を中心に月1〜2本が目安
- [x] ~~**決済・振込フロー**~~ → **Square決済に決定**（2026-09-21）。振込運用は廃止
- [x] ~~**ページが長い**~~ → 複数ページ化で解消（2026-10-23。トップのスマホ 16,120px → 6,133px）。
      BUSINESSとPARTNERの内容重複（上記）は別ページに分かれたので、統合の必要性は下がった
- [ ] **表示速度**。以前はスマホ実測で表示完了まで約13秒（動画4.4MB＋画像）。
      2026-08-14に**スマホは2.2MBの軽量動画を配信**するようにしたので改善見込み。
      2026-09-28の計測では、こちらの回線で約2秒で表示完了（スマホ合計3.8MB）。
      team-duo はWebP化済み（349KB → 202KB）。**実機での再計測はまだ**
- [x] ~~**SNSプロフィールへのURL記載（創業者2名分）**~~ → **完了**（2026-08-17）。
      池田さん = Instagram / X / LinkedIn、千田さん = Instagram / LinkedIn を
      それぞれ Person の `sameAs` に追加済み。両者のプロフィール側にもURL記載済み
- [x] ~~**会社の公式SNSアカウント**~~ → Instagram `lostoros_trackteam` を開設（**開設日は2026-11-01**・池田さん確認）。
      2026-11-27から全ページのヘッダー・フッターにリンクあり。
      Organization（`#organization`）と SportsTeam（`#team`）の `sameAs` に追加済み。
      プロフィールのリンク欄に `https://lostoros.net` と `/contact/` を設定。
      ほかのSNSを開設したら同じ2か所の `sameAs` に足す
- [ ] **FreeZia Sports社からの被リンク**（池田さんが依頼中）。
      SNSのリンクは多くが nofollow で順位への効果は限定的。
      同業種の実サイトからの1本が、新しいドメインには最も効く
- [ ] **実績（PROOF）セクション**。大会結果・取り組み事例・メディア掲載など。
      実績が増えたら追加できる構造にしてある
- [ ] **会社概要の追加情報**（所在地・設立年月・資本金）を載せるか未定。
      `index.html` の `company-table` に `<!-- TODO -->` コメントあり
- [ ] **Render Static Site（`lostoros-site`）の扱い**。未使用。使わないなら削除してよい
- [ ] **nodemailer 6.10.1 → 10系への更新**（npm audit で高が1件残る）。大きな版の更新のため、
      **本番でテスト送信できる日に**行う。フォーム入力から該当処理に届く経路は2026-10-22にふさいだ
      （返信先を `{ name, address }` で渡し、メール欄は254文字・記号を拒否）

### 判断待ち・未確認事項

- Wixのサイトプランを解約するか**未確認**。解約前に「メールの契約がサイトプランに
  含まれていないか」をWixサポートに確認する必要がある
- ドメイン更新（2027-06-14）後の方針。池田さんは「切れたらonrender.comのURLで」と
  言っているが、他社へ移管して `lostoros.net` を維持する案も提示済み。**結論は未定**。
  なお現在サイトはGitHub Pagesで動いているため、ドメインを手放した場合のURLは
  `onrender.com` ではなく `kpi1109gm-dot.github.io/lostoros-website/` になる
  （Renderへ引っ越せば `lostoros-site.onrender.com`）。`@lostoros.net` のメールも使えなくなる
- 会話中にGoogle検索結果として「所在地: 東京都世田谷区経堂1丁目15番22号キョウドウゲート102、
  法人番号9010903011019、設立2026年7月」が表示されたが、これは**公開登記情報を
  第三者サイトが掲載したもの**で、クライアントから直接受領した情報ではない。
  サイトに載せる際は本人確認が必要
