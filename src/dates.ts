// 日付と年度の表示。astro:content に頼らないので、Node だけで動くテスト（scripts/og.test.mjs）からも読める。
// サイトのページからは src/lib.ts 経由で使う。

/** 日付と年度を決めるのに要る項目（NEWS 記事・Qiita 記事・一覧の1件のどれでも渡せる） */
export interface DatedItem {
  data: { date: Date; team_year?: number; date_estimated?: boolean };
}

/** 記事の年度（4月始まり）。team_year があればそれを使う */
export function fiscalYear(post: DatedItem): number {
  if (post.data.team_year) return post.data.team_year;
  const d = post.data.date;
  const y = Number(d.toLocaleDateString('en-US', { year: 'numeric', timeZone: 'Asia/Tokyo' }));
  const m = Number(d.toLocaleDateString('en-US', { month: 'numeric', timeZone: 'Asia/Tokyo' }));
  return m >= 4 ? y : y - 1;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Tokyo' }).replaceAll('/', '.');
}

/** 一覧・記事ページで表示する日付。推定日付は「日付不明」とする */
export function displayDate(post: DatedItem): string {
  return post.data.date_estimated ? '日付不明' : formatDate(post.data.date);
}
