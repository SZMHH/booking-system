import { createClient, SupabaseClient } from '@supabase/supabase-js'

// ビルド時には環境変数がなくてもエラーにしない（実行時にAPIでチェック）
// ダミーのURLとキーを使用（実際の使用時には環境変数が設定されている必要がある）
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
  },
})
