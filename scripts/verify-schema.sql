-- スキーマが正しく適用されているか確認するSQL
-- SupabaseのSQL Editorで実行して、テーブルが作成されているか確認してください

-- テーブルの存在確認
SELECT 
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('schedules', 'slots', 'bookings')
ORDER BY table_name;

-- 外部キー制約の確認
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name IN ('slots', 'bookings');

-- UNIQUE制約の確認（重複予約防止のため重要）
SELECT
  tc.table_name,
  kcu.column_name,
  tc.constraint_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
WHERE tc.constraint_type = 'UNIQUE'
  AND tc.table_name IN ('schedules', 'slots', 'bookings')
ORDER BY tc.table_name, kcu.column_name;
