// @ts-check
import { defineConfig } from 'astro/config';

// 静的サイトとして出力し、Cloudflare Pages で配信する。
// サーバー処理（アダプター）は使わない。引継ぎ時に壊れる部品を減らすため。
export default defineConfig({
  // 公開URL（Cloudflare Pages）。独自ドメイン等に移すときは書き換える
  site: 'https://tomirobo.pages.dev',
  output: 'static',
  trailingSlash: 'ignore',
  // 記号（' " -- など）を勝手に書き換えない。旧サイト・esa の文章をそのまま表示するため
  markdown: { smartypants: false },
});
