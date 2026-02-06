-- マイグレーション: alternative_datesをTEXT[]からJSONBに変更
-- このファイルをSupabaseのSQL Editorで実行してください

-- 既存の候補日データがある場合は、先に確認してください:
-- SELECT id, participant_name, alternative_dates FROM bookings WHERE slot_id IS NULL;

-- ステップ1: 古いカラムを削除して新しいJSONBカラムを追加
ALTER TABLE bookings DROP COLUMN IF EXISTS alternative_dates;
ALTER TABLE bookings ADD COLUMN alternative_dates JSONB;

-- 完了！
-- これで候補日が{start_at, end_at}の配列として保存されます
-- 例: [{"start_at": "2026-02-05T10:00", "end_at": "2026-02-05T11:00"}]

-- 注意: 既存のalternative_datesデータは削除されます
-- 既存データがある場合は、事前にバックアップを取ってください
