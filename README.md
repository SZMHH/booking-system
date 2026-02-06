# 打合せ枠調整ツール（調整さん風）

シンプルで確実に重複予約を防ぐ打合せ枠調整ツールのMVPです。

## 特徴

- ✅ ホストが複数の空き枠を登録し、公開URLを共有
- ✅ 参加者は公開URLから空き枠を見て、1枠を確定予約
- ✅ **重複予約防止**: DBレベルのユニーク制約で同時アクセスでも二重予約を防止
- ✅ 参加者同士の情報遮断（誰が何を予約したか見えない）
- ✅ 参加者が再訪時に自分の予約だけ確認可能（トークンベース）
- ✅ 予約キャンセル機能
- ✅ ホスト管理画面（枠の追加/削除、全予約一覧）

## 技術スタック

- **Next.js 16** (App Router) - React フレームワーク
- **TypeScript** - 型安全性
- **Tailwind CSS** - スタイリング
- **Supabase** (PostgreSQL) - バックエンド・データベース
  - 無料枠あり（500MB DB、2GB 転送/月）
  - PostgreSQLの堅牢なトランザクション・ユニーク制約で重複予約防止

### なぜSupabaseを選んだか

1. **重複予約防止の堅牢性**: PostgreSQLのUNIQUE制約により、同時アクセスでも1つの予約のみ成功
2. **無料枠が充実**: MVP運用に十分な無料枠
3. **実装が早い**: 認証不要でシンプルなAPI実装が可能
4. **デプロイが簡単**: Vercelとの連携が容易

## データベーススキーマ

```sql
-- スケジュール（ホストが作成する予約枠セット）
schedules (
  id UUID PRIMARY KEY,
  title TEXT,
  public_slug TEXT UNIQUE,      -- 公開URL用
  admin_secret TEXT UNIQUE,      -- ホスト管理用
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

-- 予約枠（候補日時）
slots (
  id UUID PRIMARY KEY,
  schedule_id UUID REFERENCES schedules(id),
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  UNIQUE(schedule_id, start_at)
)

-- 予約（参加者が確定した枠）
bookings (
  id UUID PRIMARY KEY,
  slot_id UUID UNIQUE REFERENCES slots(id),  -- UNIQUEで重複予約防止
  participant_name TEXT,
  participant_token TEXT UNIQUE,             -- 参加者識別用
  created_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ NULL
)
```

## 重複予約防止の実装

### 1. DBレベルのユニーク制約

```sql
-- bookings.slot_idにUNIQUE制約を設定
-- これにより、同じslot_idの予約は1つだけ存在可能
ALTER TABLE bookings ADD CONSTRAINT bookings_slot_id_unique UNIQUE (slot_id);
```

### 2. API実装（`app/api/bookings/route.ts`）

```typescript
// 1. 既存予約の確認
const { data: existingBooking } = await supabase
  .from('bookings')
  .select('id')
  .eq('slot_id', slot_id)
  .is('cancelled_at', null)
  .maybeSingle()

if (existingBooking) {
  return NextResponse.json({ error: '既に予約されています' }, { status: 409 })
}

// 2. 予約を挿入（UNIQUE制約で二重予約を防ぐ）
const { data: booking, error } = await supabase
  .from('bookings')
  .insert({ slot_id, participant_name, participant_token })
  .select()
  .single()

// 3. UNIQUE制約違反（同時予約の競合）をハンドリング
if (error?.code === '23505') {
  return NextResponse.json({ error: '既に予約されています' }, { status: 409 })
}
```

**動作原理**:
- 複数のユーザーが同時に同じ枠を予約しようとした場合、DBのUNIQUE制約により1つだけ成功
- 他のリクエストは`23505`エラー（UNIQUE制約違反）となり、409エラーを返す
- これにより、アプリケーションレベルでのロック処理が不要

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Supabaseプロジェクトの作成

