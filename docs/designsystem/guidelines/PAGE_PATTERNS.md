# ページの骨格（PAGE_PATTERNS）

全ページ共通：SiteHeader → `main`（`tr-container`）→ フッター（`tr-footer`。全ページへのリンク `tr-footer__nav` を置く）。ページの題は原則 SectionHeading（`tr-heading--page`）で、英語の主見出し＋日本語の副題にする（HOME のヒーローと NEWS の個別記事の題は例外）。`h2` やカードの上に飾りの英字ラベルは置かない。

## HOME ／ トップ

各ページのおおまかな内容を紹介し、そのページへ送る。

1. ヒーロー（`tr-hero--photo`）：写真の上に濃い藍を重ね、`display` のコピーのみ。団体の説明は直下の「TomiRoboとは」にまとめる。ボタンは置かない。写真は自動で切り替わり、送りボタンは付けない。下端の中央に、続きへ移動する「↓」（`tr-hero__down`）を置く。ヘッダーと合わせて最初の画面いっぱいの高さにする。開いたときに文字の動きを見せる（FOUNDATIONS の「動き」）。
2. TomiRoboとは：短い紹介文＋大会実績＋ Button（ABOUT へ）。
3. メンバー募集：短い紹介文＋ Button（JOIN へ）。
4. 協賛について：短い紹介文＋ Button（SPONSOR へ）。
5. 新着情報：NewsItem 5件＋ Button（活動報告の一覧を見る）。

## ABOUT ／ TomiRoboとは

1. 題＋ `lead`（どんな団体か）。
2. 3つの班：SectionHeading（3つの班）＋ `tr-teams`（各班の写真・班名・説明。題は日本語の班名だけ）。
3. 主な大会実績（SPONSOR と共通の `AchievementSection`）。大会の記録へのリンク（NEWS の「大会」タグ）を含む。
4. 沿革の文章（`tr-text`）。ロゴを右に小さく。
5. Button（JOIN へ）。

## NEWS ／ 活動報告（一覧）

1. 題。
2. Tag の列（すべて・大会・技術ブログ…）。今の絞り込みに `aria-current`。
3. 年度ごと：SectionHeading（`tr-heading--rule`、「2026年度」）＋ NewsItem。新しい年度が上。

## NEWS の記事

1. 日付（`date`）・年度・執筆者 → 題（`h1`。日本語単独、下線なし）→ Tag。
2. 本文は Prose。写真は本文の幅いっぱい、細い線の枠。
3. 末尾に Button（活動報告の一覧を見る）。
- esa から取り込んだ記事（HTML）も同じ Prose の中に入れる。記事ごとに見た目を変えない。

## JOIN ／ メンバー募集

1. 題＋元気な `lead`（「新入部員大募集中！」）。
2. 募集の説明（`tr-text`）＋募集ポスター。
3. Button 1つ（CONTACT へ）。
4. 活動場所（CONTACT と共通の `AccessSection`：住所・キャンパスマップ・Google マップ）。
5. 班の紹介（ABOUT へ）と活動の様子（NEWS へ）へのリンク。

## SPONSOR ／ 協賛について

1. 題＋お礼の `lead`・本文＋ Button（同じページの下にある「ご支援・協賛のご相談」（`#support`）へ移動）。
2. 協賛企業のロゴの格子（白地、細い線の枠、五十音順、ロゴの色は変えない・大きさをそろえる）。
3. 主な大会実績（ABOUT と共通の `AchievementSection`）。
4. ご支援の使い道。
5. 協賛企業様への還元内容。
6. ご支援・協賛のご相談（`id="support"`）：公式メールアドレスのリンク＋ Button（CONTACT へ）。

## CONTACT ／ お問い合わせ

1. 題。
2. 連絡先の一覧（メール・X・Instagram・Qiita）。名前、ひとこと、文字のリンク。各社のロゴは置かない。
3. 活動場所：住所（`address`）＋キャンパスの地図＋ Google マップ。

## やらないこと

- HOME のヒーローとフッター以外を藍の全面にする。
- 藍の帯を2か所以上に置く。
- ページごとに違うヘッダー・フッター・見出しの形を作る。
- スライドショー、自動で動くもの、スクロールで現れる演出。
