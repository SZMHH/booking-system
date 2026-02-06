# クイックスタートガイド

## 5分で始める

### ⚠️ 重要: Supabaseプロジェクトの作成について

**Supabaseプロジェクトの作成は、あなた自身が手動で行う必要があります。**

理由:
- Supabaseは外部サービスで、アカウント作成・ログインが必要
- プロジェクトURLとAPIキーはあなた固有のもの
- データベースへのアクセス権限が必要

詳細な手順は [`scripts/setup-supabase.md`](scripts/setup-supabase.md) を参照してください。

### 1. Supabaseプロジェクトの作成（2分）

1. [Supabase](https://supabase.com) にアクセスしてアカウント作成・ログイン
2. 「New Project」をクリック
3. プロジェクト名を入力（例: `booking-app`）
4. データベースパスワードを設定
5. リージョンを選択（例: `Northeast Asia (Tokyo)`）
6. 「Create new project」をクリック

### 2. データベーススキーマの適用（1分）

1. Supabaseダッシュボードの左メニューから「SQL Editor」をクリック
2. 「New query」をクリック
3. `schema.sql` の内容をコピー＆ペースト
4. 「Run」をクリック
5. 「Success. No rows returned」と表示されれば成功

### 3. 環境変数の取得（1分）

1. Supabaseダッシュボードの左メニューから「Settings」→「API」をクリック
2. 以下の値をコピー:
   - **Project URL**（例: `https://xxxxx.supabase.co`）
   - **anon public** キー（`eyJ...`で始まる長い文字列）

### 4. ローカル環境のセットアップ（1分）

```bash
cd booking-app
npm install
cp .env.local.example .env.local
```

`.env.local` を編集:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 5. 起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開く

## 動作確認

### 1. スケジュール作成

1. ホームページでタイトルを入力（例: `2025年2月 1on1面談`）
2. 「+ 枠を追加」で複数の予約枠を追加
3. 各枠の開始時刻・終了時刻を入力
4. 「スケジュールを作成」をクリック

### 2. 公開URLの確認

- 管理画面に自動遷移
- 「公開URL」が表示される（例: `/s/abc123xyz456`）
- 「コピー」ボタンでURLをコピー

### 3. 予約のテスト

1. 別のブラウザ（またはシークレットモード）で公開URLにアクセス
2. 空き枠一覧から1つ選択
3. 「予約する」をクリック
4. 名前を入力して「確定」をクリック
5. 予約確定メッセージが表示される

### 4. 重複予約防止のテスト

1. 同じ公開URLを2つのブラウザで開く
2. 両方で同じ枠を選択
3. ほぼ同時に「確定」をクリック
4. 1つだけ成功し、もう1つは「既に予約されています」と表示される

## トラブルシューティング

### エラー: "Supabase環境変数が設定されていません"

- `.env.local` ファイルが正しく作成されているか確認
- 環境変数の値が正しいか確認（コピー時に余分なスペースが入っていないか）
- 開発サーバーを再起動（`Ctrl+C`で停止してから `npm run dev`）

### エラー: "スケジュールが見つかりません"

- Supabaseでスキーマが正しく適用されているか確認
- SQL Editorで以下を実行して確認:
  ```sql
  SELECT * FROM schedules;
  ```

### エラー: "枠の取得に失敗しました"

- Supabaseの外部キーリレーションが正しく設定されているか確認
- SQL Editorで以下を実行して確認:
  ```sql
  SELECT * FROM slots;
  SELECT * FROM bookings;
  ```

### 予約が重複してしまう

- `bookings`テーブルの`slot_id`にUNIQUE制約が設定されているか確認
- SQL Editorで以下を実行:
  ```sql
  SELECT constraint_name, constraint_type 
  FROM information_schema.table_constraints 
  WHERE table_name = 'bookings' AND constraint_type = 'UNIQUE';
  ```
- UNIQUE制約がない場合は、`schema.sql`を再実行

## 次のステップ

- [README.md](README.md) - 詳細なドキュメント
- [DEPLOY.md](DEPLOY.md) - デプロイ手順
- [IMPLEMENTATION.md](IMPLEMENTATION.md) - 実装詳細
