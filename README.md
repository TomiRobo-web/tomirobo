# TomiRobo 公式サイト

富山大学ロボコンプロジェクト TomiRobo の公式サイトのソースです。
Astro で静的サイトを作り、Cloudflare Workers（無料プラン）の Static Assets で配信します。

> 現在は制作中です。ABOUT・JOIN・SPONSOR・CONTACT と NEWS の記事は旧 Google Sites から移行済み（2026-11-15）。デザインは `docs/designsystem/` のルール v0.3 を適用済み。

- ソース: https://github.com/TomiRobo-web/tomirobo （Cloudflare Workers Builds はこのリポジトリにつながっています）

## デザインのルール

見た目を変えるときは、先に `docs/designsystem/README.md` を読んでください（色・文字・余白・部品・ページの骨格・AI の作業手順）。AI 向けの入口は `AGENTS.md` です。

## ページ構成

| URL | ページ | ファイル |
|---|---|---|
| `/` | HOME / トップ（新着 NEWS を表示） | `src/pages/index.astro` |
| `/about/` | ABOUT / TomiRoboとは | `src/pages/about.astro` |
| `/news/` | NEWS / 活動報告（活動報告・技術ブログ・大会報告） | `src/pages/news/` |
| `/news/tags/<タグ>/` | NEWS のタグ絞り込み（例: 大会） | `src/pages/news/tags/[tag].astro` |
| `/join/` | JOIN / メンバー募集 | `src/pages/join.astro` |
| `/sponsor/` | SPONSOR / 協賛について | `src/pages/sponsor.astro` |
| `/contact/` | CONTACT / お問い合わせ | `src/pages/contact.astro` |

メニューの項目は `src/components/nav.ts` で一括管理しています。

## NEWS 記事の書き方

`src/content/news/` に Markdown ファイルを1本追加します。ファイル名がそのまま URL になります（例: `2026-kanto-summer.md` → `/news/2026-kanto-summer/`）。

```markdown
---
title: "関東夏ロボコン2026に出場しました"
date: 2026-09-15
tags: ["大会"]
---

本文
```

- `tags` に書いた言葉がそのままタグになり、絞り込みページが自動で作られます。大会の記事には `大会` を付けます。
- `draft: true` にすると公開されません。
- `author` に執筆者（例: `"伊藤優心（電装班）"`）を書くと記事ページに表示されます。
- `team_year` は何年度のチームの記事か。省略すると日付から年度（4月始まり）を計算します。NEWS 一覧はこの年度ごとにまとまります。
- `source: esa` の記事は esa から自動で取り込んだ記事です（予定・未実装）。esa 側で直してください。こちらで直しても次の取り込みで上書きされます。

### SNS で共有したときの画像（OGP）

- NEWS 記事ごとに、題・日付・年度を載せた 1200×630 の PNG をビルドのたびに自動で作ります（`/og/news/<記事の id>.png`）。記事ページの `og:image` はこの画像を指します。手で作る必要はありません。
- 組版は `src/og/`（`layout.ts` が見た目、`render.ts` が PNG 化、`src/pages/og/news/[...slug].png.ts` が出力）。色と文字の大きさは `docs/designsystem/tokens.json`、ロゴは `docs/designsystem/assets/Logos/tomirobo-yoko-white.svg`、歯車は `src/components/Gear.astro` と同じ形を使います。
- 題は最大3行。収まらなければ文字を小さくし（32px → 26px → 22px、論理サイズ）、それでも入らない長い題だけ末尾を「…」で省きます。
- 画像用のフォントは `src/og/fonts/` に置いています（`public/` の外なので公開されません）。取得元・ライセンス（SIL OFL 1.1）・SHA-256 は `src/og/fonts/README.md` にあります。差し替えたときは README も直してください。
- `npm test`（`scripts/og.test.mjs`）で、折り返し・省略・日付・歯車の形・PNG の大きさを確かめられます。

## Qiita の記事の自動掲載

- 公式 Qiita（[@TomiRoboProject](https://qiita.com/TomiRoboProject)）の記事は、ビルドのたびに題・日付・リンクを取り込み、「技術ブログ」タグを付けて NEWS 一覧と HOME の新着に出します。題を押すと Qiita が開きます。
- 載せたくない記事は `src/qiita.ts` の `EXCLUDE_IDS` に記事の ID を書きます。
- Qiita に書いただけでは反映されません。次のビルドで載ります。毎朝6時ごろに自動で作り直します（`.github/workflows/daily-rebuild.yml`）。
  - 使うには、Cloudflare の Worker `tomirobo` → Settings → Builds → Deploy Hooks で `main` 用の URL を作り、GitHub の Actions の Secrets に `CLOUDFLARE_DEPLOY_HOOK` として登録します。URL は秘密の値なので、ほかの場所に書かないでください。
- Qiita につながらないときは、前回取り込んだ記事が残っていればそれを使います。残っていなければ、Qiita の記事なしで公開します。

## 旧 Google Sites から移した記事

- `src/content/news/legacy/` は旧サイトの Activity（年別ページ）と Tech Blog から移した記事です。画像は `public/images/news/legacy/` にあります。
- `legacy_url` は元のページです。
- 旧サイトで日付がなかった記事は、本文の日付か年度の4月1日を仮の日付にして `date_estimated: true` を付けています。一覧では「日付不明（○○年度）」と表示されます。
- 「大会」タグは記事タイトルから自動で付けました。間違いがあれば `tags` を直してください。

## 手元で動かす

Node.js 22（`.node-version` 参照。Astro 7.4 は 22.23.4 以上が必要）を入れてから:

```sh
npm install
npm run dev        # http://localhost:4321 で確認
npm run build      # dist/ に静的ファイルを出力（先に docs/designsystem から CSS を作り直す）
npx wrangler dev   # Cloudflare Workers と同じ仕組みで dist/ を配信して確認
```

## 公開の仕組み

- `wrangler.jsonc` で `dist/` を Cloudflare Workers の Static Assets として配信します。サーバー処理はありません。
- 存在しない URL には `404.html` を返します。
- 正式公開までは全ページに `noindex` を入れています（`src/layouts/BaseLayout.astro`）。公開時に外します。
- Cloudflare Workers Builds に接続済みです。`main` に push すると自動でビルド・公開されます。
  - Worker名: `tomirobo`（`wrangler.jsonc` の `name` と必ず一致させる。違うとビルドが失敗する）
  - 仮公開URL: https://tomirobo.toyamarobocon.workers.dev/
  - Build command: `npm run build` / Deploy command: `npx wrangler deploy`

## プレビュー（公開前の確認）

- `main` 以外のブランチに push すると、Cloudflare がプレビュー用にビルドします（設定 → ビルド → プレビューのベース →「プレビューブランチのビルド」がオン、プレビューコマンド `npx wrangler preview`）。
- 結果は Cloudflare の Worker `tomirobo` の画面上部で「プロダクション」を「プレビュー」に切り替え、「デプロイ」タブで確認します。
- プレビューの URL は `*-tomirobo.toyamarobocon.workers.dev` の形になります。
- 内容を確認してから、GitHub のプルリクエストを `main` にマージすると本番に反映されます。

## 今後の予定（未実装）

- esa の公開用カテゴリの記事を取り込んでプルリクエストにする同期処理（GitHub Actions）
- 固定ページの編集画面（Pages CMS）
- 大学の旧URLからの転送
