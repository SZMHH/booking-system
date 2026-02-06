'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { formatDateTimeRange, toJSTISOString } from '@/lib/utils'

interface Slot {
  id: string
  start_at: string
  end_at: string
}

interface Schedule {
  id: string
  title: string
  description: string | null
  admin_name: string | null
  admin_organization: string | null
}

export default function SchedulePage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [myBooking, setMyBooking] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [participantName, setParticipantName] = useState('')
  const [participantOrganization, setParticipantOrganization] = useState('')
  const [participantComment, setParticipantComment] = useState('')
  const [alternativeDates, setAlternativeDates] = useState<Array<{
    date: string
    start_hour: string
    start_minute: string
    end_hour: string
    end_minute: string
  }>>([
    { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
    { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
    { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
  ])
  const [bookingLoading, setBookingLoading] = useState(false)

  // ローカルストレージからトークンを取得
  const getToken = () => {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(`booking_token_${slug}`)
  }

  // 自分の予約を取得
  const fetchMyBooking = async (token: string) => {
    try {
      const response = await fetch(`/api/bookings/my?token=${token}`)
      const data = await response.json()
      if (data.booking) {
        setMyBooking(data.booking)
      }
    } catch (err) {
      console.error('予約取得エラー:', err)
    }
  }

  // 空き枠一覧を取得
  const fetchSchedule = async () => {
    try {
      const response = await fetch(`/api/schedules/${slug}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        },
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'スケジュールが見つかりません')
      }

      console.log(`[${new Date().toLocaleTimeString()}] Fetched ${data.slots?.length || 0} available slots`)
      setSchedule(data.schedule)
      setSlots(data.slots)

      // トークンがある場合は自分の予約を取得
      const token = getToken()
      if (token) {
        await fetchMyBooking(token)
      }
    } catch (err: any) {
      setError(err.message || 'エラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (slug) {
      fetchSchedule()
    }
  }, [slug])

  // 定期的に空き枠を更新（3秒ごと）
  useEffect(() => {
    if (!slug || myBooking) return

    const interval = setInterval(() => {
      console.log('Refreshing slots...')
      fetchSchedule()
    }, 3000)

    return () => clearInterval(interval)
  }, [slug, myBooking])

  // 選択中の枠が他の人に予約されたらリセット
  useEffect(() => {
    if (selectedSlotId && selectedSlotId !== 'no-date-works' && !slots.some((s) => s.id === selectedSlotId)) {
      setSelectedSlotId(null)
      setParticipantName('')
      setParticipantOrganization('')
      setParticipantComment('')
      setAlternativeDates([
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
      ])
      alert('選択していた枠が他の方に予約されました。別の枠を選んでください。')
    }
  }, [slots, selectedSlotId])

  const handleBooking = async (slotId: string) => {
    if (!participantName.trim()) {
      alert('名前を入力してください')
      return
    }

    if (!participantOrganization.trim()) {
      alert('所属を入力してください')
      return
    }

    setBookingLoading(true)
    try {
      const isNoDateWorks = slotId === 'no-date-works'

      // 通常の枠の場合のみ最新の空き枠を確認
      if (!isNoDateWorks) {
        const checkResponse = await fetch(`/api/schedules/${slug}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache',
          },
        })
        const checkData = await checkResponse.json()
        const stillAvailable = checkData.slots?.some((s: Slot) => s.id === slotId)

        if (!stillAvailable) {
          alert('この枠は他の方に予約されました。別の枠を選んでください。')
          setSlots(checkData.slots || [])
          setSelectedSlotId(null)
          setParticipantName('')
          setBookingLoading(false)
          return
        }
      }
      // 候補日がある場合は日付と時刻を結合して、日本時間のISO 8601形式に変換
      const alternativeDatesWithTimezone = isNoDateWorks
        ? alternativeDates
            .filter(d => d.date && d.start_hour && d.start_minute && d.end_hour && d.end_minute)
            .map(d => ({
              start_at: toJSTISOString(`${d.date}T${d.start_hour.padStart(2, '0')}:${d.start_minute}`),
              end_at: toJSTISOString(`${d.date}T${d.end_hour.padStart(2, '0')}:${d.end_minute}`),
            }))
        : undefined

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schedule_id: schedule?.id,
          slot_id: isNoDateWorks ? null : slotId,
          participant_name: participantName,
          participant_organization: participantOrganization,
          participant_comment: participantComment,
          alternative_dates: alternativeDatesWithTimezone,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        // 409エラー（競合）の場合は、より明確なエラーメッセージを表示
        if (response.status === 409) {
          setSlots([]) // 空き枠一覧をクリア
          await fetchSchedule() // 最新の空き枠を再取得
          throw new Error('申し訳ございません。この枠は他の方が予約されました。\n別の枠を選択してください。')
        }
        const errorMsg = data.details
          ? `${data.error}\n詳細: ${data.details}${data.code ? `\nコード: ${data.code}` : ''}`
          : data.error || '予約に失敗しました'
        throw new Error(errorMsg)
      }

      // トークンを保存
      localStorage.setItem(`booking_token_${slug}`, data.booking.participant_token)

      // 選択状態をクリア（useEffectのアラートを防ぐため先にクリア）
      setSelectedSlotId(null)
      setParticipantName('')
      setParticipantOrganization('')
      setParticipantComment('')
      setAlternativeDates([
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
      ])

      // 予約情報を設定
      setMyBooking({
        ...data.booking,
        schedule_title: schedule?.title,
      })

      // 空き枠一覧を再取得（予約済み枠を除外）
      await fetchSchedule()

      // メッセージを切り替え
      if (isNoDateWorks) {
        alert('希望日程を送信しました！管理者から連絡をお待ちください。')
      } else {
        alert('予約が確定しました！')
      }
    } catch (err: any) {
      alert(err.message || '予約に失敗しました')
    } finally {
      setBookingLoading(false)
    }
  }

  const handleCancel = async () => {
    if (!confirm('本当にキャンセルしますか？')) return

    const token = getToken()
    if (!token || !myBooking) return

    try {
      const response = await fetch(
        `/api/bookings/${myBooking.id}/cancel?token=${token}`,
        { method: 'POST' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'キャンセルに失敗しました')
      }

      setMyBooking(null)
      localStorage.removeItem(`booking_token_${slug}`)
      await fetchSchedule()

      alert('キャンセルしました')
    } catch (err: any) {
      alert(err.message || 'キャンセルに失敗しました')
    }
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
          <button
            onClick={() => router.push('/')}
            className="text-blue-600 hover:text-blue-700"
          >
            ホームに戻る
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">
          {schedule?.title}
        </h1>
        {schedule?.description && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="text-gray-700 whitespace-pre-wrap text-sm">
              {schedule.description}
            </p>
          </div>
        )}
        <p className="text-gray-600 text-center mb-8">
          打合せ可能な日程を1つ選択してください
        </p>

        {/* 自分の予約表示 */}
        {myBooking && (
          <div className={`border-2 rounded-lg p-6 mb-6 ${
            myBooking.slot_id
              ? 'bg-green-50 border-green-500'
              : 'bg-orange-50 border-orange-500'
          }`}>
            <h2 className={`text-lg font-semibold mb-4 ${
              myBooking.slot_id ? 'text-green-900' : 'text-orange-900'
            }`}>
              {myBooking.slot_id ? `${myBooking.participant_name}さん${myBooking.participant_organization ? `（${myBooking.participant_organization}）` : ''}のご予約` : '✓ 希望日程を送信済み'}
            </h2>
            {myBooking.slot_id ? (
              <>
                <p className="text-green-800 mb-4">
                  {formatDateTimeRange(myBooking.start_at, myBooking.end_at)}
                </p>
                <div className="text-sm text-green-700 space-y-3 mb-6">
                  <p>この日時をスクリーンショットして保存するか、ご自身のスケジュールに追加してください。<br />
                  （キャッシュが残っていればこのURLを同じブラウザで開く事で再度確認できます）</p>
                  <p>詳細については{schedule?.admin_name || '管理者'}{schedule?.admin_organization ? `（${schedule.admin_organization}）` : ''}からの連絡をお待ちください。</p>
                  <p>どうぞよろしくお願いいたします。</p>
                </div>
              </>
            ) : (
              <>
                <p className="text-orange-800 mb-2">
                  管理者からの連絡をお待ちください
                </p>
                {myBooking.alternative_dates && myBooking.alternative_dates.length > 0 && (
                  <div className="text-sm text-orange-700 mb-4">
                    <p className="font-medium mb-1">送信した候補日:</p>
                    <ul className="list-disc list-inside ml-2">
                      {myBooking.alternative_dates.map((date: any, index: number) => (
                        <li key={index}>
                          {formatDateTimeRange(date.start_at, date.end_at)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
            <button
              onClick={handleCancel}
              className="text-sm text-red-600 hover:text-red-700 underline"
            >
              キャンセルする
            </button>
          </div>
        )}

        {/* 空き枠一覧 */}
        {!myBooking && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">候補日一覧</h2>

            {slots.length === 0 ? (
              <p className="text-gray-600 text-center py-8">
                現在、空き枠がありません
              </p>
            ) : (
              <div className="space-y-3">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-medium text-gray-900">
                          {formatDateTimeRange(slot.start_at, slot.end_at)}
                        </p>
                      </div>
                      {selectedSlotId !== slot.id && (
                        <button
                          onClick={() => setSelectedSlotId(slot.id)}
                          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                        >
                          選択
                        </button>
                      )}
                    </div>
                    {selectedSlotId === slot.id && (
                      <div className="flex flex-col gap-3 pt-3 border-t border-gray-200">
                        <input
                          type="text"
                          value={participantName}
                          onChange={(e) => setParticipantName(e.target.value)}
                          placeholder="お名前"
                          className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                          autoFocus
                          required
                        />
                        <input
                          type="text"
                          value={participantOrganization}
                          onChange={(e) => setParticipantOrganization(e.target.value)}
                          placeholder="所属"
                          className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                          required
                        />
                        <textarea
                          value={participantComment}
                          onChange={(e) => setParticipantComment(e.target.value)}
                          placeholder="コメント（任意）"
                          className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleBooking(slot.id)}
                            disabled={bookingLoading}
                            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:bg-gray-400 flex-1"
                          >
                            {bookingLoading ? '送信中...' : '送信'}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedSlotId(null)
                              setParticipantName('')
                              setParticipantComment('')
                            }}
                            className="text-gray-600 hover:text-gray-800 text-sm px-4 py-2 border border-gray-300 rounded"
                          >
                            キャンセル
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* どの日程も不可カード */}
                <div
                  className="border border-gray-300 rounded-lg p-4 bg-gray-50"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        どの日程も不可
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        調整可能な日程を入力してください
                      </p>
                    </div>
                    {selectedSlotId !== 'no-date-works' && (
                      <button
                        onClick={() => setSelectedSlotId('no-date-works')}
                        className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700"
                      >
                        選択
                      </button>
                    )}
                  </div>
                  {selectedSlotId === 'no-date-works' && (
                    <div className="flex flex-col gap-3 pt-3 border-t border-gray-300">
                      <input
                        type="text"
                        value={participantName}
                        onChange={(e) => setParticipantName(e.target.value)}
                        placeholder="お名前"
                        className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                        autoFocus
                        required
                      />
                      <input
                        type="text"
                        value={participantOrganization}
                        onChange={(e) => setParticipantOrganization(e.target.value)}
                        placeholder="所属"
                        className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                        required
                      />
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-gray-700">候補日</label>
                        {alternativeDates.map((dateSlot, index) => (
                          <div key={index} className="space-y-2 p-3 border border-gray-200 rounded">
                            <p className="text-xs text-gray-600 font-medium">候補日 {index + 1}</p>
                            <div>
                              <label className="text-xs text-gray-600">日付</label>
                              <input
                                type="date"
                                value={dateSlot.date}
                                onChange={(e) => {
                                  const newDates = [...alternativeDates]
                                  newDates[index].date = e.target.value
                                  setAlternativeDates(newDates)
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-xs text-gray-600">開始時刻</label>
                                <div className="flex gap-1">
                                  <select
                                    value={dateSlot.start_hour}
                                    onChange={(e) => {
                                      const newDates = [...alternativeDates]
                                      newDates[index].start_hour = e.target.value
                                      setAlternativeDates(newDates)
                                    }}
                                    className="flex-1 px-2 py-2 border border-gray-300 rounded text-sm"
                                  >
                                    <option value="">--時</option>
                                    {[...Array.from({ length: 16 }, (_, i) => i + 8), ...Array.from({ length: 8 }, (_, i) => i)].map(h => (
                                      <option key={h} value={h}>{h}時</option>
                                    ))}
                                  </select>
                                  <select
                                    value={dateSlot.start_minute}
                                    onChange={(e) => {
                                      const newDates = [...alternativeDates]
                                      newDates[index].start_minute = e.target.value
                                      setAlternativeDates(newDates)
                                    }}
                                    className="flex-1 px-2 py-2 border border-gray-300 rounded text-sm"
                                  >
                                    <option value="">--分</option>
                                    {['00', '10', '20', '30', '40', '50'].map(m => (
                                      <option key={m} value={m}>{m}分</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div>
                                <label className="text-xs text-gray-600">終了時刻</label>
                                <div className="flex gap-1">
                                  <select
                                    value={dateSlot.end_hour}
                                    onChange={(e) => {
                                      const newDates = [...alternativeDates]
                                      newDates[index].end_hour = e.target.value
                                      setAlternativeDates(newDates)
                                    }}
                                    className="flex-1 px-2 py-2 border border-gray-300 rounded text-sm"
                                  >
                                    <option value="">--時</option>
                                    {[...Array.from({ length: 16 }, (_, i) => i + 8), ...Array.from({ length: 8 }, (_, i) => i)].map(h => (
                                      <option key={h} value={h}>{h}時</option>
                                    ))}
                                  </select>
                                  <select
                                    value={dateSlot.end_minute}
                                    onChange={(e) => {
                                      const newDates = [...alternativeDates]
                                      newDates[index].end_minute = e.target.value
                                      setAlternativeDates(newDates)
                                    }}
                                    className="flex-1 px-2 py-2 border border-gray-300 rounded text-sm"
                                  >
                                    <option value="">--分</option>
                                    {['00', '10', '20', '30', '40', '50'].map(m => (
                                      <option key={m} value={m}>{m}分</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <textarea
                        value={participantComment}
                        onChange={(e) => setParticipantComment(e.target.value)}
                        placeholder="コメント（任意）"
                        className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleBooking('no-date-works')}
                          disabled={bookingLoading}
                          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:bg-gray-400 flex-1"
                        >
                          {bookingLoading ? '送信中...' : '送信'}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSlotId(null)
                            setParticipantName('')
                            setParticipantComment('')
                            setAlternativeDates([
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
        { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
      ])
                          }}
                          className="text-gray-600 hover:text-gray-800 text-sm px-4 py-2 border border-gray-300 rounded"
                        >
                          キャンセル
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
