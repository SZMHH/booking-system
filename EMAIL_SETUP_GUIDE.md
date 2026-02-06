# メール通知機能 セットアップガイド

このガイドでは、予約時にメール通知を受け取るための設定方法を説明します。

## 📋 必要な手順の概要

1. Resendアカウントの作成
2. API キーの取得
3. 環境変数の設定
4. データベースのマイグレーション
5. 送信元メールアドレスの設定（オプション）
6. 動作確認

---

## 1. Resendアカウントの作成

### ステップ1: アカウント登録

1. **Resend公式サイトにアクセス**:
   - URL: https://resend.com/signup

2. **Sign Up**:
   - メールアドレスを入力
   - パスワードを設定
   - アカウントを作成

3. **メール認証**:
   - 登録したメールアドレスに確認メールが届きます
   - メール内のリンクをクリックして認証

### 無料プラン
- **月3,000通まで無料**
- クレジットカード不要
- 開発・テスト用途には十分

---

## 2. API キーの取得

### ステップ2: API キーを発行

1. **Resendダッシュボードにログイン**:
   - URL: https://resend.com/login

2. **API Keysページに移動**:
   - 左メニューから「API Keys」をクリック
   - または直接アクセス: https://resend.com/api-keys

3. **新しいAPI キーを作成**:
   - 「Create API Key」ボタンをクリック
   - 名前を入力（例: `booking-app-production`）
   - **Permission**: 「Sending access」を選択
   - 「Create」をクリック

4. **API キーをコピー**:
   - ⚠️ **重要**: API キーは一度しか表示されません
   - 必ずコピーして安全な場所に保存してください
   - 形式: `re_xxxxxxxxxxxxxxxxxxxxxxxxxx`

---

## 3. 環境変数の設定

### ステップ3: .env.localファイルを作成/更新

1. **プロジェクトルートで`.env.local`ファイルを開く**:
   ```bash
   cd /Users/Coding/Cursor/booking-app
   ```

2. **以下の環境変数を追加**:
   ```bash
   # Resend API キー（必須）
   RESEND_API_KEY=re_your_api_key_here

   # 送信元メールアドレス（任意、デフォルトは onboarding@resend.dev）
   RESEND_FROM_EMAIL=notifications@yourdomain.com

   # アプリケーションURL（管理画面リンク用）
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. **設定例**:
   ```bash
   # 開発環境の例
   RESEND_API_KEY=re_AbCdEfGhIjKlMnOpQrStUvWxYz123456
   RESEND_FROM_EMAIL=onboarding@resend.dev
   NEXT_PUBLIC_APP_URL=http://localhost:3000

   # 本番環境の例
   RESEND_API_KEY=re_YourProductionAPIKey123456789
   RESEND_FROM_EMAIL=notifications@yourdomain.com
   NEXT_PUBLIC_APP_URL=https://yourdomain.com
   ```

### 環境変数の説明

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `RESEND_API_KEY` | ✅ 必須 | Resendから取得したAPI キー |
| `RESEND_FROM_EMAIL` | ⭕ 任意 | 送信元メールアドレス（デフォルト: `onboarding@resend.dev`） |
| `NEXT_PUBLIC_APP_URL` | ⭕ 任意 | アプリのベースURL（管理画面リンク用、デフォルト: `http://localhost:3000`） |

---

## 4. データベースのマイグレーション

### ステップ4: データベースに通知用カラムを追加

1. **Supabaseダッシュボードにアクセス**:
   - プロジェクトのダッシュボードを開く

2. **SQL Editorに移動**:
   - 左メニューから「SQL Editor」をクリック

3. **マイグレーションSQLを実行**:
   ```sql
   -- schedulesテーブルにnotification_emailカラムを追加
   ALTER TABLE schedules ADD COLUMN IF NOT EXISTS notification_email TEXT;
   ```

4. **「Run」ボタンをクリック**して実行

5. **確認**:
   ```sql
   -- カラムが追加されたことを確認
   SELECT column_name, data_type
   FROM information_schema.columns
   WHERE table_name = 'schedules';
   ```

---

## 5. 送信元メールアドレスの設定（オプション）

