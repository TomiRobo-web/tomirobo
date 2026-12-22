// OGP 画像（NEWS 記事ごと・サイト共通。src/og/）のテスト。Node の型除去で .ts を直接読む（Astro は使わない）。
// リポジトリの根から `npm test` で動かす（フォントや tokens.json を process.cwd() から読むため）。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { defaultOgImagePath, NEWS_OG_SIZE, newsOgPath } from '../src/og/config.ts';
import { loadOgAssets } from '../src/og/assets.ts';
import {
  DEFAULT_OG_LOGO_WIDTH,
  fitTitle,
  GEAR_ANGLES,
  GEAR_RADII,
  GEAR_TOOTH,
  GEAR_VIEWBOX,
  gearSvg,
  newsOgMeta,
  normalizeTitle,
  OG_CANVAS,
  titleChunks,
  titleMaxWidth,
} from '../src/og/layout.ts';
import { renderDefaultOg, renderNewsOg } from '../src/og/render.ts';

const NEWS_DIR = 'src/content/news';

/** 公開している記事の題（draft: true を除く）。frontmatter の title と draft だけを読む */
async function publishedTitles() {
  const files = (await readdir(NEWS_DIR, { recursive: true })).filter((f) => f.endsWith('.md'));
  const titles = [];
  for (const file of files) {
    const text = await readFile(join(NEWS_DIR, file), 'utf8');
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    if (/^draft:\s*true\s*$/m.test(front)) continue;
    const raw = front.match(/^title:\s*(.+)$/m)?.[1].trim();
    assert.ok(raw, `${file} に title がない`);
    let title = raw;
    if (raw.startsWith('"')) title = JSON.parse(raw);
    else if (raw.startsWith("'")) title = raw.slice(1, -1).replaceAll("''", "'");
    titles.push({ file, title });
  }
  return titles;
}

/** 題を実際のフォント・大きさの候補・幅で組む */
async function fit(title) {
  const { tokens, measureTitle } = await loadOgAssets();
  return fitTitle(title, measureTitle, titleMaxWidth(tokens), tokens.titleSizes);
}

/** PNG の署名と IHDR を確かめ、大きさを返す */
function pngSize(png) {
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(String.fromCharCode(...png.subarray(12, 16)), 'IHDR');
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

const chars = (s) => [...s].length;
const NO_START_HEAD = /^[。、！？!?」』）),・]/u;

test('newsOgPath は / ごとに区切って符号化する', () => {
  assert.equal(newsOgPath('legacy/2024-08-20'), '/og/news/legacy/2024-08-20.png');
  assert.equal(newsOgPath('2026-新入生歓迎会'), `/og/news/2026-${encodeURIComponent('新入生歓迎会')}.png`);
  assert.equal(newsOgPath('legacy/新歓'), `/og/news/legacy/${encodeURIComponent('新歓')}.png`);
  assert.deepEqual(NEWS_OG_SIZE, { width: 1200, height: 630 });
});

test('defaultOgImagePath は public/images/ogp.png の中身のハッシュを ?v= に付ける', async () => {
  const path = defaultOgImagePath();
  assert.match(path, /^\/images\/ogp\.png\?v=[0-9a-f]{8}$/);
  const hash = createHash('sha256').update(await readFile('public/images/ogp.png')).digest('hex');
  assert.equal(path, `/images/ogp.png?v=${hash.slice(0, 8)}`);
});

test('題の大きさの候補は tokens.json の h1 → h1（スマホ） → h2', async () => {
  const { tokens } = await loadOgAssets();
  assert.deepEqual(tokens.titleSizes, [
    { fontSize: 32, lineHeight: 44 },
    { fontSize: 26, lineHeight: 36 },
    { fontSize: 22, lineHeight: 34 },
  ]);
});

test('前後と連続する空白を整える', () => {
  assert.equal(normalizeTitle('  NHK  学生\nロボコン\u3000出場 '), 'NHK 学生 ロボコン 出場');
});

