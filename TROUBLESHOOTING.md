# トラブルシューティングガイド

## エラー: "Could not find the table 'public.schedules' in the schema cache"

このエラーは、SupabaseのPostgREST（REST API）がテーブルをスキーマキャッシュから見つけられない場合に発生します。

### 解決方法

#### ステップ1: テーブルが作成されているか確認

SupabaseダッシュボードのSQL Editorで以下を実行：

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('schedules', 'slots', 'bookings');
```

3つのテーブル（`schedules`, `slots`, `bookings`）が表示されれば、テーブルは作成されています。

#### ステップ2: PostgRESTのスキーマキャッシュをリフレッシュ

SQL Editorで以下を実行：

```sql
NOTIFY pgrst, 'reload schema';
```

または、以下のクエリを実行してキャッシュを更新：

```sql
SELECT 1 FROM schedules LIMIT 1;
SELECT 1 FROM slots LIMIT 1;
SELECT 1 FROM bookings LIMIT 1;
```

#### ステップ3: Supabaseダッシュボードで確認

1. Supabaseダッシュボードの左メニューから「Table Editor」を開く
2. `schedules`, `slots`, `bookings` の3つのテーブルが表示されるか確認
3. 表示されない場合は、`setup-database.sql`を再実行

#### ステップ4: API設定の確認

1. Supabaseダッシュボードの「Settings」→「API」を開く
2. 「Project URL」と「anon public」キーが正しいか確認
3. `.env.local`の値と一致しているか確認

#### ステップ5: 開発サーバーの再起動

```bash
# 開発サーバーを停止（Ctrl+C）
# 再度起動
npm run dev
```

### それでも解決しない場合

1. **Supabaseプロジェクトを再作成**
   - 新しいプロジェクトを作成
   - `setup-database.sql`を実行
   - 新しい環境変数を`.env.local`に設定

2. **Supabaseサポートに問い合わせ**
   - [Supabase Discord](https://discord.supabase.com/)
   - [Supabase GitHub Discussions](https://github.com/supabase/supabase/discussions)

## エラー: "permission denied for table"

RLS（Row Level Security）が有効になっている可能性があります。

### 解決方法

SQL Editorで以下を実行：

```sql
ALTER TABLE schedules DISABLE ROW LEVEL SECURITY;
ALTER TABLE slots DISABLE ROW LEVEL SECURITY;
ALTER TABLE bookings DISABLE ROW LEVEL SECURITY;
```

## エラー: "relation does not exist"

テーブルが作成されていない可能性があります。

### 解決方法

1. `setup-database.sql`をSupabaseのSQL Editorで実行
2. エラーが出ないか確認
3. テーブルが作成されたか確認（`scripts/check-tables.sql`を実行）

## エラー: "duplicate key value violates unique constraint"

UNIQUE制約違反です。既に同じ値が存在しています。

### 解決方法

- スケジュールの`public_slug`や`admin_secret`が重複している可能性
- 予約の`slot_id`が重複している可能性（これは正常な動作 - 重複予約防止のため）

## その他のエラー

ブラウザのコンソール（F12）でエラーの詳細を確認してください。