デフォルトでは`onboarding@resend.dev`から送信されますが、独自ドメインを使用する場合は以下の手順を実行してください。

### ステップ5-1: ドメインを追加

1. **Resendダッシュボードの「Domains」に移動**:
   - URL: https://resend.com/domains

2. **「Add Domain」をクリック**

3. **ドメインを入力**:
   - 例: `yourdomain.com`
   - 「Add」をクリック

### ステップ5-2: DNS レコードを設定

1. **表示されるDNSレコードをコピー**:
   - SPF レコード
   - DKIM レコード
   - DMARC レコード（オプション）

2. **ドメインのDNS設定画面を開く**:
   - ドメイン registrar（お名前.com、Google Domains等）の管理画面

3. **DNS レコードを追加**:
   - Resendが表示する各レコードを追加

4. **認証を待つ**:
   - DNS の伝播には数分〜24時間かかる場合があります
   - Resendダッシュボードで認証状態を確認

5. **`.env.local`を更新**:
   ```bash
   RESEND_FROM_EMAIL=notifications@yourdomain.com
   ```

---

## 6. 動作確認

### ステップ6: 開発サーバーを再起動

```bash
cd /Users/Coding/Cursor/booking-app
npm run dev
```

### テスト手順

1. **スケジュールを作成**:
   - `http://localhost:3000` にアクセス
   - タイトル、説明、**通知先メールアドレス**を入力
   - 候補日を追加
   - 「スケジュールを作成」をクリック

2. **参加者として予約**:
   - 作成したスケジュールの参加者URLにアクセス
   - 候補日を選択して予約を確定

3. **メールを確認**:
   - 設定した通知先メールアドレスに通知メールが届くことを確認
   - 件名: `【予約確定】〇〇さんが予約しました - スケジュールタイトル`

4. **「どの日程も不可」のテスト**:
   - 「どの日程も不可」を選択
   - 候補日を3つ入力して送信
   - メールを確認
   - 件名: `【どの日程も不可】〇〇さんから候補日が送信されました - スケジュールタイトル`

---

## 📧 通知メールの内容

### 通常の予約確定時

- **件名**: `【予約確定】{参加者名}さんが予約しました - {スケジュールタイトル}`
- **内容**:
  - 参加者名
  - 確定した日時
  - コメント（入力されている場合）
  - 管理画面へのリンク

### 「どの日程も不可」の場合

- **件名**: `【どの日程も不可】{参加者名}さんから候補日が送信されました - {スケジュールタイトル}`
- **内容**:
  - 参加者名
  - 希望候補日（3つ）
  - コメント（入力されている場合）
  - 管理画面へのリンク

---

## 🔧 トラブルシューティング

### メールが届かない場合

1. **環境変数を確認**:
   ```bash
   # .env.localファイルを確認
   cat .env.local | grep RESEND
   ```

2. **開発サーバーを再起動**:
   ```bash
   # サーバーを停止 (Ctrl+C)
   # 再起動
   npm run dev
   ```

3. **Resend ダッシュボードでログを確認**:
   - URL: https://resend.com/emails
   - 送信履歴とエラーログを確認

4. **API キーの権限を確認**:
   - 「Sending access」権限があるか確認

5. **迷惑メールフォルダを確認**:
   - 通知メールが迷惑メールに振り分けられていないか確認

### よくあるエラー

**エラー: "Missing API key"**
- `.env.local`に`RESEND_API_KEY`が設定されているか確認
- サーバーを再起動

**エラー: "Invalid API key"**
- API キーが正しいか確認
- 余分なスペースや改行がないか確認

**エラー: "Domain not verified"**
- 独自ドメインを使用する場合、DNS レコードが正しく設定されているか確認
- または`RESEND_FROM_EMAIL`を`onboarding@resend.dev`に変更

---

## 📚 参考リンク

- **Resend 公式ドキュメント**: https://resend.com/docs
- **Resend API リファレンス**: https://resend.com/docs/api-reference/introduction
- **Resend ダッシュボード**: https://resend.com/home
- **Resend 無料プラン**: https://resend.com/pricing

---

## ✅ 完了

これで、参加者が予約を確定する度にメール通知を受け取ることができます！

何か問題があれば、上記のトラブルシューティングセクションを参照してください。
