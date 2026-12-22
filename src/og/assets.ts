// OGP 画像の素材（フォント・tokens.json・ロゴ・歯車）と resvg の WASM を、1回だけ読み込んで使い回す。
// ビルド後はこのファイルの置き場所が変わるため、素材はリポジトリの根（process.cwd()）からのパスで読む。
// astro dev で読み直されても二重に初期化しないよう、読み込み結果は globalThis に置く。

import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { initWasm } from '@resvg/resvg-wasm';
import type { SatoriOptions } from 'satori';
import { createMeasure, readGlyphMetrics } from './metrics.ts';
import { gearSvg, readOgTokens, TITLE_LETTER_SPACING, type OgAssets, type OgLogo } from './layout.ts';

const FONT_DIR = 'src/og/fonts';
const TOKENS_FILE = 'docs/designsystem/tokens.json';
const LOGO_FILE = 'docs/designsystem/assets/Logos/tomirobo-yoko-white.svg';
const LOGO_BLACK_FILE = 'docs/designsystem/assets/Logos/tomirobo-yoko-black.svg';

/**
 * Satori に登録するフォント。題は font-family "Chakra Petch", "M PLUS 1"・太さ 800 で組む。
 * Chakra Petch の実体は Bold（700）だが、800 で登録して英数字にこのフォントが当たるようにする（和文は M PLUS 1 ExtraBold）。
 */
const FONTS = [
  { name: 'Chakra Petch', file: 'ChakraPetch-Bold.ttf', weight: 800 },
  { name: 'M PLUS 1', file: 'MPLUS1-ExtraBold.ttf', weight: 800 },
  { name: 'IBM Plex Mono', file: 'IBMPlexMono-Medium.ttf', weight: 500 },
  { name: 'M PLUS 1', file: 'MPLUS1-Medium.ttf', weight: 500 },
] as const;

type SatoriFont = SatoriOptions['fonts'][number];
export type LoadedOgAssets = OgAssets & { fonts: SatoriFont[] };

interface OgCache {
  wasm?: Promise<void>;
  assets?: Promise<LoadedOgAssets>;
}
const CACHE_KEY = Symbol.for('tomirobo.og.cache');
const store = globalThis as typeof globalThis & { [CACHE_KEY]?: OgCache };
const cache: OgCache = (store[CACHE_KEY] ??= {});

const fromRoot = (file: string) => path.resolve(process.cwd(), file);
const toDataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;

/** 失敗したら次の呼び出しでやり直せるよう、キャッシュを空に戻す */
function once<K extends keyof OgCache>(key: K, load: () => NonNullable<OgCache[K]>): NonNullable<OgCache[K]> {
  const existing = cache[key];
  if (existing) return existing as NonNullable<OgCache[K]>;
  const promise = load();
  cache[key] = promise;
  promise.catch(() => {
    if (cache[key] === promise) delete cache[key];
  });
  return promise;
}

/** resvg の WASM を初期化する（何度呼んでも1回だけ） */
export function ensureResvg(): Promise<void> {
  return once('wasm', async () => {
    const wasmPath = createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm');
    try {
      await initWasm(await readFile(wasmPath));
    } catch (error) {
      // 別の読み込み経路ですでに初期化済みなら、そのまま使える
      if (!String(error).includes('Already initialized')) throw error;
    }
  });
}

/** 公式ロゴの SVG。原本は変えず、メモリ上で C2PA のメタデータだけ取り除く（形・色・比率はそのまま） */
async function loadLogo(file: string): Promise<OgLogo> {
  const svg = (await readFile(fromRoot(file), 'utf8'))
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
    .replace(/\s+xmlns:c2pa="[^"]*"/g, '');
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1].trim().split(/[\s,]+/).map(Number);
  if (!viewBox || viewBox.length !== 4 || !(viewBox[2] > 0 && viewBox[3] > 0)) {
    throw new Error(`${file} の viewBox を読めません`);
  }
  return { src: toDataUri(svg), aspectRatio: viewBox[2] / viewBox[3] };
}

/** 組版と描画に要る素材をまとめて読む（何度呼んでも1回だけ） */
export function loadOgAssets(): Promise<LoadedOgAssets> {
  return once('assets', async () => {
    const [buffers, tokensJson, logo, logoBlack] = await Promise.all([
      Promise.all(FONTS.map((f) => readFile(fromRoot(path.join(FONT_DIR, f.file))))),
      readFile(fromRoot(TOKENS_FILE), 'utf8'),
      loadLogo(LOGO_FILE),
      loadLogo(LOGO_BLACK_FILE),
    ]);
    const tokens = readOgTokens(JSON.parse(tokensJson));
    const [chakra, mplusTitle] = buffers;
    return {
      tokens,
      logo,
      logoBlack,
      gear: { src: toDataUri(gearSvg(tokens.colors.ink, tokens.colors.paper)) },
      measureTitle: createMeasure([readGlyphMetrics(chakra), readGlyphMetrics(mplusTitle)], TITLE_LETTER_SPACING),
      fonts: FONTS.map((f, i) => ({ name: f.name, data: buffers[i], weight: f.weight, style: 'normal' as const })),
    };
  });
}
