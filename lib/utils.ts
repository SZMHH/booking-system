import { nanoid } from 'nanoid'

// スラッグ生成（URL-safeなランダム文字列）
export function generateSlug(): string {
  return nanoid(12) // 12文字のランダム文字列
}

// シークレット生成（管理用）
export function generateSecret(): string {
  return nanoid(24) // 24文字のランダム文字列
}

// 参加者トークン生成
export function generateParticipantToken(): string {
  return nanoid(32) // 32文字のランダム文字列
}

// 日時フォーマット（Asia/Tokyo）
export function formatDateTime(dateString: string): string {
  const date = new Date(dateString)
  const formatter = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  const parts = formatter.formatToParts(date)
  const year = parts.find(p => p.type === 'year')?.value
  const month = parts.find(p => p.type === 'month')?.value
  const day = parts.find(p => p.type === 'day')?.value
  const weekday = parts.find(p => p.type === 'weekday')?.value
  const hour = parts.find(p => p.type === 'hour')?.value
  const minute = parts.find(p => p.type === 'minute')?.value

  return `${year}年${month}月${day}日(${weekday}) ${hour}:${minute}`
}

// 日付フォーマット
export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  const formatter = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  })

  const parts = formatter.formatToParts(date)
  const year = parts.find(p => p.type === 'year')?.value
  const month = parts.find(p => p.type === 'month')?.value
  const day = parts.find(p => p.type === 'day')?.value
  const weekday = parts.find(p => p.type === 'weekday')?.value

  return `${year}年${month}月${day}日(${weekday})`
}

// 時刻フォーマット
export function formatTime(dateString: string): string {
  const date = new Date(dateString)
  const formatter = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
  })
  
  const parts = formatter.formatToParts(date)
  const hour = parts.find(p => p.type === 'hour')?.value
  const minute = parts.find(p => p.type === 'minute')?.value
  
  return `${hour}:${minute}`
}

// 日時範囲フォーマット
export function formatDateTimeRange(startAt: string, endAt: string): string {
  const start = formatDateTime(startAt)
  const end = formatTime(endAt)
  return `${start} 〜 ${end}`
}

// datetime-local inputの値を日本時間のISO 8601形式に変換
// 例: "2026-02-05T10:00" → "2026-02-05T10:00:00+09:00"
export function toJSTISOString(localDateTimeString: string): string {
  if (!localDateTimeString) return localDateTimeString
  // 秒が含まれていない場合は追加し、JSTのタイムゾーンオフセット (+09:00) を付加
  return `${localDateTimeString}:00+09:00`
}
