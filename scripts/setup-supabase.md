# Supabaseセットアップ手順

## ステップ1: Supabaseプロジェクトの作成（手動・5分）

### 1.1 アカウント作成・ログイン

1. [Supabase](https://supabase.com) にアクセス
2. 「Start your project」をクリック
3. GitHubアカウントでログイン（推奨）またはメールアドレスで登録

### 1.2 プロジェクト作成

1. ダッシュボードで「New Project」をクリック
2. 以下の情報を入力:
   - **Name**: `booking-app`（任意の名前）
   - **Database Password**: 強力なパスワードを設定（後で必要）
   - **Region**: `Northeast Asia (Tokyo)`（推奨）または最寄りのリージョン
3. 「Create new project」をクリック
4. プロジェクトの作成完了まで2-3分待つ

### 1.3 環境変数の取得

1. プロジェクトが作成されたら、左メニューから「Settings」→「API」をクリック
2. 以下の値をコピー:
   - **Project URL**（例: `https://xxxxx.supabase.co`）
   - **anon public** キー（`eyJ...`で始まる長い文字列）

### 1.4 環境変数の設定

プロジェクトルートで以下を実行:

```bash
# .env.localファイルを作成
cat > .env.local << EOF
NEXT_PUBLIC_SUPABASE_URL=ここにProject URLを貼り付け
NEXT_PUBLIC_SUPABASE_ANON_KEY=ここにanon publicキーを貼り付け
EOF
```

または、エディタで`.env.local`を開いて手動で編集:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

## ステップ2: データベーススキーマの適用（自動化可能）

### 方法1: SQL Editorで手動実行（推奨・確実）

1. Supabaseダッシュボードの左メニューから「SQL Editor」をクリック
2. 「New query」をクリック
3. `schema.sql` の内容をコピー
4. SQL Editorに貼り付け
5. 「Run」をクリック
6. 「Success. No rows returned」と表示されれば成功

### 方法2: Supabase CLIを使用（上級者向け）

```bash
# Supabase CLIをインストール（未インストールの場合）
npm install -g supabase

# Supabaseにログイン
npx supabase login

# プロジェクトをリンク
npx supabase link --project-ref your-project-ref

# スキーマを適用
npx supabase db push
```

**注意**: 方法2はSupabase CLIの設定が必要で、初回は方法1の方が簡単です。

## ステップ3: Row Level Security (RLS) の設定

このアプリでは匿名アクセスでデータを読み書きするため、RLSを無効化するか、適切なポリシーを設定する必要があります。

### オプションA: RLSを無効化（開発・MVP用途）

SQL Editorで以下を実行:

```sql
ALTER TABLE schedules DISABLE ROW LEVEL SECURITY;
ALTER TABLE slots DISABLE ROW LEVEL SECURITY;
ALTER TABLE bookings DISABLE ROW LEVEL SECURITY;
```

### オプションB: RLSポリシーを設定（本番環境推奨）

SQL Editorで以下を実行:

```sql
-- schedulesテーブル
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on schedules"
ON schedules
FOR ALL
USING (true)
WITH CHECK (true);

-- slotsテーブル
ALTER TABLE slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on slots"
ON slots
FOR ALL
USING (true)
WITH CHECK (true);

-- bookingsテーブル
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on bookings"
ON bookings
FOR ALL
USING (true)
WITH CHECK (true);
```

## ステップ4: 動作確認

```bash
# 開発サーバーを起動
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開き、スケジュール作成ができるか確認してください。

## トラブルシューティング

### エラー: "Supabase環境変数が設定されていません"

- `.env.local`ファイルがプロジェクトルートに存在するか確認
- 環境変数の値が正しいか確認（コピー時に余分なスペースが入っていないか）
- 開発サーバーを再起動（`Ctrl+C`で停止してから `npm run dev`）

### エラー: "スケジュールが見つかりません"

- Supabaseでスキーマが正しく適用されているか確認
- SQL Editorで以下を実行:
  ```sql
  SELECT * FROM schedules;
  ```

### エラー: "枠の取得に失敗しました"

- Supabaseの外部キーリレーションが正しく設定されているか確認
- SQL Editorで以下を実行:
  ```sql
  SELECT * FROM slots;
  SELECT * FROM bookings;
  ```

### エラー: "permission denied for table"

- RLSが有効になっている可能性があります
- 上記の「RLSの設定」を実行してください
