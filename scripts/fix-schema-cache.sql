-- PostgRESTのスキーマキャッシュをリフレッシュするSQL
-- SupabaseのSQL Editorで実行してください

-- 方法1: NOTIFYを使用してPostgRESTにスキーマ変更を通知
NOTIFY pgrst, 'reload schema';

-- 方法2: テーブルにアクセスしてキャッシュを更新（代替方法）
-- 以下のクエリを実行すると、PostgRESTが自動的にスキーマを再読み込みします
SELECT 1 FROM schedules LIMIT 1;
SELECT 1 FROM slots LIMIT 1;
SELECT 1 FROM bookings LIMIT 1;
