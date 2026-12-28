# 林 大介 プロフィールサイト

英語・日本語のプロフィールサイトを、Node.js 製の静的サイトジェネレーターで構築するリポジトリです。公開用 HTML はソースデータとテンプレート部品から生成し、GitHub Pages へデプロイします。

## 前提環境

- Node.js 22（GitHub Actions と同じメジャーバージョンを推奨）
- npm

初回のみ依存関係をインストールします。

```bash
npm ci
```

## 編集するファイル

プロフィールの内容は用途ごとに分かれています。

| ファイル | 内容 |
| --- | --- |
| `data/profile.data.js` | プロフィールリンク（ORCID等）、所属・学歴、研究分野（検索メタデータ・OGP共通）、現在の研究テーマ |
| `data/publications.data.js` | 論文・国際会議・国内会議 |
| `data/patents.data.js` | 特許 |
| `data/products.data.js` | 製品化プロジェクト |
| `data/research-projects.data.js` | 研究プロジェクト |
| `data/awards.data.js` | 受賞歴 |
| `data/certifications.data.js` | 資格・認定 |
| `data/societies.data.js` | 所属学会（公開ページには非表示・データのみ保持） |
| `site.config.js` | サイトの基準 URL |
| `partials/body.shell.html` | ページ共通の本文構造と固定文言 |
| `assets/css/site.css` | 表示スタイル |
| `assets/js/site.js` | 特許ページの絞り込み動作 |

トップページの研究発表数、査読論文数、特許数などは `data/` の内容からビルド時に自動集計されます。集計値を生成済み HTML に直接書き込んで管理しないでください。

### 日常的な更新の早見表

- ORCID・その他プロフィールリンク、所属や研究分野・研究テーマを更新する → `data/profile.data.js`（日英ページに自動反映。氏名・リンク・所属・研究分野は検索メタデータと構造化データにも反映し、研究分野はOGP画像と共通管理）
- 論文・学会発表を追加する → `data/publications.data.js`（トップページの注目研究発表は `data/profile.data.js` の `featuredPublicationId` から既存業績の `id` を指定）
- 特許を追加・更新する → `data/patents.data.js`
- 製品化プロジェクトを追加する → `data/products.data.js`（研究開発内容と製品への適用、情報源の分類、採用特許の公開番号を設定。特許詳細と公式データベースへのリンクは `data/patents.data.js` から自動生成）
- 研究プロジェクトを追加する → `data/research-projects.data.js`
- 受賞を追加・更新する → `data/awards.data.js`（根拠リンクは任意の `source: { url, jaLabel, enLabel }` で設定）
- 資格を更新する → `data/certifications.data.js`
- 所属学会は公開ページには表示せず、`data/societies.data.js` にデータのみ保持
- Hero・ハイライトなど固定表示を変更する → `partials/body.shell.html`
- メニューの順番・名称、ページタイトルを変更する → `lib/render.js`
- 見た目を変更する → `assets/css/site.css`

通常のコンテンツ更新では、`lib/` や生成済み `index.html` を直接編集する必要はありません。更新後は `npm test` を実行してください。`npm test` はビルドも含むため、テストが成功すれば生成ファイルも最新化されます。

### 日英リンクの記述ルール

研究発表の `publicationLinks` と製品化の `links` は、両言語で同じリンク先なら `url` を一度だけ書き、異なる場合だけ `urls: { ja, en }` を指定します。製品化のリンク名は `title: { ja, en }`、分類は `kind: "official"` または `"media"` です。論文は正式な DOI が確認できれば DOI を優先し、必要に応じて掲載ページや PDF へのリンクを追加します。

### 検索エンジン向けの設定

- トップページのタイトルと説明文は `data/profile.data.js` の氏名、研究分野（`focusAreas` / `focusAreasJa`）、所属の短縮名（`shortName`）から日英それぞれ自動生成します。
- 構造化データは `lib/render.js` で生成します。共通の研究者IDを使用し、ORCID等のプロフィール、研究分野、所属を実際の公開内容と合わせます。サイト名の `WebSite` データはルートのトップページに出力します。
- サイトアイコンは固定URL `assets/images/favicon.png`（96×96 px）を使用します。
- サイトマップと日本語・英語間の相互リンクはビルド時に生成します。公開後、必要に応じて Google Search Console でURL検査またはインデックス登録のリクエストを行ってください。検索表示・順位の反映は Google に依存します。

## 開発コマンド

