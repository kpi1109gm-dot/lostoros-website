// パートナー企業ロゴ（OUR PARTNERS）を content/partners.json から作り直す。
//
// ロゴは3ページ（トップ・/partner/・/supporter/）に同じものが並ぶ。
// 以前は3ファイルに手でHTMLを足していたが、区分（プラン）ごとに分けて並べるため、
// 2026-11-27 から content/partners.json の1か所に書けば3ページとも揃う形にした。
//
// 区分（tier）は営業資料 v4.2 のプランに合わせて、上から次の順に並べる。
//   founding   FOUNDING PARTNER    500万円〜/年・最大3社。最上位・一番大きく、紹介文つき
//   official   OFFICIAL PARTNER    300万円/年。上位・大きく、紹介文つき
//   activation ACTIVATION PARTNER  100万円/年。大ロゴ
//   team       TEAM PARTNER        30万円/年。中ロゴ
//   partner    PARTNERS            2026-11-27 時点で掲載中の6社（区分が未確定のため仮の段）
//   supporter  BUSINESS SUPPORTER  5万円/年。小ロゴ、またはロゴなしで社名のみ
//
// ・社数が0の区分は表示しない（空き枠は並べない方針）
// ・partner だけしかないときは、従来どおりの見た目（区分の見出しなし・6社が1列）で出す
// ・紹介文（description）は /partner/ だけに出す（トップと /supporter/ はロゴのみ）
const { esc, imageSize, replaceBlock, read, write } = require('./lib.cjs');

const TIERS = [
  { key: 'founding', en: 'FOUNDING PARTNER', jp: 'ファウンディングパートナー' },
  { key: 'official', en: 'OFFICIAL PARTNER', jp: 'オフィシャルパートナー' },
  { key: 'activation', en: 'ACTIVATION PARTNER', jp: 'アクティベーションパートナー' },
  { key: 'team', en: 'TEAM PARTNER', jp: 'チームパートナー' },
  { key: 'partner', en: 'PARTNERS', jp: 'パートナー' },
  { key: 'supporter', en: 'BUSINESS SUPPORTER', jp: 'ビジネスサポーター' },
];
const WITH_DESCRIPTION = ['founding', 'official'];

// 書き換えるページ（それぞれに <!-- PARTNERS:START --> 〜 <!-- PARTNERS:END --> の目印がある）
const PAGES = ['index.html', 'partner/index.html', 'supporter/index.html'];

