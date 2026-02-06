# 実装詳細

## 1. MVPの推奨構成

### 技術スタック: Next.js + Supabase

**選定理由**:
1. **重複予約防止の堅牢性**: PostgreSQLのUNIQUE制約により、同時アクセスでも1つの予約のみ成功
2. **無料枠が充実**: Supabase無料枠（500MB DB、2GB転送/月）でMVP運用に十分
3. **実装が早い**: 認証不要でシンプルなAPI実装が可能
4. **デプロイが簡単**: Vercelとの連携が容易（無料枠あり）

## 2. DBスキーマ

詳細は `schema.sql` を参照。

### 主要テーブル

- **schedules**: スケジュール（ホストが作成）
- **slots**: 予約枠（候補日時）
- **bookings**: 予約（参加者が確定）

### 重複予約防止の仕組み

```sql
-- bookings.slot_idにUNIQUE制約
slot_id UUID NOT NULL UNIQUE REFERENCES slots(id)
```

これにより、同じ`slot_id`の予約は1つだけ存在可能。

## 3. API仕様

### スケジュール作成
- `POST /api/schedules`
- リクエスト: `{ title, slots: [{ start_at, end_at }] }`
- レスポンス: `{ schedule: { id, title, public_slug, admin_secret } }`

### 空き枠一覧取得
- `GET /api/schedules/[slug]`
- レスポンス: `{ schedule: { id, title }, slots: [{ id, start_at, end_at }] }`
- **重要**: 予約済み枠は除外される

### 予約確定
- `POST /api/bookings`
- リクエスト: `{ slot_id, participant_name }`
- レスポンス: `{ booking: { id, slot_id, participant_name, participant_token, start_at, end_at } }`

### 自分の予約取得
- `GET /api/bookings/my?token=[token]`
- レスポンス: `{ booking: { id, slot_id, participant_name, start_at, end_at, schedule_title } }`

### 予約キャンセル
- `POST /api/bookings/[id]/cancel?token=[token]`
- レスポンス: `{ success: true }`

### ホスト管理データ取得
- `GET /api/admin/[admin_secret]`
- レスポンス: `{ schedule: {...}, slots: [{ id, start_at, end_at, booking: {...} }] }`

### 枠の追加
- `POST /api/admin/[admin_secret]/slots`
- リクエスト: `{ start_at, end_at }`

### 枠の削除
- `DELETE /api/admin/[admin_secret]/slots?slot_id=[id]`

## 4. 二重予約防止の実装

### 実装場所: `app/api/bookings/route.ts`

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
- アプリケーションレベルでのロック処理が不要

## 5. 主要ページのコード

### ホームページ (`app/page.tsx`)
- スケジュール作成フォーム
- タイトル入力
- 複数枠の追加・削除

### 参加者向けページ (`app/s/[slug]/page.tsx`)
- 空き枠一覧表示
- 予約フォーム（名前入力）
- 自分の予約表示（トークンベース）
- キャンセル機能

### ホスト管理ページ (`app/admin/[secret]/page.tsx`)
- 公開URL表示・コピー
- 枠の追加・削除
- 全予約一覧（予約者名・予約日時）

## 6. ローカル起動手順

```bash
# 1. 依存関係のインストール
npm install

# 2. 環境変数の設定
cp .env.local.example .env.local
# .env.localを編集してSupabaseのURLとキーを設定

# 3. Supabaseでスキーマを適用
# SupabaseダッシュボードのSQL Editorでschema.sqlを実行

# 4. 開発サーバー起動
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開く

## 7. デプロイ手順

詳細は `DEPLOY.md` を参照。

### Vercelへのデプロイ（推奨）

1. GitHubリポジトリにプッシュ
2. Vercelでプロジェクト作成
3. 環境変数を設定:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. デプロイ

### Supabaseの設定

- RLS（Row Level Security）を無効化するか、適切なポリシーを設定
- 詳細は `DEPLOY.md` を参照

## セキュリティ考慮事項

- ✅ 参加者はトークンベースで自分の予約のみ確認可能
- ✅ ホスト管理は`admin_secret`で保護（推測困難なランダム文字列）
- ✅ 予約キャンセルはトークンで本人確認
- ✅ 参加者同士の情報は完全に遮断（一覧に予約数等も表示しない）
- ✅ DBレベルのUNIQUE制約で重複予約を防止

## タイムゾーン処理

- すべての日時は`Asia/Tokyo`で処理
- `Intl.DateTimeFormat`を使用して正確なタイムゾーン変換
- 表示は日本語形式（例: `2025年02月10日 10:00`）