test('英数字のまとまりと連続する感嘆符は分けない', () => {
  const chunks = titleChunks('NHK学生ロボコン2024出場!!!書類審査通過！！');
  assert.ok(chunks.includes('NHK'));
  assert.ok(chunks.includes('2024'));
  assert.ok(chunks.some((c) => c.endsWith('場!!!')));
  assert.ok(chunks.some((c) => c.endsWith('過！！')));
  assert.ok(!chunks.includes('!'));
});

test('行頭禁止・行末禁止の文字を行の端に置かない', () => {
  const chunks = titleChunks('大会「ロボコン」に出場、優勝（全国）!');
  for (const c of chunks.filter((c) => c !== ' ')) {
    assert.ok(!NO_START_HEAD.test(c), `行頭禁止で始まる: ${c}`);
    assert.ok(!/[「『（(]$/u.test(c), `行末禁止で終わる: ${c}`);
  }
  // 空白の後の「!」も前にくっつける（「受賞しました !」）
  assert.ok(titleChunks('受賞しました !').at(-1).endsWith(' !'));
});

test('短い題（5 字）は最大の大きさで1行', async () => {
  const r = await fit('ロボコン始');
  assert.equal(r.fontSize, 32);
  assert.deepEqual(r.lines, ['ロボコン始']);
  assert.equal(r.truncated, false);
});

test('最長 39 字の題も3行以内に収まり、省略しない', async () => {
  const title = 'レスキューロボットコンテスト2024に出場 ベストロボット賞を受賞しました !';
  const r = await fit(title);
  assert.ok(r.lines.length <= 3);
  assert.equal(r.truncated, false);
  assert.equal(r.lines.join('').replaceAll(' ', ''), normalizeTitle(title).replaceAll(' ', ''));
  for (const line of r.lines) assert.ok(!NO_START_HEAD.test(line), line);
});

test('60 字は最小の大きさの3行に収まる。それを超える超長文だけ、3行目の末尾を「…」で省く', async () => {
  const { tokens, measureTitle } = await loadOgAssets();
  const maxWidth = titleMaxWidth(tokens);

  // 和文は 22px で1行 22 字ほど入るため、60 字なら省略しない
  const sixty = 'あ'.repeat(30) + 'NHK学生ロボコン2026' + 'い'.repeat(17);
  assert.equal(chars(sixty), 60);
  const fits = await fit(sixty);
  assert.equal(fits.truncated, false);
  assert.equal(fits.fontSize, 22);
  assert.equal(fits.lines.length, 3);

  const long = sixty + 'う'.repeat(20);
  const r = await fit(long);
  assert.equal(r.truncated, true);
  assert.equal(r.fontSize, 22);
  assert.equal(r.lines.length, 3);
  assert.ok(r.lines[2].endsWith('…'));
  assert.ok(!r.lines[0].includes('…') && !r.lines[1].includes('…'));
  for (const line of r.lines) assert.ok(measureTitle(line, r.fontSize) <= maxWidth, line);
});

test('公開中のすべての記事で、題を省略しない', async () => {
  const titles = await publishedTitles();
  assert.ok(titles.length >= 128, `記事が ${titles.length} 件しかない`);
  const lengths = titles.map((t) => chars(normalizeTitle(t.title)));
  assert.ok(Math.min(...lengths) <= 5 && Math.max(...lengths) >= 39, '最短・最長の記事が想定と違う');
  const { tokens, measureTitle } = await loadOgAssets();
  for (const { file, title } of titles) {
    const r = await fit(title);
    assert.equal(r.truncated, false, `${file}: ${title}`);
    assert.ok(r.lines.length <= 3, `${file}: ${title}`);
    assert.ok(!r.lines.join('').includes('…') || title.includes('…'), `${file}: ${title}`);
    for (const line of r.lines) {
      assert.ok(measureTitle(line, r.fontSize) <= titleMaxWidth(tokens), `${file}: ${line}`);
      assert.ok(!NO_START_HEAD.test(line), `${file}: ${line}`);
    }
  }
});

test('推定日付の記事は、仮の日付を出さず「日付不明」と年度にする', () => {
  const estimated = newsOgMeta({ data: { date: new Date('2012-06-01T00:00:00+09:00'), date_estimated: true } });
  assert.deepEqual(estimated, { date: '日付不明', year: '2012年度' });
  const dated = newsOgMeta({ data: { date: new Date('2024-08-20T00:00:00+09:00'), team_year: 2024 } });
  assert.deepEqual(dated, { date: '2024.08.20', year: '2024年度' });
  // 1〜3月は前の年度
  assert.equal(newsOgMeta({ data: { date: new Date('2013-03-10T00:00:00+09:00') } }).year, '2012年度');
});

test('歯車の形は src/components/Gear.astro と同じ', async () => {
  const astro = await readFile('src/components/Gear.astro', 'utf8');
  const svg = astro.match(/<svg[\s\S]*<\/svg>/)?.[0];
  assert.ok(svg);
  const parse = (s) => ({
    viewBox: s.match(/viewBox="([^"]+)"/)?.[1],
    rects: [...s.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" transform="rotate\(([^)]+)\)"/g)].map((m) =>
      m.slice(1).map(Number),
    ),
    circles: [...s.matchAll(/<circle r="([^"]+)"/g)].map((m) => Number(m[1])),
  });
  const site = parse(svg);
  assert.equal(site.viewBox, GEAR_VIEWBOX);
  assert.deepEqual(
    site.rects,
    GEAR_ANGLES.map((a) => [GEAR_TOOTH.x, GEAR_TOOTH.y, GEAR_TOOTH.width, GEAR_TOOTH.height, a]),
  );
  assert.deepEqual(site.circles, [...GEAR_RADII]);
  // 画像にする SVG も同じ形。外の円は ink、穴は paper
  const og = gearSvg('#111111', '#ffffff');
  assert.deepEqual(parse(og), site);
  assert.match(og, /<circle r="37" fill="#111111"\/><circle r="15" fill="#ffffff"\/>/);
});

