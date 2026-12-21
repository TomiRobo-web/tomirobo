// NEWS 記事ごとの OGP 画像（/og/news/<記事の id>.png）をビルド時に作る。組版は src/og/ を参照
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPublishedNews, type News } from '../../../lib';
import { renderNewsOg } from '../../../og/render';

export const getStaticPaths = (async () => {
  const posts = await getPublishedNews();
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: News }> = async ({ props }) => {
  const png = await renderNewsOg(props.post);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