function load() {
  const data = JSON.parse(read('content/partners.json'));
  const list = data.partners;
  if (!Array.isArray(list)) throw new Error('content/partners.json に "partners": [ ... ] がありません');
  const keys = TIERS.map(t => t.key);
  const warnings = [];
  list.forEach((p, i) => {
    const where = `content/partners.json の ${i + 1} 社目（${p.name || '名前なし'}）`;
    if (!p.name) throw new Error(`${where}: "name"（社名）がありません`);
    if (!keys.includes(p.tier)) throw new Error(`${where}: "tier" は ${keys.join(' / ')} のどれかにしてください（今は "${p.tier}"）`);
    if (!p.logo && p.tier !== 'supporter') throw new Error(`${where}: "logo"（ロゴ画像）がありません。ロゴなし・社名だけで載せられるのは supporter だけです`);
    if (p.logo) p.size = imageSize(p.logo);
    if (p.url && !/^https?:\/\//.test(p.url)) throw new Error(`${where}: "url" は https:// から始めてください`);
    if (p.description && !WITH_DESCRIPTION.includes(p.tier)) warnings.push(`${where}: 紹介文（description）は founding / official の区分でだけ表示されます`);
  });
  const used = new Set(list.map(p => p.tier));
  if (used.has('partner') && used.size > 1) {
    warnings.push('区分 partner（仮の段）が他の区分と一緒に表示されています。現在の6社の区分を確定して、tier を書き換えてください');
  }
  return { list, warnings };
}

function img(p) {
  return `<img src="${esc(p.logo)}" alt="${esc(p.name)}" width="${p.size.width}" height="${p.size.height}" loading="lazy">`;
}

// 協賛関係のリンクには rel="sponsored" を必ず付ける（付けないとGoogleのガイドライン違反とみなされる恐れ）
function link(p, inner, cls) {
  if (!p.url) return cls ? `<span class="${cls}">${inner}</span>` : inner;
  return `<a${cls ? ` class="${cls}"` : ''} href="${esc(p.url)}" target="_blank" rel="sponsored noopener">${inner}</a>`;
}

const NOTE = '<!-- 自動生成（tools/build.cjs）。ロゴの追加・変更は content/partners.json で行う。このHTMLを直接書き換えない -->';
const SPONSORED_NOTE = '<!-- パートナー企業へのリンクには rel="sponsored" を付ける（協賛関係のリンクとしてGoogleに正しく伝えるため） -->';

// 掲載中の6社だけのとき：2026-11-06 までと同じHTML（見た目を変えない）
function renderSingle(items, reveal) {
  const lis = items.map(p => p.url
    ? `    <li>\n      <a href="${esc(p.url)}" target="_blank" rel="sponsored noopener">\n        ${img(p)}\n      </a>\n    </li>`
    : `    <li>\n      ${img(p)}\n    </li>`).join('\n');
  return [
    NOTE,
    `<div class="pt-partners"${reveal ? ' data-reveal' : ''}>`,
    '  <p class="pt-h mono">OUR PARTNERS</p>',
    `  ${SPONSORED_NOTE}`,
    '  <ul class="pt-logos">',
    lis,
    '  </ul>',
    '</div>',
  ].join('\n');
}

// 区分ごとに見出しを付けて並べる
function renderTiered(groups, { reveal, full }) {
  const out = [
    NOTE,
    `<div class="pt-partners pt-partners--tiered"${reveal ? ' data-reveal' : ''}>`,
    '  <p class="pt-h mono">OUR PARTNERS</p>',
    `  ${SPONSORED_NOTE}`,
  ];
  for (const { tier, items } of groups) {
    out.push(`  <div class="pt-tier pt-tier--${tier.key}">`);
    out.push(`    <h3 class="pt-tier-h"><span class="pt-tier-en">${tier.en}</span><span class="pt-tier-jp">${tier.jp}</span></h3>`);
    const withLogo = items.filter(p => p.logo);
    const nameOnly = items.filter(p => !p.logo);
    if (withLogo.length) {
      out.push(`    <ul class="pt-grid pt-grid--${tier.key}">`);
      for (const p of withLogo) {
        if (full && p.description && WITH_DESCRIPTION.includes(tier.key)) {
          out.push('      <li class="pt-card">');
          out.push(`        ${link(p, img(p), 'pt-card-logo')}`);
          out.push(`        <p class="pt-card-name">${esc(p.name)}</p>`);
          out.push(`        <p class="pt-card-desc">${esc(p.description)}</p>`);
          out.push('      </li>');
        } else {
          out.push(`      <li>${link(p, img(p), 'pt-logo')}</li>`);
        }
      }
      out.push('    </ul>');
    }
    if (nameOnly.length) {
      out.push(`    <p class="pt-names">${nameOnly.map(p => link(p, esc(p.name))).join('')}</p>`);
    }
    out.push('  </div>');
  }
  out.push('</div>');
  return out.join('\n');
}

function render(list, options) {
  const reveal = options.includes('reveal');
  const full = options.includes('full');
  const groups = TIERS.map(tier => ({ tier, items: list.filter(p => p.tier === tier.key) }))
    .filter(g => g.items.length);
  if (!groups.length) return `${NOTE}\n<!-- 掲載中のパートナーなし -->`;
  if (groups.length === 1 && groups[0].tier.key === 'partner') return renderSingle(groups[0].items, reveal);
  return renderTiered(groups, { reveal, full });
}

// finish: 書き込む前に通す処理（改行の目印 <wbr> を入れる。tools/build.cjs から渡される）
function build(finish = html => html) {
  const { list, warnings } = load();
  const changed = [];
  for (const page of PAGES) {
    const html = read(page);
    const out = finish(replaceBlock(html, 'PARTNERS', options => render(list, options), page));
    if (write(page, out)) changed.push(page);
  }
  return { changed, warnings, count: list.length };
}

module.exports = { build, TIERS };
