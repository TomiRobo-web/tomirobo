// OGP 画像（1200×630 の PNG）を作る。Satori で SVG にし、resvg で PNG にする。

import { Resvg } from '@resvg/resvg-wasm';
import satori from 'satori';
import { NEWS_OG_SIZE } from './config.ts';
import { ensureResvg, loadOgAssets, type LoadedOgAssets } from './assets.ts';
import { buildDefaultOgTree, buildNewsOgTree, OG_CANVAS, type NewsOgInput, type OgNode } from './layout.ts';

async function renderOg(build: (assets: LoadedOgAssets) => OgNode): Promise<Uint8Array> {
  const [assets] = await Promise.all([loadOgAssets(), ensureResvg()]);
  const svg = await satori(build(assets), {
    width: OG_CANVAS.width,
    height: OG_CANVAS.height,
    fonts: assets.fonts,
    // 2 倍で書き出すので、線と文字の位置も 0.5px（書き出し後の 1px）単位でそろえる
    pointScaleFactor: NEWS_OG_SIZE.width / OG_CANVAS.width,
  });
  // Resvg は型としては公開されていないため、インスタンスの型を取り出して使う
  let resvg: InstanceType<typeof Resvg> | undefined;
  let rendered: ReturnType<InstanceType<typeof Resvg>['render']> | undefined;
  try {
    resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: NEWS_OG_SIZE.width },
      font: { loadSystemFonts: false },
    });
    rendered = resvg.render();
    return new Uint8Array(rendered.asPng());
  } finally {
    // WASM 側のメモリを毎回返す（128 件続けて作るため）
    rendered?.free();
    resvg?.free();
  }
}

/** NEWS 記事ごとの画像 */
export function renderNewsOg(post: NewsOgInput): Promise<Uint8Array> {
  return renderOg((assets) => buildNewsOgTree(post, assets));
}

/** サイト共通の画像（public/images/ogp.png）。書き出しは scripts/generate-default-ogp.mjs */
export function renderDefaultOg(): Promise<Uint8Array> {
  return renderOg(buildDefaultOgTree);
}
