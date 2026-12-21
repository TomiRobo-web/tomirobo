# SectionHeading

ページの題と、ページ内の区切りの見出し。日本語の見出しだけで書く。見出しの上に飾りの英字ラベルは置かない（v0.3 で廃止）。

- ページの題：`h1` に `tr-heading tr-heading--page`。1ページに1つ。
- 区切り：`h2` に `tr-heading`。左に藍の太い線（6px）が付く。
- 年度など一覧の区切り：`tr-heading--rule`（下に藍の線）。

```html
<h1 class="tr-heading tr-heading--page">
  <span class="tr-heading__ja">TomiRoboとは</span>
</h1>
```

使う側が決めるもの：日本語の見出し、見出しの段（h1〜h3）。
