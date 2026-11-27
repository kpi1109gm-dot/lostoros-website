// ニュース（/news/）を content/news/*.md の原稿から作り直す。
//
// 原稿1つ（content/news/20261127-news-open.md など）から、次をまとめて作る:
//   news/<ファイル名>/index.html   記事ページ（URLは https://lostoros.net/news/<ファイル名>/）
//   news/index.html                一覧ページ（年ごと・カテゴリで絞り込み）
//   index.html の NEWS 欄           トップに最新3件（<!-- NEWS:START --> 〜 <!-- NEWS:END -->）
//   news/feed.xml                  RSS（ニュースリーダー・外部サービス連携用）
//   sitemap.xml の NEWS 部分        検索エンジン向け
//
// 原稿の書き方は docs/news-guide.md と content/news/_template.md を参照。
// ヘッダー・フッター・固定CTA・CSS/JSの版は about/index.html から写すので、
// メニューを変えたら8ページを直したあとに `node tools/build.cjs` を実行すれば記事ページにも反映される。
const fs = require('fs');
const path = require('path');
const { ROOT, SITE, esc, fileOf, imageSize, replaceBlock, read, write } = require('./lib.cjs');

const SRC_DIR = 'content/news';
const OUT_DIR = 'news';
const TOP_COUNT = 3; // トップに出す件数
const GENERATED = '<!-- 自動生成（tools/build.cjs） -->';

// カテゴリ。原稿の category: には key・日本語名・英語名のどれを書いてもよい
const CATEGORIES = [
  { key: 'press', jp: 'プレスリリース', en: 'PRESS RELEASE', alias: ['プレス', 'press release'] },
  { key: 'info', jp: 'お知らせ', en: 'INFORMATION', alias: ['news', 'information'] },
  { key: 'activity', jp: '大会・活動', en: 'ACTIVITY', alias: ['大会', '活動', '活動報告', '大会結果', 'race', 'competition'] },
  { key: 'media', jp: 'メディア掲載', en: 'MEDIA', alias: ['メディア', '掲載', 'メディア出演'] },
];

const CONTACT_PRESS = '/contact/?type=' + encodeURIComponent('取材・メディア') + '#contact-form';

let warnings = [];

// ---------------------------------------------------------------- 原稿の読み込み

function findCategory(value) {
  const v = String(value || '').trim().toLowerCase();
  return CATEGORIES.find(c => [c.key, c.jp, c.en, ...c.alias].some(n => n.toLowerCase() === v));
}

