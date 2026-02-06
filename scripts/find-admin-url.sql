-- 管理画面URLを確認するSQL
-- SupabaseのSQL Editorで実行してください

-- スケジュール一覧と管理用シークレットを取得
SELECT 
  id,
  title,
  public_slug,
  admin_secret,
  created_at,
  -- 管理画面URL（ローカル開発環境）
  'http://localhost:3000/admin/' || admin_secret AS admin_url_local,
  -- 管理画面URL（本番環境の場合は実際のURLに置き換えてください）
  'https://your-domain.com/admin/' || admin_secret AS admin_url_prod
FROM schedules
ORDER BY created_at DESC;
