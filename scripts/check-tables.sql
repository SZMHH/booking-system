-- テーブルが作成されているか確認するSQL
-- SupabaseのSQL Editorで実行してください

-- 1. テーブルの存在確認
SELECT 
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('schedules', 'slots', 'bookings')
ORDER BY table_name;

-- 2. テーブル構造の確認（schedules）
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'schedules'
ORDER BY ordinal_position;

-- 3. テーブル構造の確認（slots）
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'slots'
ORDER BY ordinal_position;

-- 4. テーブル構造の確認（bookings）
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'bookings'
ORDER BY ordinal_position;
