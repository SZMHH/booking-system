-- マイグレーション: schedulesテーブルにnotification_emailカラムを追加
-- このファイルをSupabaseのSQL Editorで実行してください

-- notification_emailカラムを追加（任意項目）
ALTER TABLE schedules ADD COLUMN IF NOT EXISTS notification_email TEXT;

-- 完了！
-- スケジュール作成時にメールアドレスを入力すると、予約時に通知が送られます
