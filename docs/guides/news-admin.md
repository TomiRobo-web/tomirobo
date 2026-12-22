# 活動報告の公開・運用手順（Web 担当者向け）

公式サイトの NEWS（活動報告）を確認・公開・管理する手順です。

## 1. 3 つの掲載ルート

| ルート | 保存先・定義 | 編集方法 | 反映タイミング |
|---|---|---|---|
| **esa 自動同期**（通常運用） | `src/content/news/esa/esa-<記事番号>.md`<br>`public/images/news/esa/esa-<記事番号>-<連番>.<拡張子>` | **esa 側で編集**（リポジトリで直すと次同期で上書きされる） | 6 時間ごとの同期（または手動実行）→ **PR をマージ** |
| **Pages CMS 手動投稿**（告知など） | `src/content/news/YYYY-MM-DD-<スラッグ>.md`<br>`public/images/news/uploads/` | Pages CMS の `NEWS（手動記事）` | 確認用ブランチ → PR マージ（軽微な告知は `main` 保存） |
| **公式 Qiita 自動取得**（技術ブログ） | `src/qiita.ts`（本文はコピーしない） | Qiita 側で公開・編集（除外のみ `src/qiita.ts`） | 毎朝 6:00 ごろの自動再ビルド（または手動実行・次デプロイ） |

> 旧サイトから移行した記事（`src/content/news/legacy/`）は、頼まれていないかぎり編集しないでください。Pages CMS の一覧にも表示されないよう保護されています（`subfolders: false`）。

---

## 2. 手順 A：esa 同期 PR を確認して公開する

GitHub Actions（`.github/workflows/sync-esa.yml`）が **6 時間ごと** に esa の「公開用」カテゴリ（`wip:false`）を取り込み、ブランチ `esa-sync/auto` から PR **`esa の公開記事を同期`** を作成・更新します。

### すぐに同期したいとき

1. GitHub の **Actions** → **esa 同期** を開きます。
2. **Run workflow** を押し、ブランチが `main` のまま実行します。

### 確認・公開の手順

1. GitHub の **Pull requests** から **`esa の公開記事を同期`** を開きます。
2. **Files changed** タブで、追加・変更・削除される Markdown と画像を確認します。
3. Checks の **`Workers Builds: tomirobo`** が成功したら、Cloudflare のプレビュー URL（`*-tomirobo.toyamarobocon.workers.dev`）で該当記事を開き、**PC 幅・スマホ幅の両方** で表示を確認します。
4. 次のレビューチェックリストを確認します。
   - [ ] 個人情報（実名・連絡先・学籍番号等）が含まれていない
   - [ ] 写真の掲載許可に問題がない
   - [ ] 未公開情報・機密・トークン等が混入していない
   - [ ] 大会の記事に `大会` タグが付いている
   - [ ] 絵文字がない・「！」は 1 文に 1 つまで
   - [ ] 画像が崩れず正しく表示され、外部 URL の取り込み漏れがない
   - [ ] リンク切れ・Markdown 崩れがない
5. 問題なければ **Merge pull request** で `main` にマージします。
6. マージ後、Cloudflare Workers Builds が自動でサイトをビルドし、本番に反映します（各記事の OGP 画像 `/og/news/<slug>.png` も自動生成されます）。

### 修正が必要なとき

- **PR のブランチ `esa-sync/auto` は直接編集しないでください。** 次の同期で上書きされます。
- 記事の投稿者（または担当者）が **esa 側の記事を直してから**、次回の同期（または手動 `Run workflow`）を待って再度確認・マージします。

### 取り下げ・緊急削除の手順

1. **先に esa 側で**、該当記事を WIP に戻すか `公開用` カテゴリ以外へ移動します（先にこちらをやらないと、次の同期で再度 PR になります）。
2. **まだマージしていない場合**：PR を閉じ、`esa-sync/auto` ブランチを削除します。
3. **すでに公開されている場合**：GitHub Actions の「esa 同期」→ **Run workflow** を実行し、作成された削除 PR をすぐマージします。
   - **最後の公開記事を取り下げる場合のみ**、`Run workflow` のチェック欄「公開対象が0件でも実行し、取り込み済みの esa 記事をすべて消す」（`allow_empty`）をオンにして実行してください（通常は事故防止のため 0 件で停止します）。
   - 同期が動かない場合は、`src/content/news/esa/esa-<記事番号>.md` と `public/images/news/esa/esa-<記事番号>-*` を削除する PR を手で作ってマージします。
4. 公開サイトで記事 URL と画像 URL が消えたことを確認します。

> **注意**：公開リポジトリのため、削除しても Git の履歴・閉じた PR・過去のプレビューには残ることがあります。個人情報などを出してしまった場合は、管理者が履歴削除や GitHub サポートへの依頼を検討してください。

詳しい仕様・エラー対応は [../esa-sync.md](../esa-sync.md) を参照してください。

---

## 3. 手順 B：Pages CMS で手動記事を投稿する

esa を経由しない短いお知らせや、担当者による直接投稿には Pages CMS を使います。

