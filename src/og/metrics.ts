// TrueType フォントから文字の送り幅だけを読む小さな読み取り器。
// OGP 画像の題を、Satori に任せず自分で折り返すために使う（禁則と文字の大きさを決めるため）。

export interface GlyphMetrics {
  unitsPerEm: number;
  /** その文字がフォントにあれば送り幅（フォント単位）、なければ undefined */
  advance(codePoint: number): number | undefined;
}

function tableOffsets(view: DataView): Map<string, number> {
  const tables = new Map<string, number>();
  const count = view.getUint16(4);
  for (let i = 0; i < count; i++) {
    const rec = 12 + i * 16;
    const tag = String.fromCharCode(
      view.getUint8(rec),
      view.getUint8(rec + 1),
      view.getUint8(rec + 2),
      view.getUint8(rec + 3),
    );
    tables.set(tag, view.getUint32(rec + 8));
  }
  return tables;
}

/** cmap（format 4 と 12）から、文字コード → グリフ番号の表を作る */
function readCmap(view: DataView, cmap: number): (codePoint: number) => number {
  const count = view.getUint16(cmap + 2);
  let best: { format: number; offset: number } | undefined;
  for (let i = 0; i < count; i++) {
    const rec = cmap + 4 + i * 8;
    const platform = view.getUint16(rec);
    const encoding = view.getUint16(rec + 2);
    const offset = cmap + view.getUint32(rec + 4);
    const format = view.getUint16(offset);
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!unicode || (format !== 4 && format !== 12)) continue;
    if (!best || (format === 12 && best.format !== 12)) best = { format, offset };
  }
  if (!best) throw new Error('フォントに Unicode の cmap がありません');
  const { format, offset } = best;

  if (format === 12) {
    const groups = view.getUint32(offset + 12);
    return (cp) => {
      let lo = 0;
      let hi = groups - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const g = offset + 16 + mid * 12;
        const start = view.getUint32(g);
        const end = view.getUint32(g + 4);
        if (cp < start) hi = mid - 1;
        else if (cp > end) lo = mid + 1;
        else return view.getUint32(g + 8) + (cp - start);
      }
      return 0;
    };
  }

  const segX2 = view.getUint16(offset + 6);
  const endCodes = offset + 14;
  const startCodes = endCodes + segX2 + 2;
  const deltas = startCodes + segX2;
  const rangeOffsets = deltas + segX2;
  return (cp) => {
    if (cp > 0xffff) return 0;
    for (let i = 0; i < segX2; i += 2) {
      if (cp > view.getUint16(endCodes + i)) continue;
      const start = view.getUint16(startCodes + i);
      if (cp < start) return 0;
      const delta = view.getInt16(deltas + i);
      const rangeOffset = view.getUint16(rangeOffsets + i);
      if (rangeOffset === 0) return (cp + delta) & 0xffff;
      const glyph = view.getUint16(rangeOffsets + i + rangeOffset + (cp - start) * 2);
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
    }
    return 0;
  };
}

export function readGlyphMetrics(data: Uint8Array): GlyphMetrics {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const tables = tableOffsets(view);
  const head = tables.get('head');
  const hhea = tables.get('hhea');
  const hmtx = tables.get('hmtx');
  const cmap = tables.get('cmap');
  if (head === undefined || hhea === undefined || hmtx === undefined || cmap === undefined) {
    throw new Error('TrueType フォントの表（head / hhea / hmtx / cmap）が足りません');
  }
  const unitsPerEm = view.getUint16(head + 18);
  const longMetrics = view.getUint16(hhea + 34);
  const glyphOf = readCmap(view, cmap);
  return {
    unitsPerEm,
    advance(codePoint) {
      const glyph = glyphOf(codePoint);
      if (glyph === 0) return undefined;
      return view.getUint16(hmtx + Math.min(glyph, longMetrics - 1) * 4);
    },
  };
}

/**
 * 混植の幅を測る関数を作る。文字ごとに、前のフォントから順に字形のあるものを使う（CSS の font-family と同じ考え方）。
 * letterSpacing は em 単位。Satori と同じく、各文字の後ろに足す。
 */
export function createMeasure(fonts: GlyphMetrics[], letterSpacing = 0): (text: string, fontSize: number) => number {
  return (text, fontSize) => {
    let width = 0;
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      let found = false;
      for (const font of fonts) {
        const adv = font.advance(cp);
        if (adv === undefined) continue;
        width += (adv / font.unitsPerEm) * fontSize;
        found = true;
        break;
      }
      // どのフォントにもない文字は、全角1字分として安全側に数える
      if (!found) width += fontSize;
      width += letterSpacing * fontSize;
    }
    return width;
  };
}
