// 公式 Qiita（@TomiRoboProject）の記事を、ビルドのたびに取り込む。
// 載せるのは題・日付・リンクだけ。本文はコピーしない。
import type { Loader } from 'astro/loaders';

const QIITA_USER = 'TomiRoboProject';
/** NEWS に出したくない記事の ID（URL の末尾）。例: ['89610d5ce58848c47139'] */
const EXCLUDE_IDS: string[] = [];

interface QiitaItem { id: string; title: string; url: string; created_at: string; private: boolean }

export function qiitaLoader(): Loader {
  return {
    name: 'qiita',
    async load({ store, parseData, logger }) {
      // Qiita につながらなくてもサイトの公開は止めない。前回取り込んだ記事が残っていればそれを使う
      try {
        const res = await fetch(`https://qiita.com/api/v2/users/${QIITA_USER}/items?per_page=100`, {
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = ((await res.json()) as QiitaItem[]).filter((i) => !i.private && !EXCLUDE_IDS.includes(i.id));
        const entries = await Promise.all(
          items.map(async (i) => ({
            id: i.id,
            data: await parseData({ id: i.id, data: { title: i.title, date: i.created_at, url: i.url } }),
          })),
        );
        store.clear();
        for (const entry of entries) store.set(entry);
        logger.info(`Qiita の記事を ${entries.length} 件取り込みました`);
      } catch (error) {
        logger.warn(`Qiita の記事を取り込めませんでした（前回の ${store.keys().length} 件を使います）: ${error}`);
      }
    },
  };
}