function parseDate(value, where) {
  const m = String(value || '').trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!m) throw new Error(`${where}: date は 2026-11-27 の形で書いてください（今は "${value || ''}"）`);
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) throw new Error(`${where}: date "${value}" は存在しない日付です`);
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// 先頭の --- 〜 --- に書いた「項目: 値」を読む
function parseFrontMatter(text, where) {
  const m = text.replace(/^﻿/, '').match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!m) throw new Error(`${where}: 先頭に --- で囲んだ項目（title・date・category）がありません`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const kv = line.match(/^([A-Za-z_]+)\s*[:：]\s*(.*)$/);
    if (!kv) throw new Error(`${where}: 「${line.trim()}」が読めません（「項目: 値」の形で書いてください）`);
    meta[kv[1].toLowerCase()] = kv[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { meta, body: m[2] };
}

function loadPosts() {
  const dir = path.join(ROOT, SRC_DIR);
  if (!fs.existsSync(dir)) return { posts: [], drafts: 0 };
  const posts = [];
  let drafts = 0;
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.md') || name.startsWith('_') || /^readme/i.test(name)) continue;
    const where = `${SRC_DIR}/${name}`;
    const slug = name.replace(/\.md$/, '');
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
      throw new Error(`${where}: ファイル名は半角の小文字・数字・ハイフンだけにしてください（例: 20261127-partner-abc.md）。ファイル名がそのままURLになります`);
    }
    const { meta, body } = parseFrontMatter(fs.readFileSync(path.join(dir, name), 'utf8'), where);
    if (/^(true|yes|1|下書き)$/i.test(meta.draft || '')) { drafts++; continue; }
    if (!meta.title) throw new Error(`${where}: title（タイトル）がありません`);
    const category = findCategory(meta.category);
    if (!category) throw new Error(`${where}: category は ${CATEGORIES.map(c => c.jp).join(' / ')} のどれかにしてください（今は "${meta.category || ''}"）`);
    const date = parseDate(meta.date, where);
    const updated = meta.updated ? parseDate(meta.updated, where) : null;
    const compact = date.replace(/-/g, '');
    if (/^\d{8}/.test(slug) && !slug.startsWith(compact)) warnings.push(`${where}: ファイル名の日付と date（${date}）が違います`);
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 日本時間
    if (date > today) warnings.push(`${where}: date（${date}）が未来の日付です。公開すると今すぐ表示されます`);

    const image = meta.image ? normalizePath(meta.image) : null;
    let imageInfo = null;
    if (image) {
      imageInfo = imageSize(image);
      const bytes = fs.statSync(fileOf(image)).size;
      if (bytes > 800 * 1024) warnings.push(`${where}: 画像 ${image} が ${Math.round(bytes / 1024)}KB あります。表示が遅くなるので 500KB 以下に縮めるのがおすすめです`);
    }
    const html = markdown(body, where);
    posts.push({
      slug, date, updated, category, image, imageInfo,
      imageAlt: meta.image_alt || meta.title,
      title: meta.title,
      summary: meta.summary || summarize(body),
      html,
      url: `/${OUT_DIR}/${slug}/`,
    });
  }
  // 新しい順。同じ日付ならファイル名の後ろの順
  posts.sort((a, b) => (a.date === b.date ? (a.slug < b.slug ? 1 : -1) : (a.date < b.date ? 1 : -1)));
  return { posts, drafts };
}

// ---------------------------------------------------------------- 本文（Markdown の一部）を HTML に
//
// 使える書き方（docs/news-guide.md にも記載）:
//   空行で段落を分ける。段落の中の改行はそのまま改行になる
//   ## 見出し / ### 小見出し
//   - 箇条書き（「・」でもよい） / 1. 番号付き
//   > 引用
//   **太字**
//   [リンクの文字](https://...)  ※外部サイトは新しいタブで開く。PDFには「PDF」の印が付く
//   https://... と書いたURLは自動でリンクになる
//   ![画像の説明](/assets/news/xxx.jpg "画像の下に出す説明（省略可）")  ※1行に画像だけ
//   → [ボタンの文字](https://...)  ※1行にこれだけ書くとボタンになる（Instagramや大会結果ページへの案内など）
//   | 表 | の | 形 |  （1行目が見出し、2行目に |---|---| ）
//   ---  区切り線
//   < で始まる行（HTML）はそのまま出す（動画の埋め込みなど）

