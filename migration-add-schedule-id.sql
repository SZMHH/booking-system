-- マイグレーション: bookingsテーブルにschedule_idカラムを追加
-- このファイルをSupabaseのSQL Editorで実行してください

-- ステップ1: schedule_idカラムを追加（最初はNULLを許可）
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS schedule_id UUID;

-- ステップ2: 既存の予約データのschedule_idを設定
-- slot_idがある予約は、そのslotのschedule_idを設定
UPDATE bookings
SET schedule_id = slots.schedule_id
FROM slots
WHERE bookings.slot_id = slots.id
  AND bookings.schedule_id IS NULL;

-- ステップ3: slot_idがNULL（どの日程も不可）の予約は手動で設定が必要
-- 該当するデータがある場合は、以下のクエリで確認してください:
-- SELECT id, participant_name, created_at FROM bookings WHERE schedule_id IS NULL;
--
-- 該当データがあれば、以下のようなクエリで設定してください:
-- UPDATE bookings SET schedule_id = 'あなたのスケジュールID' WHERE id = '予約ID';

-- ステップ4: schedule_idカラムをNOT NULLに変更
ALTER TABLE bookings ALTER COLUMN schedule_id SET NOT NULL;

-- ステップ5: 外部キー制約を追加
ALTER TABLE bookings
ADD CONSTRAINT bookings_schedule_id_fkey
FOREIGN KEY (schedule_id)
REFERENCES schedules(id)
ON DELETE CASCADE;

-- ステップ6: インデックスを追加（パフォーマンス向上）
CREATE INDEX IF NOT EXISTS idx_bookings_schedule_id ON bookings(schedule_id);

-- 完了！
-- 以下のクエリで確認できます:
-- SELECT * FROM bookings WHERE schedule_id IS NOT NULL LIMIT 5;
