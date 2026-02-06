-- schedulesテーブルに管理者情報カラムを追加
ALTER TABLE schedules ADD COLUMN admin_name TEXT;
ALTER TABLE schedules ADD COLUMN admin_organization TEXT;
