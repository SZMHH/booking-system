'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { formatDateTimeRange, toJSTISOString } from '@/lib/utils'

interface Slot {
  id: string
  start_at: string
  end_at: string
  booking: {
    id: string
    participant_name: string
    participant_organization: string
    created_at: string
  } | null
}

interface Schedule {
  id: string
  title: string
  description: string | null
  public_slug: string
  created_at: string
}

interface AlternativeBooking {
  id: string
  participant_name: string
  participant_organization: string | null
  participant_comment: string | null
  alternative_dates: string[] | null
  created_at: string
}

export default function AdminPage() {
  const params = useParams()
  const secret = params.secret as string

  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [alternativeBookings, setAlternativeBookings] = useState<AlternativeBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [newSlotDate, setNewSlotDate] = useState('')
  const [newSlotStartHour, setNewSlotStartHour] = useState('')
  const [newSlotStartMinute, setNewSlotStartMinute] = useState('')
  const [newSlotEndHour, setNewSlotEndHour] = useState('')
  const [newSlotEndMinute, setNewSlotEndMinute] = useState('')
  const [addingSlot, setAddingSlot] = useState(false)

  const fetchData = async () => {
    try {
      const response = await fetch(`/api/admin/${secret}`)
      const data = await response.json()

      if (!response.ok) {
        const errorMessage = data.error || 'スケジュールが見つかりません'
        const details = data.details ? ` (詳細: ${data.details})` : ''
        throw new Error(errorMessage + details)
      }

      console.log('Admin data:', data)
      console.log('Alternative bookings:', data.alternative_bookings)
      setSchedule(data.schedule)
      setSlots(data.slots || [])
      setAlternativeBookings(data.alternative_bookings || [])
    } catch (err: any) {
      console.error('データ取得エラー:', err)
      setError(err.message || 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (secret) {
      fetchData()
    }
  }, [secret])

  const handleAddSlot = async () => {
    if (!newSlotDate || !newSlotStartHour || !newSlotStartMinute || !newSlotEndHour || !newSlotEndMinute) {
      alert('日付と時刻を入力してください')
      return
    }

    setAddingSlot(true)
    try {
      const response = await fetch(`/api/admin/${secret}/slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_at: toJSTISOString(`${newSlotDate}T${newSlotStartHour.padStart(2, '0')}:${newSlotStartMinute}`),
          end_at: toJSTISOString(`${newSlotDate}T${newSlotEndHour.padStart(2, '0')}:${newSlotEndMinute}`),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '枠の追加に失敗しました')
      }

      setNewSlotDate('')
      setNewSlotStartHour('')
      setNewSlotStartMinute('')
      setNewSlotEndHour('')
      setNewSlotEndMinute('')
      await fetchData()
      alert('枠を追加しました')
    } catch (err: any) {
      alert(err.message || '枠の追加に失敗しました')
    } finally {
      setAddingSlot(false)
    }
  }

  const handleDeleteSlot = async (slotId: string) => {
    if (!confirm('この枠を削除しますか？予約がある場合は予約も削除されます。')) {
      return
    }

    try {
      const response = await fetch(
        `/api/admin/${secret}/slots?slot_id=${slotId}`,
        { method: 'DELETE' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '枠の削除に失敗しました')
      }

      await fetchData()
      alert('枠を削除しました')
    } catch (err: any) {
      alert(err.message || '枠の削除に失敗しました')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('コピーしました')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">読み込み中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-6 max-w-md">
          <div className="text-red-600 mb-4">{error}</div>
        </div>
      </div>
    )
  }

  const publicUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/s/${schedule?.public_slug}`
    : ''
  
  const adminUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/admin/${secret}`
    : ''

  // 予約済みの枠を抽出
  const bookedSlots = slots.filter(slot => slot.booking !== null)
  const availableSlots = slots.filter(slot => slot.booking === null)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          管理画面
        </h1>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">スケジュール情報</h2>
          <div className="space-y-4">
            <p>
              <span className="font-medium">タイトル:</span> {schedule?.title}
            </p>
            {schedule?.description && (
              <div>
                <span className="font-medium">説明:</span>
                <p className="mt-1 text-gray-700 whitespace-pre-wrap">{schedule.description}</p>
              </div>
            )}
            <div>
              <span className="font-medium">参加者向け公開URL:</span>
              <div className="flex gap-2 items-center mt-1">
                <code className="bg-gray-100 px-3 py-1 rounded text-sm flex-1 break-all">
                  {publicUrl}
                </code>
                <button
                  onClick={() => copyToClipboard(publicUrl)}
                  className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700 whitespace-nowrap"
                >
                  コピー
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">このURLを参加者に共有してください</p>
            </div>
            <div>
              <span className="font-medium">管理者用URL:</span>
              <div className="flex gap-2 items-center mt-1">
                <code className="bg-yellow-50 border border-yellow-200 px-3 py-1 rounded text-sm flex-1 break-all">
                  {adminUrl}
                </code>
                <button
                  onClick={() => copyToClipboard(adminUrl)}
                  className="bg-yellow-600 text-white px-4 py-1 rounded text-sm hover:bg-yellow-700 whitespace-nowrap"
                >
                  コピー
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">このURLで予約状況を確認・管理できます（ブックマーク推奨）</p>
            </div>
          </div>
        </div>

        {/* どの日程も不可の予約一覧 */}
        {alternativeBookings.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-orange-700">
              どの日程も不可の回答 ({alternativeBookings.length}件)
            </h2>
            <div className="space-y-3">
              {alternativeBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="border-2 border-orange-500 bg-orange-50 rounded-lg p-4"
                >
                  <div className="space-y-2 text-sm">
                    <p className="font-medium text-orange-900 text-base">
                      {booking.participant_name}
                    </p>
                    {booking.participant_organization && (
                      <p className="text-gray-700">
                        <strong>所属:</strong> {booking.participant_organization}
                      </p>
                    )}
                    {booking.alternative_dates && booking.alternative_dates.length > 0 && (
                      <div>
                        <p className="font-medium text-gray-700">候補日:</p>
                        <ul className="list-disc list-inside ml-2 text-gray-800">
                          {booking.alternative_dates.map((date: any, index: number) => (
                            <li key={index}>
                              {formatDateTimeRange(date.start_at, date.end_at)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {booking.participant_comment && (
                      <div>
                        <p className="font-medium text-gray-700">コメント:</p>
                        <p className="text-gray-800 whitespace-pre-wrap">{booking.participant_comment}</p>
                      </div>
                    )}
                    <p className="text-gray-600">
                      回答日時:{' '}
                      {new Date(booking.created_at).toLocaleString('ja-JP', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        weekday: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 予約一覧セクション */}
        {bookedSlots.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">
              確定した予約一覧 ({bookedSlots.length}件)
            </h2>
            <div className="space-y-3">
              {bookedSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="border-2 border-green-500 bg-green-50 rounded-lg p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">
                        {formatDateTimeRange(slot.start_at, slot.end_at)}
                      </p>
                      {slot.booking && (
                        <div className="space-y-1 text-sm">
                          <p className="text-green-800">
                            <span className="font-medium">予約者:</span>{' '}
                            {slot.booking.participant_name}
                          </p>
                          {slot.booking.participant_organization && (
                            <p className="text-gray-700">
                              <span className="font-medium">所属:</span>{' '}
                              {slot.booking.participant_organization}
                            </p>
                          )}
                          <p className="text-gray-600">
                            予約日時:{' '}
                            {new Date(slot.booking.created_at).toLocaleString('ja-JP', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              weekday: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">枠の追加</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">
                日付
              </label>
              <input
                type="date"
                value={newSlotDate}
                onChange={(e) => setNewSlotDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="block text-xs text-gray-600 mb-1">
                  開始時刻
                </label>
                <div className="flex gap-1">
                  <select
                    value={newSlotStartHour}
                    onChange={(e) => setNewSlotStartHour(e.target.value)}
                    className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">--時</option>
                    {[...Array.from({ length: 16 }, (_, i) => i + 8), ...Array.from({ length: 8 }, (_, i) => i)].map(h => (
                      <option key={h} value={h}>{h}時</option>
                    ))}
                  </select>
                  <select
                    value={newSlotStartMinute}
                    onChange={(e) => setNewSlotStartMinute(e.target.value)}
                    className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">--分</option>
                    {['00', '10', '20', '30', '40', '50'].map(m => (
                      <option key={m} value={m}>{m}分</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-600 mb-1">
                  終了時刻
                </label>
                <div className="flex gap-1">
                  <select
                    value={newSlotEndHour}
                    onChange={(e) => setNewSlotEndHour(e.target.value)}
                    className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">--時</option>
                    {[...Array.from({ length: 16 }, (_, i) => i + 8), ...Array.from({ length: 8 }, (_, i) => i)].map(h => (
                      <option key={h} value={h}>{h}時</option>
                    ))}
                  </select>
                  <select
                    value={newSlotEndMinute}
                    onChange={(e) => setNewSlotEndMinute(e.target.value)}
                    className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">--分</option>
                    {['00', '10', '20', '30', '40', '50'].map(m => (
                      <option key={m} value={m}>{m}分</option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                onClick={handleAddSlot}
                disabled={addingSlot}
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
              >
                {addingSlot ? '追加中...' : '追加'}
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">
            全枠一覧 ({slots.length}件)
            {bookedSlots.length > 0 && (
              <span className="text-sm font-normal text-gray-600 ml-2">
                (予約済み: {bookedSlots.length}件 / 空き: {availableSlots.length}件)
              </span>
            )}
          </h2>
          {slots.length === 0 ? (
            <p className="text-gray-600 text-center py-8">枠がありません</p>
          ) : (
            <div className="space-y-3">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className={`border rounded-lg p-4 ${
                    slot.booking
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {formatDateTimeRange(slot.start_at, slot.end_at)}
                      </p>
                      {slot.booking ? (
                        <div className="mt-2 text-sm">
                          <p className="text-green-800">
                            <span className="font-medium">予約者:</span>{' '}
                            {slot.booking.participant_name}
                          </p>
                          <p className="text-gray-600">
                            予約日時:{' '}
                            {new Date(slot.booking.created_at).toLocaleString('ja-JP', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              weekday: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      ) : (
                        <p className="text-gray-600 text-sm mt-1">空き枠</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteSlot(slot.id)}
                      className="text-red-600 hover:text-red-700 px-3 py-1 text-sm"
                    >
                      削除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
