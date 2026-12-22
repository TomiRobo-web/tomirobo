// OGP 画像（NEWS 記事ごと・サイト共通）の組版（FrameCard の形）。Satori に渡す要素の木と、題の折り返しを作る。
// ファイルや WASM には触らない純粋な関数だけを置く（scripts/og.test.mjs から Node だけで試せるように）。
// Node の型除去で直接読めるよう、相対 import には拡張子 .ts を付ける。

import { displayDate, fiscalYear, type DatedItem } from '../dates.ts';

/** Satori の論理サイズ。出力時に 2 倍して 1200×630 の PNG にする */
export const OG_CANVAS = { width: 600, height: 315 } as const;

/** 題の字間（em）。tokens.json の見出し（display）と同じ */
export const TITLE_LETTER_SPACING = 0.02;

/** 題の最大行数 */
export const TITLE_MAX_LINES = 3;

export interface TitleSize {
  fontSize: number;
  lineHeight: number;
}

/** tokens.json から読み出した、OGP 画像に使う値 */
export interface OgTokens {
  colors: { paper: string; ink: string; inkMuted: string; ai: string };
  space: Record<string, number>;
  /** border-frame（ロゴの枠の太い線） */
  frame: number;
  /** 題の大きさの候補（大きい順）。h1 → h1（スマホ） → h2 */
  titleSizes: TitleSize[];
  /** 日付の行（date の文字の大きさ） */
  meta: TitleSize;
}

/** ロゴの画像（data URI）と、元の SVG の縦横比 */
export interface OgLogo {
  src: string;
  aspectRatio: number;
}

/** 組版に要る素材。src/og/assets.ts が用意する */
export interface OgAssets {
  tokens: OgTokens;
  /** 横長の白いロゴ（藍の帯の上に置く） */
  logo: OgLogo;
  /** 横長の黒いロゴ（白い紙の上に置く） */
  logoBlack: OgLogo;
  /** 8 枚歯の歯車（data URI） */
  gear: { src: string };
  /** 題の幅を測る（字間込み・px） */
  measureTitle: Measure;
}

export type Measure = (text: string, fontSize: number) => number;

// ─── tokens.json ─────────────────────────────────────────

interface TokenFile {
  color: { tokens: { name: string; value: string }[] };
  type: { groups: { styles: { name: string; fontSize: string; lineHeight: string; usage?: string }[] }[] };
  spacing: { tokens: { name: string; value: string }[] };
  border: { tokens: { name: string; value: string }[] };
}

const px = (value: string): number => {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) throw new Error(`tokens.json の値が px ではありません: ${value}`);
  return n;
};

export function readOgTokens(json: TokenFile): OgTokens {
  const color = (name: string) => {
    const value = json.color.tokens.find((t) => t.name === name)?.value;
    if (!value) throw new Error(`tokens.json に色 ${name} がありません`);
    return value;
  };
  const styles = json.type.groups.flatMap((g) => g.styles);
  const style = (name: string) => {
    const s = styles.find((t) => t.name === name);
    if (!s) throw new Error(`tokens.json に文字の型 ${name} がありません`);
    return s;
  };
  const size = (name: string): TitleSize => ({ fontSize: px(style(name).fontSize), lineHeight: px(style(name).lineHeight) });
  // h1 のスマホの大きさは usage の文（「スマホでは 26px/36px」）にだけ書かれている
  const h1Mobile = style('h1').usage?.match(/(\d+(?:\.\d+)?)px\/(\d+(?:\.\d+)?)px/);
  if (!h1Mobile) throw new Error('tokens.json の h1 にスマホの大きさ（例: 26px/36px）がありません');
  const frame = json.border.tokens.find((t) => t.name === 'border-frame')?.value;
  if (!frame) throw new Error('tokens.json に border-frame がありません');
  return {
    colors: { paper: color('paper'), ink: color('ink'), inkMuted: color('ink-muted'), ai: color('ai') },
    space: Object.fromEntries(json.spacing.tokens.map((t) => [t.name, px(t.value)])),
    frame: px(frame),
    titleSizes: [size('h1'), { fontSize: Number(h1Mobile[1]), lineHeight: Number(h1Mobile[2]) }, size('h2')],
    meta: size('date'),
  };
}