```bash
# テストを実行
npm test

# 公開用ファイルを生成
npm run build

# 公開用フォルダ dist/ を生成（ビルド後）
npm run stage

# ビルド後にローカルサーバーを起動
npm run dev

# SNS共有用のOGP画像を再生成
npm run og:image

# 初回のみブラウザーをインストール
npx playwright install chromium

# レスポンシブ表示・主要機能を検証（ビルドとステージ後）
npm run test:browser

# 外部リンクを確認（公開とは独立）
npm run check:links
```

`npm run dev` が表示する URL をブラウザーで開いて確認します。変更を公開する前に、少なくとも `npm test && npm run stage && npm run test:browser` が成功することを確認してください。

## 生成ファイルのルール

次のファイルは `npm run build` が生成・更新する公開成果物です。

- `index.html` と `ja/index.html`
- `projects/`、`publications/`、`patents/`、`career/` および `ja/` 以下の各 `index.html`
- `sitemap.xml`
- `robots.txt`
- `assets/images/og-profile.svg`、`assets/images/og-profile.png`（ビルド時に研究分野とプロフィール写真から自動生成）

生成ファイルを直接編集しても、次回のビルドで上書きされます。内容の変更は `data/`、`partials/`、`assets/`、`site.config.js` などのソース側へ行い、ビルドで反映してください。生成済みファイルも履歴の確認のためソースと一緒にコミットします。GitHub Actions では再生成し、公開用ファイルのみを `dist/` にコピーして配信します。SNSの共有画像URLには画像の元データに応じたバージョンが付くため、更新時の古いキャッシュを回避しやすくなります。外部SNS側のキャッシュ更新には時間がかかることがあります。

## GitHub Pages へのデプロイ

`main` ブランチへの push、または GitHub Actions の手動実行で `.github/workflows/pages.yml` が動作します。ワークフローは Node.js 22（`.nvmrc`）と `npm ci` で固定した依存関係をセットアップし、サイトをビルド・テストします。公開用の10ページ、`assets/`、サイトマップ、robots.txt、Google のサイト確認用ファイルのみを `dist/` にステージし、Chromiumで検証後にそのフォルダを GitHub Pages 用アーティファクトとして公開します。管理用コード・テスト・データ・ドキュメントは公開成果物に含めません。

通常の更新手順は次のとおりです。

1. ソースを編集する。
2. `npm test && npm run stage && npm run test:browser` を実行する。
3. ソースと生成ファイルをコミットする。
4. `main` ブランチへ push する。
5. GitHub Actions の `Deploy GitHub Pages` が成功したことを確認する。

## 自動検証

- `npm test`: 集計、日英ルート、内部リンク、構造化データ、OGP画像とプロフィールの整合性、公開用ファイルの範囲を検証します。
- `npm run test:browser`: Chromium で日英の全10ページを幅360/390/768/1280pxで開き、横方向の表示崩れ、主要画像、ナビゲーション、リンク、実績件数、特許検索・絞り込みを確認します。ブラウザー実機そのものではなく、ビューポートを変えた自動テストです。
- `Check External Links`: 毎週月曜日09:30（日本時間）および手動実行で、公開ページの共通外部URLを重複なく検査します。404/410が2回連続した場合のみリンク切れとして別ワークフローを失敗させ、結果を Actions の Summary に記録します。403/429、タイムアウト等は要手動確認とし、公開ワークフローには影響させません。GitHub の Actions 通知設定に従って失敗通知が届きます。リンク切れを検出しても、掲載データを自動削除することはありません。

依存パッケージの更新は `package.json` と `package-lock.json` を揃えて行い、すべてのテストを再実行してください。

## ディレクトリ構成

```text
.
├── .github/workflows/          # デプロイと定期リンク確認
├── assets/                      # CSS、ブラウザー用 JS、画像
├── data/                        # コンテンツの正本
├── lib/
│   ├── render.js                # HTML レンダリング
│   └── site-model.js            # データ検証と集計
├── partials/                    # 共通 HTML 部品
├── tests/                       # node:test のテスト
├── scripts/                     # OGP生成・ステージ・ブラウザー／リンク検証
├── dist/                        # 公開用（自動生成・Git管理外）
├── build.js                     # 静的サイトのビルド入口
├── site.config.js               # サイト設定
└── package.json                 # npm コマンド
```

公開ルートは `/`、`/projects/`、`/publications/`、`/patents/`、`/career/` と、それぞれに対応する `/ja/` 以下の日本語ページです。
