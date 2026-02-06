-- 既存のschedulesテーブルにdescriptionカラムを追加するSQL
-- SupabaseのSQL Editorで実行してください

-- descriptionカラムを追加（既に存在する場合はエラーにならない）
ALTER TABLE schedules 
ADD COLUMN IF NOT EXISTS description TEXT;

-- 既存のレコードのdescriptionがNULLの場合は空文字列に設定（オプション）
-- UPDATE schedules SET description = '' WHERE description IS NULL;