test('renderNewsOg は 1200×630 の PNG を返す', async () => {
  const png = await renderNewsOg({
    data: { title: 'レスキューロボットコンテスト2024に出場 ベストロボット賞を受賞しました !', date: new Date('2024-08-20'), team_year: 2024 },
  });
  assert.ok(png instanceof Uint8Array);
  assert.deepEqual(pngSize(png), NEWS_OG_SIZE);
});

test('サイト共通の画像のロゴは、中央の正方形に切り抜かれても余白を残して収まる', async () => {
  const { logoBlack } = await loadOgAssets();
  // ロゴのきまり: まわりに枠の太さ（高さ 504 のうち 36）の 2 倍以上の余白をとる
  const clearSpace = (DEFAULT_OG_LOGO_WIDTH / logoBlack.aspectRatio) * (36 / 504) * 2;
  assert.ok((OG_CANVAS.height - DEFAULT_OG_LOGO_WIDTH) / 2 >= clearSpace);
});

test('renderDefaultOg は 1200×630 の PNG を返す', async () => {
  const png = await renderDefaultOg();
  assert.ok(png instanceof Uint8Array);
  assert.deepEqual(pngSize(png), { width: 1200, height: 630 });
});

test('public/images/ogp.png は 1200×630 で、いまの組版から作ったものと同じ', async () => {
  const saved = await readFile('public/images/ogp.png');
  assert.deepEqual(pngSize(saved), { width: 1200, height: 630 });
  assert.ok(saved.equals(await renderDefaultOg()), '組版と画像がずれています。`npm run og:default` で作り直してください');
});
