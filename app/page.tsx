'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatDateTimeRange, toJSTISOString } from '@/lib/utils'

export default function Home() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [adminName, setAdminName] = useState('')
  const [adminOrganization, setAdminOrganization] = useState('')
  const [description, setDescription] = useState('')
  const [notificationEmail, setNotificationEmail] = useState('')
  const [slots, setSlots] = useState<Array<{
    date: string
    start_hour: string
    start_minute: string
    end_hour: string
    end_minute: string
  }>>([
    { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' },
  ])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addSlot = () => {
    setSlots([...slots, { date: '', start_hour: '', start_minute: '', end_hour: '', end_minute: '' }])
  }

  const removeSlot = (index: number) => {
    setSlots(slots.filter((_, i) => i !== index))
  }

  const updateSlot = (index: number, field: 'date' | 'start_hour' | 'start_minute' | 'end_hour' | 'end_minute', value: string) => {
    const newSlots = [...slots]
    newSlots[index][field] = value
    setSlots(newSlots)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!title.trim()) {
      setError('タイトルを入力してください')
      setLoading(false)
      return
    }

    if (slots.some((s) => !s.date || !s.start_hour || !s.start_minute || !s.end_hour || !s.end_minute)) {
      setError('すべての枠の日付と時刻を入力してください')
      setLoading(false)
      return
    }

    try {
      // 日付と時刻を結合して、日本時間のISO 8601形式に変換
      const slotsWithTimezone = slots.map(slot => ({
        start_at: toJSTISOString(`${slot.date}T${slot.start_hour.padStart(2, '0')}:${slot.start_minute}`),
        end_at: toJSTISOString(`${slot.date}T${slot.end_hour.padStart(2, '0')}:${slot.end_minute}`),
      }))

      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          admin_name: adminName || undefined,
          admin_organization: adminOrganization || undefined,
          description,
          notification_email: notificationEmail || undefined,
          slots: slotsWithTimezone
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'スケジュールの作成に失敗しました')
      }

      // 成功時、管理画面にリダイレクト
      router.push(`/admin/${data.schedule.admin_secret}`)
    } catch (err: any) {
      setError(err.message || 'エラーが発生しました')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          打合せ枠調整ツール
        </h1>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">新しいスケジュールを作成</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                タイトル
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="例: 2025年2月 1on1面談"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                名前（管理者）
              </label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="例: 山田太郎"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                所属（管理者）
              </label>
              <input
                type="text"
                value={adminOrganization}
                onChange={(e) => setAdminOrganization(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="例: 〇〇株式会社"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                説明
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="例: 各自1枠を選択してください。30分程度を予定しています。"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                通知先メールアドレス（任意）
              </label>
              <input
                type="email"
                value={notificationEmail}
                onChange={(e) => setNotificationEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="例: your-email@example.com"
              />
              <p className="text-xs text-gray-500 mt-1">
                入力すると、参加者が予約した際にメールで通知されます
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                候補日
              </label>
              <div className="space-y-3">
                {slots.map((slot, index) => (
                  <div key={index} className="space-y-2 p-3 border border-gray-200 rounded-md">
                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <label className="block text-xs text-gray-600 mb-1">
                          日付
                        </label>
                        <input
                          type="date"
                          value={slot.date}
                          onChange={(e) =>
                            updateSlot(index, 'date', e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                          required
                        />
                      </div>
                      {slots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSlot(index)}
                          className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-md text-sm"
                        >
                          削除
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          開始時刻
                        </label>
                        <div className="flex gap-1">
                          <select
                            value={slot.start_hour}
                            onChange={(e) => updateSlot(index, 'start_hour', e.target.value)}
                            className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                            required
                          >
                            <option value="">--時</option>
                            {[...Array.from({ length: 16 }, (_, i) => i + 8), ...Array.from({ length: 8 }, (_, i) => i)].map(h => (
                              <option key={h} value={h}>{h}時</option>
                            ))}
                          </select>
                          <select
                            value={slot.start_minute}
                            onChange={(e) => updateSlot(index, 'start_minute', e.target.value)}
                            className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                            required
                          >
                            <option value="">--分</option>
                            {['00', '10', '20', '30', '40', '50'].map(m => (
                              <option key={m} value={m}>{m}分</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          終了時刻
                        </label>
                        <div className="flex gap-1">
                          <select
                            value={slot.end_hour}
                            onChange={(e) => updateSlot(index, 'end_hour', e.target.value)}
                            className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                            required
                          >
                            <option value="">--時</option>
                            {[...Array.from({ length: 16 }, (_, i) => i + 8), ...Array.from({ length: 8 }, (_, i) => i)].map(h => (
                              <option key={h} value={h}>{h}時</option>
                            ))}
                          </select>
                          <select
                            value={slot.end_minute}
                            onChange={(e) => updateSlot(index, 'end_minute', e.target.value)}
                            className="flex-1 px-2 py-2 border border-gray-300 rounded-md text-sm"
                            required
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
              <button
                type="button"
                onClick={addSlot}
                className="mt-2 text-sm text-blue-600 hover:text-blue-700"
              >
                + 枠を追加
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? '作成中...' : 'スケジュールを作成'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
