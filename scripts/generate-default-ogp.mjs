// サイト共通の OGP 画像（public/images/ogp.png）を作り直す。リポジトリの根から `npm run og:default` で動かす。
// 見た目は src/og/layout.ts の buildDefaultOgTree。変えたら作り直して、PNG も一緒にコミットする。
import { writeFile } from 'node:fs/promises';
import { renderDefaultOg } from '../src/og/render.ts';

const OUTPUT = 'public/images/ogp.png';

const png = await renderDefaultOg();
await writeFile(OUTPUT, png);
console.log(`${OUTPUT} を書き出しました（${(png.byteLength / 1024).toFixed(1)} KB）`);