1. [Supabase](https://supabase.com) でアカウント作成・ログイン
2. 「New Project」でプロジェクト作成
3. プロジェクトの設定から以下を取得:
   - Project URL
   - Anon key

### 3. データベーススキーマの適用

1. Supabaseダッシュボードの「SQL Editor」を開く
2. `schema.sql` の内容をコピー＆ペースト
3. 「Run」をクリックして実行

### 4. 環境変数の設定

`.env.local` ファイルを作成:

```bash
cp .env.local.example .env.local
```

`.env.local` を編集:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. ローカル開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開く

## 使い方

### ホスト側

1. ホームページ（`/`）でスケジュールを作成
   - タイトルを入力
   - 複数の予約枠（開始時刻・終了時刻）を追加
2. 作成後、管理画面に自動遷移
   - 公開URLが表示される（例: `/s/abc123xyz456`）
   - このURLを参加者に共有
3. 管理画面（`/admin/[admin_secret]`）で:
   - 枠の追加・削除
   - 全予約の一覧確認

### 参加者側

1. ホストから共有された公開URL（`/s/[slug]`）にアクセス
2. 空き枠一覧から希望の枠を選択
3. 名前を入力して予約確定
4. 確定後、予約日時が表示される（メモ推奨）
5. 再訪時は自分の予約だけ確認可能（ブラウザのlocalStorageにトークン保存）
6. 必要に応じてキャンセル可能

## API仕様

### スケジュール作成

```http
POST /api/schedules
Content-Type: application/json

{
  "title": "2025年2月 1on1面談",
  "slots": [
    { "start_at": "2025-02-10T10:00:00+09:00", "end_at": "2025-02-10T11:00:00+09:00" },
    { "start_at": "2025-02-10T14:00:00+09:00", "end_at": "2025-02-10T15:00:00+09:00" }
  ]
}
```

### 空き枠一覧取得

```http
GET /api/schedules/[slug]
```

### 予約確定

```http
POST /api/bookings
Content-Type: application/json

{
  "slot_id": "uuid",
  "participant_name": "山田太郎"
}
```

### 自分の予約取得

```http
GET /api/bookings/my?token=[participant_token]
```

### 予約キャンセル

```http
POST /api/bookings/[id]/cancel?token=[participant_token]
```

### ホスト管理データ取得

```http
GET /api/admin/[admin_secret]
```

### 枠の追加

```http
POST /api/admin/[admin_secret]/slots
Content-Type: application/json

{
  "start_at": "2025-02-10T10:00:00+09:00",
  "end_at": "2025-02-10T11:00:00+09:00"
}
```

### 枠の削除

```http
DELETE /api/admin/[admin_secret]/slots?slot_id=[slot_id]
```

## デプロイ

### Vercelへのデプロイ（推奨）

1. [Vercel](https://vercel.com) でアカウント作成・ログイン
2. 「Add New Project」をクリック
3. GitHubリポジトリをインポート（またはGitHub CLIでデプロイ）
4. 環境変数を設定:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. 「Deploy」をクリック

### 手動デプロイ

```bash
# ビルド
npm run build

# 本番サーバー起動
npm start
```

## ルーティング

- `/` - ホーム（スケジュール作成）
- `/s/[slug]` - 参加者向け空き枠一覧
- `/admin/[admin_secret]` - ホスト管理画面

## セキュリティ考慮事項

- ✅ 参加者はトークンベースで自分の予約のみ確認可能
- ✅ ホスト管理は`admin_secret`で保護（推測困難なランダム文字列）
- ✅ 予約キャンセルはトークンで本人確認
- ✅ 参加者同士の情報は完全に遮断（一覧に予約数等も表示しない）

## 今後の拡張案（WON'T要件外）

- Googleカレンダー連携
- Zoom/Meet連携
- メール通知
- 決済機能
- 複雑な認証（現状はシンプルなトークンベース）

## ライセンス

MIT