// ─── 歯車（src/components/Gear.astro と同じ形） ───────────

export const GEAR_VIEWBOX = '-52 -52 104 104';
export const GEAR_TOOTH = { x: -9, y: -50, width: 18, height: 24 } as const;
export const GEAR_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;
/** 外の円（ink）と、中の穴（paper） */
export const GEAR_RADII = [37, 15] as const;

/** 歯車の SVG。Satori は rotate() を崩すことがあるため、画像として resvg に描かせる */
export function gearSvg(ink: string, paper: string): string {
  const { x, y, width, height } = GEAR_TOOTH;
  const teeth = GEAR_ANGLES.map(
    (a) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" transform="rotate(${a})" fill="${ink}"/>`,
  ).join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${GEAR_VIEWBOX}">` +
    teeth +
    `<circle r="${GEAR_RADII[0]}" fill="${ink}"/><circle r="${GEAR_RADII[1]}" fill="${paper}"/></svg>`
  );
}

// ─── 題の折り返し ─────────────────────────────────────────

/** 行の頭に来てはいけない文字 */
const NO_START = new Set([
  ...'。、！？!?」』）),・',
  ...'，．：；.,:;】〕〉》…‥ー',
  ...'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ',
]);
/** 行の終わりに来てはいけない文字 */
const NO_END = new Set([...'「『（(【〔〈《']);

