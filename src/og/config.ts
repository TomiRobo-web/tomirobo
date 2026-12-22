// OGP 画像（SNS で共有したときの画像）の大きさと、NEWS 記事の画像の置き場所。
// 記事ページ（src/pages/news/[...slug].astro）から読むため、Satori や WASM はここで読み込まない。

/** 出力する PNG の大きさ（px）。サイト共通の画像（public/images/ogp.png）も同じ大きさ */
export const NEWS_OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * 記事の id（例: "legacy/2024-08-20"、"2026-新入生歓迎会"）から OGP 画像の URL のパスを作る。
 * "/" は区切りとして残し、区切りの間だけを符号化する（すでに符号化された文字列は渡さない）。
 */
export function newsOgPath(slug: string): string {
  const encoded = slug.split('/').map(encodeURIComponent).join('/');
  return `/og/news/${encoded}.png`;
}
