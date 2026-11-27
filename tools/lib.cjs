// tools/build.cjs で使う小さな共通部品（外部ライブラリなし）
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://lostoros.net';

// HTMLに文字をそのまま入れるときの変換（< > & " ' を記号に置き換える）
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// サイト上のパス（/assets/...）を、リポジトリ内のファイルの場所に直す
function fileOf(sitePath) {
  return path.join(ROOT, decodeURI(sitePath.replace(/^\//, '').split(/[?#]/)[0]));
}

// 画像の縦横のピクセル数を読む（PNG / JPEG / GIF / WebP / SVG）。
// width・height をHTMLに書いておくと、読み込み中に表示がガタつかない
function imageSize(sitePath) {
  const file = fileOf(sitePath);
  if (!fs.existsSync(file)) throw new Error(`画像が見つかりません: ${sitePath}`);
  const b = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  if (ext === '.svg') {
    const head = b.toString('utf8', 0, 2000);
    const w = head.match(/<svg[^>]*\swidth="([\d.]+)/);
    const h = head.match(/<svg[^>]*\sheight="([\d.]+)/);
    if (w && h) return { width: Math.round(+w[1]), height: Math.round(+h[1]) };
    const vb = head.match(/viewBox="[\d.\-]+[ ,]+[\d.\-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
    if (vb) return { width: Math.round(+vb[1]), height: Math.round(+vb[2]) };
  } else if (b.readUInt32BE(0) === 0x89504e47) { // PNG
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  } else if (b[0] === 0xff && b[1] === 0xd8) { // JPEG
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
  } else if (b.toString('ascii', 0, 3) === 'GIF') {
    return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
  } else if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const n = b.readUInt32LE(21);
      return { width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`画像の大きさを読み取れません（PNG / JPG / SVG / WebP / GIF にしてください）: ${sitePath}`);
}

// HTMLの中の「<!-- 名前:START ... -->」〜「<!-- 名前:END -->」の間を作り直す。
// START の行に書いた語（例: compact reveal）は options として render に渡す。
// 生成部分の字下げは START の行に合わせる
function replaceBlock(html, name, render, file) {
  const re = new RegExp(`([ \\t]*)<!-- ${name}:START([^>]*?)-->[\\s\\S]*?<!-- ${name}:END -->`, 'g');
  let found = false;
  const out = html.replace(re, (m, indent, opts) => {
    found = true;
    const options = opts.replace(/（[\s\S]*?）|\([\s\S]*?\)/g, '').trim().split(/\s+/).filter(Boolean);
    const body = render(options)
      .split('\n').map(l => (l ? indent + l : l)).join('\n');
    return `${indent}<!-- ${name}:START${opts}-->\n${body}\n${indent}<!-- ${name}:END -->`;
  });
  if (!found) throw new Error(`${path.relative(ROOT, file)} に <!-- ${name}:START --> 〜 <!-- ${name}:END --> の目印がありません`);
  return out;
}

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

// 書き込み。中身が変わらないときは触らない（変更の差分を小さくするため）
function write(rel, content) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return false;
  fs.writeFileSync(file, content);
  return true;
}

module.exports = { ROOT, SITE, esc, fileOf, imageSize, replaceBlock, read, write };