1. ブラウザで [https://app.pagescms.org/](https://app.pagescms.org/) を開き、GitHub アカウントでログインします（`TomiRobo-web/tomirobo` への書き込み権限が必要）。
2. **`TomiRobo-web/tomirobo`** を選択します。
3. 画面上部のブランチを選択します。
   - **基本（公開前確認したい記事）**：GitHub で `main` から作業ブランチ（例：`news/2026-09-15-event`）を作って選択します。
   - 軽微な修正や確認不要の即時告知のみ `main` を選んで保存できます。
4. 左メニューの **`NEWS（手動記事）`** を開き、新規作成を押します。
5. **ファイル名を必ず確認・修正します（重要）**。
   - 画面の「ファイル名」欄は、日本語タイトルから正しいスラッグを自動生成できないことがあります。
   - 日付の後ろを **半角の英数字とハイフン** に直してください（例：`2026-09-15-kanto-summer.md`）。
   - 日付には作成した日が入るため、公開日と違う場合は公開日に合わせて直してください。
   - ファイル名はそのまま URL（`/news/2026-09-15-kanto-summer/`）になります。公開後に変えると URL が変わるため、初回保存前に確認してください。
6. 各項目を入力します。
   - **タイトル**：39 文字以内目安（SNS 共有 OGP 画像が省略なしで 3 行以内に収まります）。
   - **公開日**：`yyyy-MM-dd` 形式。
   - **タグ**：大会の記事は `大会` を含めます。
   - **執筆者**（`author`）：任意。個人情報保護のため、**原則空欄**（本人の掲載許諾がある場合のみ記入）とします。
   - **年度**（`team_year`）：任意。省略すると公開日から自動計算（4 月始まり）されます。
   - **下書き**（`draft`）：オンにすると非公開のまま保存できます。
   - **本文**：Markdown 形式。画像はエディタからアップロードすると `public/images/news/uploads/` に保存されます。
7. **Save** で保存します。
8. 確認用ブランチで作業した場合は、GitHub で PR を作成し、`Workers Builds: tomirobo` のプレビュー URL で表示・OGP メタを確認してから `main` へマージします。

基本操作の詳細は [../pages-cms.md](../pages-cms.md) を参照してください。

---

## 4. 手順 C：公式 Qiita の自動掲載・除外管理

- `src/qiita.ts` がビルドのたびに公式 Qiita（`@TomiRoboProject`）の公開記事（最大 100 件・`private` 除外）を取得し、NEWS 一覧と HOME 新着へ「技術ブログ」タグ付きで載せます。
- 毎朝 6:00（日本時間）に GitHub Actions の「毎日の作り直し」（`.github/workflows/daily-rebuild.yml`）が Cloudflare の Deploy Hook を呼んでサイトを作り直し、新着 Qiita 記事を反映します。
- **すぐ反映したいとき**：GitHub の **Actions** → **毎日の作り直し** → **Run workflow** を実行します。
- **Qiita の記事を公式サイトから除外したいとき**：
  1. 対象記事の URL 末尾の ID（例：`89610d5ce58848c47139`）を確認します。
  2. 新しいブランチを切り、`src/qiita.ts` の `EXCLUDE_IDS` にその ID を追加します。
  3. `npm run build` が通ることを確認して PR を作成し、`main` へマージします。

Qiita API に一時的につながらない場合でもビルドは止まらず、前回のキャッシュ（なければ Qiita 記事なし）で公開されます。

---

## 5. 初回セットアップ・定期点検チェックリスト

導入時や引き継ぎ時に、GitHub リポジトリ設定と Cloudflare 設定を確認してください。

- [ ] **esa 同期用トークン**：esa の `https://<team>.esa.io/user/applications` で PAT v2 を作成し、アクセスポリシーが **「公開用」カテゴリの読み取りのみ** に制限されている（制限不可の場合は登録しない）。
- [ ] **GitHub Secrets / Variables**（Settings → Secrets and variables → Actions）：
  - Secrets: `ESA_ACCESS_TOKEN`（必須）
  - Variables: `ESA_TEAM`（必須）、`ESA_PUBLIC_CATEGORY`（任意・既定 `公開用`）
  - Secrets: `CLOUDFLARE_DEPLOY_HOOK`（Cloudflare Worker `tomirobo` の `main` 用 Deploy Hook URL。毎日の Qiita 再ビルドに必須）
- [ ] **GitHub Actions 権限**（Settings → Actions → General → Workflow permissions）：**「Allow GitHub Actions to create and approve pull requests」** がオンになっている。
- [ ] **定期実行の停止確認**：公開リポジトリは 60 日間動きがないと cron 実行が自動停止します。Actions 画面で「esa 同期」「毎日の作り直し」が無効になっていないか確認し、止まっていたら有効に戻します。
- [ ] **デザイン・ルール確認**：サイト全体の見た目や `noindex` の設定変更は、必ず [../designsystem/guidelines/AI_WORKFLOW.md](../designsystem/guidelines/AI_WORKFLOW.md) に従って責任者の確認を取ってください。
