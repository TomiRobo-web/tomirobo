# SectionHeading

ページの題と、ページ内の区切りの見出し。形は次の4つだけ。

| 使う場所 | 形 | クラス |
|---|---|---|
| 固定ページ・一覧ページの題（`h1`） | 英語の主見出し＋日本語の副題＋下に薄い区切り線 | `tr-heading tr-heading--page` の中に `tr-heading__en` と `tr-heading__sub` |
| 記事の題（`h1`） | 日本語だけ。下線なし | `tr-heading tr-heading--page` の中に `tr-heading__ja` |
| ページ内の区切り（`h2`） | 日本語だけ。左に藍の太い線（6px） | `tr-heading` の中に `tr-heading__ja` |
| 年度など一覧の区切り（`h2`） | 日本語だけ。下に藍の線 | `tr-heading tr-heading--rule` の中に `tr-heading__ja` |

```html
<!-- 固定ページ・一覧ページの題 -->
<h1 class="tr-heading tr-heading--page">
  <span class="tr-heading__en" lang="en">ABOUT</span>
  <span class="tr-heading__sub">TomiRoboとは</span>
</h1>

<!-- 記事の題 -->
<h1 class="tr-heading tr-heading--page">
  <span class="tr-heading__ja">記事のタイトル</span>
</h1>

<!-- ページ内の区切り -->
<h2 class="tr-heading"><span class="tr-heading__ja">3つの班</span></h2>

<!-- 年度の区切り -->
<h2 class="tr-heading tr-heading--rule"><span class="tr-heading__ja">2026年度</span></h2>
```

- `h1` は1ページに1つ。
- 英語の主見出しは、ページの種類を示す正式な題。大文字の短い1語にし、必ず日本語の副題を添える。数字だけの題（`404`）には `lang="en"` を付けない。
- `h2` 以下の見出しやカードの上に、飾りの英字ラベルは置かない。

使う側が決めるもの：どの形を使うか、英語の主見出しと日本語の副題（または日本語の見出し）、見出しの段（h1〜h3）。
