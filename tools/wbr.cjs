// 日本語の文章に「ここで改行してよい目印」（<wbr>）を文節ごとに入れる。
//
// スマホで「る。」「お」のように1〜2文字だけ次の行に落ちるのを防ぐため（2026-11-01）。
// CSSの word-break: keep-all と組み合わせると、改行は文節の切れ目だけで起きる。
// 文節の判定には Google の BudouX を使う。サイトの表示には何も読み込まない（この作業用のみ）。
//
// 使い方（文章を書き換えたあとに実行。何度実行しても結果は同じ）:
//   npm install --no-save budoux@0.8.4
//   node tools/wbr.cjs
//
// ※ 版は 0.8.4 に固定する（2026-11-01 の作業時の版）。0.9 以降は文節の区切り方が少し違い、
//   実行すると既存の全ページの改行位置が変わってしまう（2026-11-27 に確認）。
//
// ※ ニュースやパートナーロゴを更新する `node tools/build.cjs` は、最後にこの処理も自動で行う。
//
// 実行しなくてもサイトは壊れない。その文章だけ、普通の折り返しになる。
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// 手で書いている8ページ ＋ tools/build.cjs が作るニュースのページ
function targetFiles() {
  const pages = ['index.html', 'about', 'business', 'members', 'partner', 'contact', 'supporter', 'privacy']
    .map(f => path.join(ROOT, f.endsWith('.html') ? f : f + '/index.html'));
  const newsDir = path.join(ROOT, 'news');
  if (fs.existsSync(newsDir)) {
    pages.push(path.join(newsDir, 'index.html'));
    for (const d of fs.readdirSync(newsDir, { withFileTypes: true })) {
      const f = path.join(newsDir, d.name, 'index.html');
      if (d.isDirectory() && fs.existsSync(f)) pages.push(f);
    }
  }
  return pages.filter(f => fs.existsSync(f));
}

// 中身を書き換えてはいけない要素（<wbr> を入れると壊れる・意味がない）
const SKIP = /^(script|style|title|head|option|select|textarea|noscript|pre|code)$/;
const JA = /[぀-ヿ㐀-鿿！-｠]/;

// BudouX が入っていなければ null を返す（呼び出し側で「未実行」と案内する）
function loadParser() {
  try {
    return require('budoux').loadDefaultJapaneseParser();
  } catch (e) {
    return null;
  }
}

function makeAddWbr(parser) {
  return function addWbr(text) {
    if (!JA.test(text)) return text;
    // 文字参照（&amp; など）は1文字の目印に置き換えてから区切り、あとで戻す
    const ents = [];
    const plain = text.replace(/&[#a-zA-Z0-9]+;/g, m => { ents.push(m); return String.fromCharCode(0xE000 + ents.length - 1); });
    return parser.parse(plain).join('<wbr>').replace(/[\uE000-\uF8FF]/g, c => ents[c.charCodeAt(0) - 0xE000]);
  };
}

// HTML全体を受け取り、<wbr> を入れ直した HTML を返す
function wbrHtml(html, parser) {
  const addWbr = makeAddWbr(parser);
  const src = html.replace(/<wbr>/g, '');
  const stack = [];
  return src.split(/(<!--[\s\S]*?-->|<[^>]+>)/).map(part => {
    if (part.startsWith('<!--')) return part;
    const tag = part.match(/^<\/?([a-zA-Z0-9]+)/);
    if (tag) {
      const name = tag[1].toLowerCase();
      if (part.startsWith('</')) { const i = stack.lastIndexOf(name); if (i >= 0) stack.length = i; }
      else if (!/\/>$/.test(part) && !/^(br|img|input|meta|link|source|hr|wbr|col|area|embed|track)$/.test(name)) stack.push(name);
      // PCだけの改行（<br class="pc">）はスマホでは消えるので、代わりに改行してよい目印を置く
      if (name === 'br' && !part.startsWith('</') && stack.includes('body')) return part + '<wbr>';
      return part;
    }
    return stack.some(t => SKIP.test(t)) || !stack.includes('body') ? part : addWbr(part);
  }).join('');
}

// 対象の全ページに <wbr> を入れ直す。中身が変わったファイルの一覧を返す。BudouX がなければ null
function run({ quiet = false } = {}) {
  const parser = loadParser();
  if (!parser) return null;
  const changed = [];
  for (const file of targetFiles()) {
    const src = fs.readFileSync(file, 'utf8');
    const out = wbrHtml(src, parser);
    if (out !== src) { fs.writeFileSync(file, out); changed.push(path.relative(ROOT, file)); }
    if (!quiet) console.log(path.relative(ROOT, file), (out.match(/<wbr>/g) || []).length);
  }
  return changed;
}

module.exports = { run, wbrHtml, loadParser, targetFiles };

if (require.main === module) {
  if (!run()) {
    console.error('BudouX が見つかりません。先に `npm install --no-save budoux@0.8.4` を実行してください。');
    process.exit(1);
  }
}