function normalizePath(p) {
  p = String(p).trim();
  if (/^(https?:|mailto:|tel:|#|\/)/.test(p)) return p;
  if (/^www\./.test(p)) return 'https://' + p;
  return '/' + p.replace(/^\.?\//, '');
}

function checkLocal(href, where) {
  if (!href.startsWith('/') || href.startsWith('//')) return;
  const clean = href.split(/[?#]/)[0];
  const f = fileOf(clean);
  const exists = fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html')));
  // /news/xxx/ は同じ実行で作られるので、原稿があるかで判断する
  const newsSlug = clean.match(/^\/news\/([a-z0-9-]+)\/?$/);
  if (newsSlug && fs.existsSync(path.join(ROOT, SRC_DIR, newsSlug[1] + '.md'))) return;
  if (!exists) warnings.push(`${where}: リンク先 ${href} がサイト内に見つかりません`);
}

function linkTag(href, label, where, cls) {
  href = normalizePath(href);
  checkLocal(href, where);
  const external = /^https?:\/\//.test(href) && !href.startsWith(SITE);
  const pdf = /\.pdf($|[?#])/i.test(href);
  const attrs = [`href="${esc(href)}"`];
  if (external || pdf) attrs.push('target="_blank"', 'rel="noopener"');
  const classes = [cls, pdf && !cls ? 'is-pdf' : ''].filter(Boolean).join(' ');
  if (classes) attrs.push(`class="${classes}"`);
  return `<a ${attrs.join(' ')}>${label}</a>`;
}

// 「→ [文字](URL)」の行はボタンにする。外部サイトは ↗、サイト内は → を添える
function buttonTag(label, href, where) {
  const external = /^https?:\/\//.test(href) && !href.startsWith(SITE);
  const arrow = external ? '↗' : '→';
  return `<p class="news-cta">${linkTag(href, `${inline(label, where)} <span aria-hidden="true">${arrow}</span>`, where, 'btn-outline')}</p>`;
}

function imgTag(src, alt, where) {
  src = normalizePath(src);
  let size = '';
  if (src.startsWith('/')) {
    const s = imageSize(src); // ファイルがなければここで止まる
    size = ` width="${s.width}" height="${s.height}"`;
    const bytes = fs.statSync(fileOf(src)).size;
    if (bytes > 800 * 1024) warnings.push(`${where}: 画像 ${src} が ${Math.round(bytes / 1024)}KB あります。500KB 以下に縮めるのがおすすめです`);
  }
  return `<img src="${esc(src)}" alt="${esc(alt)}"${size} loading="lazy">`;
}

function inline(text, where) {
  const keep = [];
  const hold = html => `\u0000${keep.push(html) - 1}\u0000`;
  let s = text;
  s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)/g, (m, alt, src) => hold(imgTag(src, alt, where)));
  s = s.replace(/\[([^\]]+)\]\(\s*([^)\s]+)\s*\)/g, (m, label, href) => hold(linkTag(href, inline(label, where), where)));
  s = s.replace(/https?:\/\/[A-Za-z0-9\-._~:/?#\[\]@!$&'*+,;=%]+/g, url => {
    const trimmed = url.replace(/[.,;:!?'\]]+$/, '');
    return hold(linkTag(trimmed, esc(trimmed), where)) + url.slice(trimmed.length);
  });
  s = esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
}

const RE = {
  heading: /^(#{1,4})\s+(.+?)\s*#*\s*$/,
  hr: /^\s*(-{3,}|\*{3,}|_{3,})\s*$/,
  image: /^\s*!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)\s*$/,
  button: /^\s*(?:→|->)\s*\[([^\]]+)\]\(\s*([^)\s]+)\s*\)\s*$/,
  quote: /^\s*>\s?/,
  ul: /^\s*(?:[-*]\s+|・\s*)/,
  ol: /^\s*\d+[.)]\s+/,
  table: /^\s*\|.*\|\s*$/,
  tableSep: /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/,
  html: /^\s*<(?:[a-zA-Z][a-zA-Z0-9-]*[\s>/]|!--)/,
};

function isBlockStart(line, next) {
  return RE.heading.test(line) || RE.hr.test(line) || RE.image.test(line) || RE.button.test(line) || RE.quote.test(line) ||
    RE.ul.test(line) || RE.ol.test(line) || RE.html.test(line) || (RE.table.test(line) && RE.tableSep.test(next || ''));
}

function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
}

function markdown(src, where) {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if (RE.html.test(line)) {
      const block = [];
      while (i < lines.length && lines[i].trim()) block.push(lines[i++]);
      out.push(block.join('\n'));
    } else if ((m = line.match(RE.heading))) {
      const level = Math.max(2, Math.min(4, m[1].length === 1 ? 2 : m[1].length));
      out.push(`<h${level}>${inline(m[2], where)}</h${level}>`);
      i++;
    } else if (RE.hr.test(line)) {
      out.push('<hr>');
      i++;
    } else if ((m = line.match(RE.image))) {
      const cap = m[3] ? `<figcaption>${inline(m[3], where)}</figcaption>` : '';
      out.push(`<figure class="news-figure">${imgTag(m[2], m[1], where)}${cap}</figure>`);
      i++;
    } else if ((m = line.match(RE.button))) {
      out.push(buttonTag(m[1], m[2], where));
      i++;
    } else if (RE.quote.test(line)) {
      const block = [];
      while (i < lines.length && RE.quote.test(lines[i])) block.push(lines[i++].replace(RE.quote, ''));
      out.push(`<blockquote>\n${markdown(block.join('\n'), where)}\n</blockquote>`);
    } else if (RE.ul.test(line) || RE.ol.test(line)) {
      const ordered = RE.ol.test(line);
      const marker = ordered ? RE.ol : RE.ul;
      const items = [];
      while (i < lines.length && lines[i].trim()) {
        if (marker.test(lines[i])) items.push(lines[i].replace(marker, ''));
        else if (/^\s+/.test(lines[i]) && items.length) items[items.length - 1] += '\n' + lines[i].trim();
        else break;
        i++;
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>\n${items.map(t => `  <li>${t.split('\n').map(x => inline(x, where)).join('<br>')}</li>`).join('\n')}\n</${tag}>`);
    } else if (RE.table.test(line) && RE.tableSep.test(lines[i + 1] || '')) {
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && RE.table.test(lines[i])) rows.push(cells(lines[i++]));
      const th = head.map(c => `<th>${inline(c, where)}</th>`).join('');
      const tb = rows.map(r => `    <tr>${r.map(c => `<td>${inline(c, where)}</td>`).join('')}</tr>`).join('\n');
      out.push(`<div class="news-table">\n<table>\n  <thead><tr>${th}</tr></thead>\n  <tbody>\n${tb}\n  </tbody>\n</table>\n</div>`);
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !(para.length && isBlockStart(lines[i], lines[i + 1]))) para.push(lines[i++].trim());
      out.push(`<p>${para.map(x => inline(x, where)).join('<br>\n')}</p>`);
    }
  }
  return out.join('\n');
}

// 一覧・検索結果・SNSに出す短い説明（原稿に summary がないとき、本文の最初の段落から作る）。
// 見出し・箇条書き・表・画像・HTMLは飛ばし、段落の文だけを最大110字でつなぐ
function summarize(body) {
  const skip = /^(<|#|>|[-*]\s|・|\d+[.)]\s|\||!\[|-{3,}|\*{3,}|→|->)/;
  const plain = t => t
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  let text = '';
  for (const block of body.replace(/\r\n?/g, '\n').split(/\n\s*\n/)) {
    const t = block.trim();
    if (!t || skip.test(t)) continue;
    text += plain(t);
    if (text.length >= 60) break;
  }
  return text.length > 110 ? text.slice(0, 108) + '…' : text;
}

// ---------------------------------------------------------------- ページ共通の部品（about から写す）

function shared() {
  const about = read('about/index.html');
  const top = read('index.html');
  const pick = (src, re, label) => {
    const m = src.match(re);
    if (!m) throw new Error(`about/index.html から ${label} を読み取れません`);
    return m[0];
  };
  let header = pick(about, /<header class="site-header">[\s\S]*?<\/header>/, 'ヘッダー')
    .replace(/\s*aria-current="page"/g, '')
    .replace(/<a href="\/news\/"/, '<a href="/news/" aria-current="page"');
  const footer = pick(about, /<footer class="site-footer">[\s\S]*?<\/footer>/, 'フッター');
  const sticky = pick(about, /<aside class="supporter-sticky"[\s\S]*?<\/aside>/, '固定CTA');
  const css = pick(about, /<link rel="stylesheet" href="\/css\/style\.css[^"]*">/, 'CSSの読み込み');
  const fonts = pick(about, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">[\s\S]*?<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, 'フォントの読み込み');
  const scripts = pick(about, /<script src="\/js\/analytics\.js[^"]*"><\/script>\s*<script src="\/js\/main\.js[^"]*"><\/script>/, 'JSの読み込み');
  // ページ末尾の「ほかのページ」カードはトップの EXPLORE から写す（文面をそろえるため）
  const card = href => {
    const m = top.match(new RegExp(`<a class="explore-card" href="${href}"[\\s\\S]*?<\\/a>`));
    if (!m) throw new Error(`index.html の EXPLORE に ${href} のカードがありません`);
    return m[0].replace(/<wbr>/g, '');
  };
  const cards = ['/about/', '/members/', '/partner/'].map(card);
  return { header, footer, sticky, css, fonts, scripts, cards };
}

// 各行の先頭に n 個の空白を足す（空行はそのまま）
function indent(text, n) {
  const pad = ' '.repeat(n);
  return text.split('\n').map(l => (l.trim() ? pad + l : l)).join('\n');
}

// 他のページから写した部品の字下げを、先頭行が n になるようにそろえる（中の相対的な字下げは保つ）。
// 写した部品は先頭行だけ字下げがなく、2行目以降は元のページの字下げのまま
function reindent(block, n) {
  const lines = block.split('\n');
  const rest = lines.slice(1).filter(l => l.trim()).map(l => l.match(/^ */)[0].length);
  const base = rest.length ? Math.min(...rest) : 0;
  return lines.map((l, idx) => {
    if (idx === 0) return ' '.repeat(n) + l.trim();
    if (!l.trim()) return l;
    return ' '.repeat(n) + l.slice(Math.min(base, l.match(/^ */)[0].length));
  }).join('\n');
}

function head({ title, ogTitle = title, description, url, ogType, image, imageInfo, extra = '', jsonld, s }) {
  const ogImage = image ? SITE + image : `${SITE}/assets/ogp.jpg`;
  const size = image ? imageInfo : { width: 1200, height: 630 };
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${SITE}${url}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" href="/assets/favicon-96.png" type="image/png" sizes="96x96">
  <link rel="icon" href="/assets/favicon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <link rel="alternate" type="application/rss+xml" title="NEWS｜合同会社LosToros" href="/news/feed.xml">

  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="合同会社LosToros">
  <meta property="og:title" content="${esc(ogTitle)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}${url}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta property="og:image:width" content="${size.width}">
  <meta property="og:image:height" content="${size.height}">
  <meta property="og:locale" content="ja_JP">${extra}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(ogTitle)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">

  <script type="application/ld+json">
${indent(JSON.stringify(jsonld, null, 2).replace(/<\//g, '<\\/'), 2)}
  </script>

  ${s.fonts}
  ${s.css}
</head>`;
}

function pageEnd(s) {
  return `    <!-- ======= ページ末尾：お問い合わせへの案内とほかのページ（下層ページ共通） ======= -->
    <section class="section section--ink page-end" aria-labelledby="page-end-title">
      <div class="page-end-contact" data-reveal>
        <p class="pt-h mono">CONTACT</p>
        <h2 class="page-end-title" id="page-end-title">REACH OUT</h2>
        <p class="page-end-note">パートナーシップ / イベント・出演依頼 / 取材 — お気軽にご連絡ください。</p>
        <a class="btn-red" href="/contact/#contact-form">お問い合わせはこちら <span aria-hidden="true">→</span></a>
      </div>

      <p class="pt-h mono page-end-more" data-reveal>MORE ABOUT LOSTOROS</p>
      <nav class="explore explore--compact" aria-label="ほかのページ">
${s.cards.map(c => reindent(c, 8)).join('\n')}
      </nav>
    </section>`;
}

function tail(s) {
  return `
  <!-- ======= フッター（全ページ共通。about/index.html から写している） ======= -->
  ${s.footer}

  ${s.sticky}

  ${s.scripts}
</body>
</html>
`;
}

// ---------------------------------------------------------------- 部品

const dot = d => d.replace(/-/g, '.');
const iso = d => `${d}T00:00:00+09:00`;

function catTag(c) {
  return `<span class="news-cat news-cat--${c.key}">${c.jp}</span>`;
}

function item(p, cls = 'news-item') {
  return `<li class="${cls}" data-category="${p.category.key}">
  <a href="${p.url}">
    <time class="news-date" datetime="${p.date}">${dot(p.date)}</time>
    ${catTag(p.category)}
    <span class="news-item-title">${esc(p.title)}</span>
    <span class="news-item-go" aria-hidden="true">→</span>
  </a>
</li>`;
}

const ORG = {
  '@type': 'Organization',
  '@id': `${SITE}/#organization`,
  name: '合同会社LosToros',
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo-lockup.png`, width: 900, height: 148 },
};

// ---------------------------------------------------------------- 記事ページ

function articlePage(p, prev, next, s) {
  const url = p.url;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        '@id': `${SITE}${url}#article`,
        headline: p.title.length > 110 ? p.title.slice(0, 109) + '…' : p.title,
        description: p.summary,
        datePublished: iso(p.date),
        dateModified: iso(p.updated || p.date),
        image: [p.image ? SITE + p.image : `${SITE}/assets/ogp.jpg`],
        articleSection: p.category.jp,
        inLanguage: 'ja',
        mainEntityOfPage: `${SITE}${url}`,
        isPartOf: { '@id': `${SITE}/#website` },
        author: ORG,
        publisher: ORG,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '合同会社LosToros', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'NEWS', item: `${SITE}/news/` },
          { '@type': 'ListItem', position: 3, name: p.title, item: `${SITE}${url}` },
        ],
      },
    ],
  };
  const extra = `\n  <meta property="article:published_time" content="${iso(p.date)}">` +
    (p.updated ? `\n  <meta property="article:modified_time" content="${iso(p.updated)}">` : '');

  const figure = p.image
    ? `\n        <figure class="news-figure news-figure--main"><img src="${esc(p.image)}" alt="${esc(p.imageAlt)}" width="${p.imageInfo.width}" height="${p.imageInfo.height}"></figure>`
    : '';
  const press = p.category.key === 'press' ? `
        <aside class="news-press" aria-label="本件に関するお問い合わせ">
          <p class="news-press-en mono">PRESS CONTACT</p>
          <p class="news-press-title">本件に関するお問い合わせ</p>
          <p>合同会社LosToros（ロストロス）<br>
          メール：<a href="mailto:chida@lostoros.net">chida@lostoros.net</a><br>
          <a href="${CONTACT_PRESS}" data-inquiry="取材・メディア">お問い合わせフォーム（取材・メディア）</a></p>
        </aside>` : '';
  const pager = `
        <nav class="news-pager" aria-label="ほかの記事">
          ${prev ? `<a class="news-pager-link news-pager-link--prev" href="${prev.url}" rel="prev"><span class="mono">← 前の記事</span><span class="news-pager-title">${esc(prev.title)}</span></a>` : '<span class="news-pager-link" aria-hidden="true"></span>'}
          <a class="news-pager-list mono" href="/news/">NEWS一覧へ</a>
          ${next ? `<a class="news-pager-link news-pager-link--next" href="${next.url}" rel="next"><span class="mono">次の記事 →</span><span class="news-pager-title">${esc(next.title)}</span></a>` : '<span class="news-pager-link" aria-hidden="true"></span>'}
        </nav>`;

  return `${head({
    title: `${p.title}｜NEWS｜合同会社LosToros`,
    ogTitle: p.title,
    description: p.summary,
    url, ogType: 'article', image: p.image, imageInfo: p.imageInfo, extra, jsonld, s,
  })}
<body>
  ${GENERATED}
  <!-- 原稿は content/news/${p.slug}.md。このファイルを直接書き換えず、原稿を直して node tools/build.cjs を実行する -->

  ${s.header}

  <main id="top">

    <article class="section section--paper news-article">
      <div class="section-head mono">
        <span><a href="/news/">NEWS</a></span><span class="rule"></span><span>${p.category.jp}</span>
      </div>

      <div class="news-article-wrap">
        <div class="news-meta">
          <time class="news-date" datetime="${p.date}">${dot(p.date)}</time>
          ${catTag(p.category)}${p.updated ? `\n          <span class="news-updated mono">UPDATED ${dot(p.updated)}</span>` : ''}
        </div>
        <h1 class="news-title">${esc(p.title)}</h1>${figure}

        <div class="news-body">
${indent(p.html, 10)}
        </div>${press}${pager}
      </div>
    </article>

${pageEnd(s)}

  </main>
${tail(s)}`;
}

