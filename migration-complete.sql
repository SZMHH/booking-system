-- 包括的マイグレーション: bookingsテーブルの全ての変更を適用
-- このファイルをSupabaseのSQL Editorで実行してください

-- ステップ1: 必要なカラムを追加（既に存在する場合はスキップされます）

-- participant_commentカラムを追加
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS participant_comment TEXT;

-- alternative_datesカラムを追加
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS alternative_dates TEXT[];

-- schedule_idカラムを追加（最初はNULLを許可）
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS schedule_id UUID;

-- ステップ2: slot_idをnullableに変更（「どの日程も不可」対応）
ALTER TABLE bookings ALTER COLUMN slot_id DROP NOT NULL;

-- ステップ3: 既存の予約データのschedule_idを設定
-- slot_idがある予約は、そのslotのschedule_idを設定
UPDATE bookings
SET schedule_id = slots.schedule_id
FROM slots
WHERE bookings.slot_id = slots.id
  AND bookings.schedule_id IS NULL;

-- ステップ4: slot_idがNULL（どの日程も不可）の予約は手動で設定が必要
-- 該当するデータがある場合は、以下のクエリで確認してください:
SELECT id, participant_name, created_at
FROM bookings
WHERE schedule_id IS NULL;

-- 該当データがあれば、以下のようなクエリで設定してください:
-- 1. まずスケジュールのIDを確認
-- SELECT id, title FROM schedules;
--
-- 2. 予約のschedule_idを設定
-- UPDATE bookings SET schedule_id = 'あなたのスケジュールID' WHERE id = '予約ID';

-- ステップ5: schedule_idカラムをNOT NULLに変更
-- 注意: ステップ4で全ての予約にschedule_idが設定されていることを確認してから実行してください
ALTER TABLE bookings ALTER COLUMN schedule_id SET NOT NULL;

-- ステップ6: 外部キー制約を追加（既に存在する場合はエラーになりますが、そのまま続行できます）
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'bookings_schedule_id_fkey'
    ) THEN
        ALTER TABLE bookings
        ADD CONSTRAINT bookings_schedule_id_fkey
        FOREIGN KEY (schedule_id)
        REFERENCES schedules(id)
        ON DELETE CASCADE;
    END IF;
END $$;

-- ステップ7: インデックスを追加（パフォーマンス向上）
CREATE INDEX IF NOT EXISTS idx_bookings_schedule_id ON bookings(schedule_id);

-- 完了！
-- 以下のクエリで確認できます:
SELECT
    id,
    schedule_id,
    slot_id,
    participant_name,
    participant_comment,
    alternative_dates,
    created_at
FROM bookings
LIMIT 5;
