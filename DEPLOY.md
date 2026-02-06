# デプロイ手順

## Vercelへのデプロイ（推奨）

### 1. 準備

- GitHubアカウント
- Vercelアカウント（[vercel.com](https://vercel.com)で作成）
- Supabaseプロジェクト（既に作成済み）

### 2. GitHubリポジトリにプッシュ

```bash
cd booking-app
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/your-username/booking-app.git
git push -u origin main
```

### 3. Vercelでプロジェクト作成

1. [Vercel Dashboard](https://vercel.com/dashboard) にログイン
2. 「Add New Project」をクリック
3. GitHubリポジトリを選択
4. プロジェクト設定:
   - **Framework Preset**: Next.js（自動検出）
   - **Root Directory**: `./`（デフォルト）
   - **Build Command**: `npm run build`（デフォルト）
   - **Output Directory**: `.next`（デフォルト）

### 4. 環境変数の設定

Vercelのプロジェクト設定で「Environment Variables」を開き、以下を追加:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. デプロイ

「Deploy」をクリック。数分でデプロイが完了します。

### 6. 動作確認

デプロイ完了後、表示されるURL（例: `https://booking-app.vercel.app`）にアクセスして動作確認。

## Supabaseの設定確認

### Row Level Security (RLS) の設定

Supabaseでは、デフォルトでRLSが有効になっている場合があります。このアプリでは匿名アクセスでデータを読み書きするため、以下のポリシーを設定してください:

1. Supabaseダッシュボードの「Authentication」→「Policies」を開く
2. 各テーブル（`schedules`, `slots`, `bookings`）に対して以下を設定:

**schedules テーブル**:
- SELECT: `true`（全員が読み取り可能）
- INSERT: `true`（全員が作成可能）
- UPDATE: `true`（全員が更新可能）
- DELETE: `true`（全員が削除可能）

**slots テーブル**:
- SELECT: `true`
- INSERT: `true`
- UPDATE: `true`
- DELETE: `true`

**bookings テーブル**:
- SELECT: `true`
- INSERT: `true`
- UPDATE: `true`
- DELETE: `true`

または、RLSを無効にする場合（開発・MVP用途）:

```sql
ALTER TABLE schedules DISABLE ROW LEVEL SECURITY;
ALTER TABLE slots DISABLE ROW LEVEL SECURITY;
ALTER TABLE bookings DISABLE ROW LEVEL SECURITY;
```

**注意**: 本番環境では適切なRLSポリシーを設定することを推奨します。

## カスタムドメインの設定（オプション）

1. Vercelのプロジェクト設定で「Domains」を開く
2. カスタムドメインを追加
3. DNS設定を更新（Vercelの指示に従う）

## トラブルシューティング

### 環境変数が読み込まれない

- Vercelの環境変数設定を確認
- デプロイ後に再ビルドが必要な場合あり
- ブラウザのコンソールでエラーを確認

### Supabase接続エラー

- SupabaseプロジェクトのURLとキーが正しいか確認
- Supabaseプロジェクトがアクティブか確認
- RLSポリシーが適切に設定されているか確認

### 予約が重複する

- DBスキーマのUNIQUE制約が正しく設定されているか確認
- `schema.sql`を再実行

## ローカル開発環境との違い

- 本番環境ではHTTPSが必須（Vercelは自動でHTTPS）
- 環境変数はVercelの設定から読み込まれる
- ビルド時に最適化が行われる
