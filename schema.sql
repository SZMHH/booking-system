-- 調整さん風打合せ枠調整ツール DBスキーマ
-- Supabase PostgreSQL用

-- スケジュール（ホストが作成する予約枠セット）
CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT, -- 説明（任意）
  notification_email TEXT, -- 通知先メールアドレス（任意）
  public_slug TEXT NOT NULL UNIQUE, -- 公開URL用のスラッグ
  admin_secret TEXT NOT NULL UNIQUE, -- ホスト管理用のシークレット
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 予約枠（候補日時）
CREATE TABLE slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  start_at TIMESTAMPTZ NOT NULL, -- 開始時刻（Asia/Tokyo）
  end_at TIMESTAMPTZ NOT NULL, -- 終了時刻（Asia/Tokyo）
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(schedule_id, start_at) -- 同じスケジュール内で同じ開始時刻は1つだけ
);

-- 予約（参加者が確定した枠）
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES schedules(id) ON DELETE CASCADE, -- 所属するスケジュール
  slot_id UUID UNIQUE REFERENCES slots(id) ON DELETE CASCADE, -- UNIQUEで重複予約防止、NULLの場合は「どの日程も不可」
  participant_name TEXT NOT NULL,
  participant_comment TEXT, -- コメント（任意）
  alternative_dates JSONB, -- 候補日（slot_idがNULLの場合に使用、[{start_at, end_at}]形式）
  participant_token TEXT NOT NULL UNIQUE, -- 参加者識別用トークン
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ NULL -- キャンセル時刻（NULLなら有効）
);

-- インデックス（パフォーマンス向上）
CREATE INDEX idx_slots_schedule_id ON slots(schedule_id);
CREATE INDEX idx_slots_start_at ON slots(start_at);
CREATE INDEX idx_bookings_slot_id ON bookings(slot_id);
CREATE INDEX idx_bookings_participant_token ON bookings(participant_token);
CREATE INDEX idx_bookings_cancelled_at ON bookings(cancelled_at) WHERE cancelled_at IS NULL;

-- 更新時刻の自動更新トリガー
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_schedules_updated_at
  BEFORE UPDATE ON schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
