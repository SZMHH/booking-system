#!/usr/bin/env node
/**
 * 環境変数の設定状況を確認するスクリプト
 * 実行: npx tsx scripts/check-env.ts
 */

import { config } from 'dotenv'
import { resolve } from 'path'

// .env.localファイルを読み込む
config({ path: resolve(process.cwd(), '.env.local') })

const requiredEnvVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
]

function checkEnvVars() {
  console.log('🔍 環境変数の確認中...\n')

  const missing: string[] = []
  const present: string[] = []

  requiredEnvVars.forEach((varName) => {
    const value = process.env[varName]
    if (!value || value.trim() === '') {
      missing.push(varName)
      console.log(`❌ ${varName}: 未設定`)
    } else {
      present.push(varName)
      // 値の一部だけ表示（セキュリティのため）
      const displayValue =
        value.length > 20 ? `${value.substring(0, 20)}...` : value
      console.log(`✅ ${varName}: ${displayValue}`)
    }
  })

  console.log('')

  if (missing.length > 0) {
    console.log('⚠️  以下の環境変数が設定されていません:')
    missing.forEach((varName) => {
      console.log(`   - ${varName}`)
    })
    console.log('\n📝 設定方法:')
    console.log('   1. .env.local ファイルを作成')
    console.log('   2. 以下の形式で環境変数を設定:')
    console.log('      NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co')
    console.log('      NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...')
    console.log('\n詳細は scripts/setup-supabase.md を参照してください。')
    process.exit(1)
  } else {
    console.log('✅ すべての環境変数が設定されています！')
    console.log('\n次のステップ:')
    console.log('  1. Supabaseダッシュボードでスキーマを適用 (schema.sql)')
    console.log('  2. npm run dev で開発サーバーを起動')
    process.exit(0)
  }
}

checkEnvVars()