/** 英数字のまとまり（"NHK"、"2024"、"Vol.2" など）を作る文字 */
const WORD = /^[A-Za-z0-9Ａ-Ｚａ-ｚ０-９]$/u;
const WORD_JOINER = /^[.'’\-&+_]$/u;
const BANG = /^[!！?？]$/u;

const first = (s: string) => [...s][0] ?? '';
const last = (s: string) => [...s].at(-1) ?? '';

/** OGP に出すための整形。前後の空白を取り、連続する空白（改行・全角空白を含む）を半角1つにする */
export function normalizeTitle(title: string): string {
  return title.replace(/\s+/gu, ' ').trim();
}

function graphemes(text: string): string[] {
  return [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
}

/** 分けてはいけない最小の単位（書記素・英数字のまとまり・感嘆符の連続・空白） */
function atoms(text: string): string[] {
  const out: string[] = [];
  for (const g of graphemes(text)) {
    const prev = out.at(-1);
    if (prev !== undefined && prev !== ' ') {
      const p = last(prev);
      const joinsWord = (WORD.test(g) && (WORD.test(p) || (WORD_JOINER.test(p) && [...prev].length > 1))) || (WORD_JOINER.test(g) && WORD.test(p));
      const joinsBang = BANG.test(g) && [...prev].every((c) => BANG.test(c));
      if (joinsWord || joinsBang) {
        out[out.length - 1] = prev + g;
        continue;
      }
    }
    out.push(g);
  }
  return out;
}

/** 折り返してよい位置で区切ったまとまり。空白は単独の ' ' として残す（行の端では消す） */
export function titleChunks(text: string): string[] {
  const chunks: string[] = [];
  for (const atom of atoms(normalizeTitle(text))) {
    if (atom === ' ') {
      chunks.push(' ');
      continue;
    }
    const prev = chunks.at(-1);
    if (prev === undefined) {
      chunks.push(atom);
    } else if (NO_START.has(first(atom))) {
      // 行頭禁止の文字は前にくっつける。「受賞しました !」のように空白を挟むときも、空白ごと前に付ける
      if (prev === ' ' && chunks.length >= 2) {
        chunks.pop();
        chunks[chunks.length - 1] += ` ${atom}`;
      } else if (prev === ' ') {
        chunks.push(atom);
      } else {
        chunks[chunks.length - 1] += atom;
      }
    } else if (prev !== ' ' && NO_END.has(last(prev))) {
      chunks[chunks.length - 1] += atom;
    } else {
      chunks.push(atom);
    }
  }
  return chunks;
}

/** 貪欲に行を詰める。1行に入りきらないまとまりだけは、書記素で分ける（禁則より、はみ出さないことを優先） */
function wrapChunks(chunks: string[], measure: Measure, fontSize: number, maxWidth: number): string[][] {
  const pieces = chunks.flatMap((c) => (c !== ' ' && measure(c, fontSize) > maxWidth ? graphemes(c) : [c]));
  const lines: string[][] = [];
  let line: string[] = [];
  for (const piece of pieces) {
    if (piece === ' ') {
      if (line.length > 0) line.push(' ');
      continue;
    }
    if (line.length === 0 || measure((line.join('') + piece).trimEnd(), fontSize) <= maxWidth) {
      line.push(piece);
    } else {
      lines.push(line);
      line = [piece];
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

const lineText = (line: string[]) => line.join('').trim();

export interface TitleFit extends TitleSize {
  lines: string[];
  /** 最小の大きさでも収まらず、末尾を「…」で省いたとき true */
  truncated: boolean;
}

/**
 * 題の大きさと折り返しを決める。sizes を大きい順に試し、maxLines 行に収まる最大のものを選ぶ。
 * 最小でも収まらないときだけ、最後の行の末尾を「…」で省く。
 */
export function fitTitle(
  title: string,
  measure: Measure,
  maxWidth: number,
  sizes: TitleSize[],
  maxLines = TITLE_MAX_LINES,
): TitleFit {
  if (sizes.length === 0) throw new Error('題の大きさの候補がありません');
  const chunks = titleChunks(title);
  for (const size of sizes) {
    const lines = wrapChunks(chunks, measure, size.fontSize, maxWidth);
    if (lines.length <= maxLines) return { ...size, lines: lines.map(lineText), truncated: false };
  }
  const size = sizes[sizes.length - 1];
  const lines = wrapChunks(chunks, measure, size.fontSize, maxWidth);
  const kept = lines.slice(0, maxLines - 1).map(lineText);
  const rest = lines.slice(maxLines - 1).flat().join('').trim();
  let tail = '';
  for (const g of graphemes(rest)) {
    if (measure(`${tail}${g}…`, size.fontSize) > maxWidth) break;
    tail += g;
  }
  // 「…」の前に空白や行末禁止の文字を残さない
  while (tail && (last(tail) === ' ' || NO_END.has(last(tail)))) tail = [...tail].slice(0, -1).join('');
  return { ...size, lines: [...kept, `${tail}…`], truncated: true };
}

// ─── 画像の組版 ───────────────────────────────────────────

/** OGP 画像に載せる記事の項目 */
export interface NewsOgInput extends DatedItem {
  data: DatedItem['data'] & { title: string };
}

/** 日付の行。記事ページの表示（src/lib.ts の displayDate・fiscalYear）と同じ */
export function newsOgMeta(post: DatedItem): { date: string; year: string } {
  return { date: displayDate(post), year: `${fiscalYear(post)}年度` };
}

/** Satori に渡す要素（React 要素と同じ形の素のオブジェクト） */
export interface OgNode {
  type: string;
  props: { style?: Record<string, string | number>; children?: (OgNode | string)[] | OgNode | string; [key: string]: unknown };
}

const el = (type: string, style: Record<string, string | number>, children?: OgNode['props']['children'], extra = {}): OgNode => ({
  type,
  props: { style, ...(children === undefined ? {} : { children }), ...extra },
});

/** 余白の寸法（論理 px） */
const PADDING = { top: 32, right: 40, bottom: 24, left: 40 } as const;
/** 下の藍の帯の高さ */
const BAND_HEIGHT = 56;

/** 題を置ける幅。Satori と測り方がわずかに違っても右の余白に収まるよう、2% 控える */
export function titleMaxWidth(tokens: OgTokens): number {
  return (OG_CANVAS.width - tokens.frame * 2 - PADDING.left - PADDING.right) * 0.98;
}

const logoImage = (logo: OgLogo, width: number, height: number): OgNode =>
  el('img', { width, height }, undefined, { src: logo.src, width, height });

/** すべての OGP 画像に共通の台紙。白い紙・黒い太枠・右上の歯車・下の藍の帯（band を省くと無地） */
function ogCard(
  { tokens, gear }: OgAssets,
  paper: { style: Record<string, string | number>; children: OgNode[] },
  band?: OgNode,
): OgNode {
  const { colors, space } = tokens;
  const gearSize = space['space-6'] * 2;

  return el(
    'div',
    {
      width: OG_CANVAS.width,
      height: OG_CANVAS.height,
      // Satori の既定は content-box。枠の線を 600×315 の内側に収める
      boxSizing: 'border-box',
      border: `${tokens.frame}px solid ${colors.ink}`,
      background: colors.paper,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    },
    [
      el(
        'div',
        {
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          ...paper.style,
        },
        [
          el(
            'img',
            { position: 'absolute', top: -space['space-6'], right: -space['space-6'], width: gearSize, height: gearSize },
            undefined,
            { src: gear.src, width: gearSize, height: gearSize },
          ),
          ...paper.children,
        ],
      ),
      el(
        'div',
        { height: BAND_HEIGHT, background: colors.ai, display: 'flex', alignItems: 'center', justifyContent: 'center' },
        band ? [band] : [],
      ),
    ],
  );
}

export function buildNewsOgTree(post: NewsOgInput, assets: OgAssets): OgNode {
  const { tokens, logo, measureTitle } = assets;
  const { colors, space } = tokens;
  const title = fitTitle(post.data.title, measureTitle, titleMaxWidth(tokens), tokens.titleSizes);
  const meta = newsOgMeta(post);
  const logoHeight = space['space-4'];

  return ogCard(
    assets,
    {
      style: { padding: `${PADDING.top}px ${PADDING.right}px ${PADDING.bottom}px ${PADDING.left}px` },
      children: [
        el(
          'div',
          {
            display: 'flex',
            gap: space['space-3'],
            color: colors.inkMuted,
            fontSize: tokens.meta.fontSize,
            lineHeight: `${tokens.meta.lineHeight}px`,
            fontFamily: '"IBM Plex Mono", "M PLUS 1"',
            fontWeight: 500,
            marginBottom: space['space-2'],
            paddingRight: space['space-6'] + space['space-2'],
          },
          [el('span', {}, meta.date), el('span', {}, meta.year)],
        ),
        el(
          'div',
          {
            display: 'flex',
            flexDirection: 'column',
            color: colors.ink,
            fontFamily: '"Chakra Petch", "M PLUS 1"',
            fontWeight: 800,
            fontSize: title.fontSize,
            lineHeight: `${title.lineHeight}px`,
            letterSpacing: `${TITLE_LETTER_SPACING}em`,
          },
          // Satori は行の最初の文字のフォントで、その行のベースラインを決める。和文で始まる行だけ下にずれないよう、
          // 各行の頭に Chakra Petch の空白を置いて全行を同じベースライン（ブラウザーと同じ、先頭フォント基準）にそろえ、
          // 空白の幅だけ左へ戻す
          title.lines.map((line) =>
            el('div', { whiteSpace: 'pre', marginLeft: -measureTitle(' ', title.fontSize) }, ` ${line}`),
          ),
        ),
      ],
    },
    logoImage(logo, logoHeight * logo.aspectRatio, logoHeight),
  );
}

// ─── サイト共通の画像（public/images/ogp.png） ─────────────

/**
 * ロゴの幅（論理 px）。SNS が中央を正方形（315×315）に切り抜いても、
 * ロゴのきまり（まわりに枠の太さの 2 倍以上の余白）を守って全部入る幅にする
 */
export const DEFAULT_OG_LOGO_WIDTH = 288;

/** 台紙の中央に公式の横長ロゴだけを置く。藍の帯は無地 */
export function buildDefaultOgTree(assets: OgAssets): OgNode {
  const { logoBlack } = assets;
  return ogCard(assets, {
    style: { alignItems: 'center' },
    children: [logoImage(logoBlack, DEFAULT_OG_LOGO_WIDTH, DEFAULT_OG_LOGO_WIDTH / logoBlack.aspectRatio)],
  });
}