// ---------------------------------------------------------------- 一覧ページ

function listPage(posts, s) {
  const used = CATEGORIES.filter(c => posts.some(p => p.category.key === c.key));
  const years = [...new Set(posts.map(p => p.date.slice(0, 4)))];
  const filter = used.length > 1 ? `
      <nav class="news-filter mono" aria-label="カテゴリで絞り込む">
        <a href="/news/" data-category="all" class="is-active" aria-current="true">すべて</a>
${used.map(c => `        <a href="/news/?category=${c.key}" data-category="${c.key}">${c.jp}</a>`).join('\n')}
      </nav>
` : '';
  const groups = years.map(y => `      <div class="news-year">
        <h2 class="news-year-h">${y}</h2>
        <ul class="news-list">
${posts.filter(p => p.date.startsWith(y)).map(p => indent(item(p), 10)).join('\n')}
        </ul>
      </div>`).join('\n');
  const description = 'LosToros Track Teamの大会出場・活動報告、パートナー企業との取り組み、プレスリリース、メディア掲載情報など、合同会社LosToros（ロストロス）からのお知らせです。';
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE}/news/#webpage`,
        url: `${SITE}/news/`,
        name: 'NEWS｜合同会社LosToros（ロストロス）',
        description,
        inLanguage: 'ja',
        isPartOf: { '@id': `${SITE}/#website` },
        about: { '@id': `${SITE}/#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '合同会社LosToros', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'NEWS', item: `${SITE}/news/` },
        ],
      },
    ],
  };
  return `${head({ title: 'NEWS｜合同会社LosToros（ロストロス）', description, url: '/news/', ogType: 'website', jsonld, s })}
<body>
  ${GENERATED}
  <!-- 記事の原稿は content/news/*.md。このファイルを直接書き換えず、node tools/build.cjs を実行する -->

  ${s.header}

  <main id="top">

    <section class="section section--paper news-index" id="news">
      <div class="section-head mono" data-reveal>
        <span>(001) NEWS</span><span class="rule"></span><span>お知らせ</span>
      </div>

      <div class="news-intro" data-reveal>
        <h1 class="section-title">NEWS</h1>
        <p class="news-intro-copy">大会出場・活動報告、パートナー企業との取り組み、プレスリリース、メディア掲載情報をお知らせします。</p>
      </div>
${filter}
${groups || '      <p class="news-empty">現在、お知らせはありません。</p>'}

      <p class="news-media-note">取材・メディア関係の方は、<a href="${CONTACT_PRESS}" data-inquiry="取材・メディア">お問い合わせフォーム</a>よりご連絡ください。<a href="/news/feed.xml" class="news-rss mono">RSS</a></p>
    </section>

${pageEnd(s)}

  </main>
${tail(s)}`;
}

// ---------------------------------------------------------------- トップの NEWS 欄

function topBlock(posts) {
  if (!posts.length) return '<!-- 公開中の記事がないため、NEWS欄は表示しない -->';
  return `<!-- 自動生成（tools/build.cjs）：最新${TOP_COUNT}件。原稿は content/news/*.md -->
<section class="section section--ink news-home" id="news">
  <div class="section-head mono" data-reveal>
    <span>(002) NEWS</span><span class="rule"></span><span>お知らせ</span>
  </div>
  <div class="news-home-grid" data-reveal>
    <div class="news-home-head">
      <h2 class="news-home-title">NEWS</h2>
      <a class="news-home-all mono" href="/news/">VIEW ALL <span aria-hidden="true">→</span></a>
    </div>
    <ul class="news-list news-list--home">
${posts.slice(0, TOP_COUNT).map(p => indent(item(p), 6)).join('\n')}
    </ul>
  </div>
</section>`;
}

// ---------------------------------------------------------------- RSS と sitemap

function rfc822(d) {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getUTCDay()];
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1];
  return `${wd}, ${String(day).padStart(2, '0')} ${mon} ${y} 00:00:00 +0900`;
}

function feed(posts) {
  const latest = posts[0] ? posts[0].date : '2026-11-27';
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- 自動生成（tools/build.cjs）。原稿は content/news/*.md -->
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>NEWS｜合同会社LosToros（ロストロス）</title>
    <link>${SITE}/news/</link>
    <atom:link href="${SITE}/news/feed.xml" rel="self" type="application/rss+xml"/>
    <description>LosToros Track Teamの大会出場・活動報告、パートナー企業との取り組み、プレスリリース、メディア掲載情報</description>
    <language>ja</language>
    <lastBuildDate>${rfc822(latest)}</lastBuildDate>
${posts.slice(0, 30).map(p => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}${p.url}</link>
      <guid isPermaLink="true">${SITE}${p.url}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <category>${esc(p.category.jp)}</category>
      <description>${esc(p.summary)}</description>
    </item>`).join('\n')}
  </channel>
</rss>
`;
}

function sitemapBlock(posts) {
  if (!posts.length) return '';
  const latest = posts.map(p => p.updated || p.date).sort().pop();
  return [
    `<url>\n  <loc>${SITE}/news/</loc>\n  <lastmod>${latest}</lastmod>\n  <changefreq>weekly</changefreq>\n  <priority>0.7</priority>\n</url>`,
    ...posts.map(p => `<url>\n  <loc>${SITE}${p.url}</loc>\n  <lastmod>${p.updated || p.date}</lastmod>\n  <changefreq>monthly</changefreq>\n  <priority>0.5</priority>\n</url>`),
  ].join('\n');
}

// ---------------------------------------------------------------- まとめて作る

function build(finish = html => html) {
  warnings = [];
  const { posts, drafts } = loadPosts();
  const s = shared();
  const changed = [];
  const removed = [];
  const put = (rel, content) => { if (write(rel, content)) changed.push(rel); };

  posts.forEach((p, i) => {
    put(`${OUT_DIR}/${p.slug}/index.html`, finish(articlePage(p, posts[i + 1], posts[i - 1], s)));
  });
  put(`${OUT_DIR}/index.html`, finish(listPage(posts, s)));
  put(`${OUT_DIR}/feed.xml`, feed(posts));
  put('index.html', finish(replaceBlock(read('index.html'), 'NEWS', () => topBlock(posts), 'index.html')));
  put('sitemap.xml', replaceBlock(read('sitemap.xml'), 'NEWS', () => sitemapBlock(posts), 'sitemap.xml'));

  // 原稿を消した・名前を変えた・下書きに戻した記事のページを片付ける（自動生成したものだけ）
  const keep = new Set(posts.map(p => p.slug));
  const outDir = path.join(ROOT, OUT_DIR);
  for (const d of fs.readdirSync(outDir, { withFileTypes: true })) {
    if (!d.isDirectory() || keep.has(d.name)) continue;
    const f = path.join(outDir, d.name, 'index.html');
    if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes(GENERATED)) {
      fs.unlinkSync(f);
      if (!fs.readdirSync(path.dirname(f)).length) fs.rmdirSync(path.dirname(f));
      removed.push(`${OUT_DIR}/${d.name}/index.html`);
    }
  }
  return { count: posts.length, drafts, changed, removed, warnings };
}

module.exports = { build, markdown, CATEGORIES };
