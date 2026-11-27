// サイトの「自動で作る部分」をまとめて更新する。何度実行しても結果は同じ。
//
//   npm install --no-save budoux@0.8.4   ← 初回（またはコンテナ再起動後）だけ
//   node tools/build.cjs
//
// やること:
//   1. パートナーロゴ  content/partners.json → トップ・/partner/・/supporter/ の OUR PARTNERS
//   2. ニュース        content/news/*.md     → /news/ 一覧・各記事ページ・トップのNEWS・RSS・sitemap.xml
//   3. 改行の目印      全ページの日本語に <wbr> を入れ直す（tools/wbr.cjs。BudouX がないときは飛ばす）
//
// 実行しなくてもサイトは壊れない（前回作ったHTMLがそのまま表示される）。
const partners = require('./partners.cjs');
const news = require('./news.cjs');
const wbr = require('./wbr.cjs');

try {
  // 改行の目印（<wbr>）を入れる準備。BudouX がなければ入れずに進める
  const parser = wbr.loadParser();
  const finish = parser ? html => wbr.wbrHtml(html, parser) : html => html;

  const p = partners.build(finish);
  console.log(`パートナー: ${p.count}社 ／ 更新したページ: ${p.changed.join(', ') || 'なし（変更なし）'}`);
  p.warnings.forEach(w => console.log(`  ⚠ ${w}`));

  const n = news.build(finish);
  console.log(`ニュース: 公開${n.count}件（下書き${n.drafts}件） ／ 更新したファイル: ${n.changed.length}件`);
  n.changed.forEach(f => console.log(`  - ${f}`));
  n.removed.forEach(f => console.log(`  - 削除: ${f}`));
  n.warnings.forEach(w => console.log(`  ⚠ ${w}`));

  // 手で書き換えたページの文章にも目印を入れ直す（変わらないページは触らない）
  const w = parser ? wbr.run({ quiet: true }) : null;
  if (w) {
    console.log(`改行の目印（<wbr>）: OK${w.length ? `（ほかに入れ直したページ: ${w.join(', ')}）` : ''}`);
  } else {
    console.log('改行の目印（<wbr>）: BudouX がないため飛ばしました。`npm install --no-save budoux@0.8.4` のあと、もう一度実行してください');
  }
} catch (e) {
  console.error(`\n✖ 止まりました: ${e.message}\n`);
  process.exit(1);
}
