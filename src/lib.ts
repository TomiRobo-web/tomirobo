import { getCollection, type CollectionEntry } from 'astro:content';
import { fiscalYear } from './dates';

// 日付と年度の表示は src/dates.ts にある（Node だけのテストからも使うため）。これまでどおり lib から読める
export { fiscalYear, formatDate, displayDate } from './dates';

export type News = CollectionEntry<'news'>;

/** 公開する NEWS 記事を新しい順で返す（draft: true は除く） */
export async function getPublishedNews(): Promise<News[]> {
  const all = await getCollection('news', ({ data }) => !data.draft);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** 一覧に出す1件。サイト内の記事と、外部（Qiita）の記事を同じ形で扱う */
export interface NewsListItem {
  href: string;
  /** 外部サイトの記事のとき true。題の後ろにアイコンを付け、新しいタブで開く */
  external?: boolean;
  data: { title: string; date: Date; tags: string[]; team_year?: number; date_estimated?: boolean };
}

/** 一覧用。サイト内の記事に Qiita の記事を混ぜ、新しい順で返す */
export async function getNewsList(): Promise<NewsListItem[]> {
  const local = (await getPublishedNews()).map((p) => ({ href: `/news/${p.id}/`, data: p.data }));
  const qiita = (await getCollection('qiita')).map((p) => ({ href: p.data.url, external: true, data: p.data }));
  return [...local, ...qiita].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** 記事に使われているタグの一覧（重複なし・五十音順） */
export function collectTags(posts: NewsListItem[]): string[] {
  return [...new Set(posts.flatMap((p) => p.data.tags))].sort((a, b) => a.localeCompare(b, 'ja'));
}

/** 年度ごとにまとめる（新しい年度が先） */
export function groupByFiscalYear(posts: NewsListItem[]): [number, NewsListItem[]][] {
  const map = new Map<number, NewsListItem[]>();
  for (const p of posts) {
    const fy = fiscalYear(p);
    map.set(fy, [...(map.get(fy) ?? []), p]);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]);
}
