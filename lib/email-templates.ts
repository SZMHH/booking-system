import { formatDateTimeRange } from './utils'

interface BookingEmailData {
  scheduleTitle: string
  participantName: string
  participantOrganization: string
  participantComment: string | null
  slotStartAt: string | null
  slotEndAt: string | null
  alternativeDates: Array<{ start_at: string; end_at: string }> | null
  adminUrl: string
}

export function generateBookingNotificationEmail(data: BookingEmailData): {
  subject: string
  html: string
} {
  const {
    scheduleTitle,
    participantName,
    participantOrganization,
    participantComment,
    slotStartAt,
    slotEndAt,
    alternativeDates,
    adminUrl,
  } = data

  const isAlternativeDates = !slotStartAt && alternativeDates && alternativeDates.length > 0

  const subject = isAlternativeDates
    ? `【どの日程も不可】${participantName}さんから候補日が送信されました - ${scheduleTitle}`
    : `【予約確定】${participantName}さんが予約しました - ${scheduleTitle}`

  const html = `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="font-family: 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: ${isAlternativeDates ? '#fff7ed' : '#f0fdf4'}; border-left: 4px solid ${isAlternativeDates ? '#f97316' : '#22c55e'}; padding: 15px; margin-bottom: 20px;">
    <h2 style="margin: 0 0 10px 0; color: ${isAlternativeDates ? '#ea580c' : '#16a34a'}; font-size: 20px;">
      ${isAlternativeDates ? '📅 候補日が送信されました' : '✅ 予約が確定しました'}
    </h2>
    <p style="margin: 0; color: #666; font-size: 14px;">スケジュール: ${scheduleTitle}</p>
  </div>

  <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
    <h3 style="margin: 0 0 15px 0; font-size: 16px; color: #374151; border-bottom: 2px solid #f3f4f6; padding-bottom: 8px;">
      参加者情報
    </h3>

    <p style="margin: 0 0 8px 0;">
      <strong style="color: #6b7280;">参加者名:</strong><br>
      <span style="color: #111827; font-size: 16px;">${participantName}</span>
    </p>

    <p style="margin: 0 0 8px 0;">
      <strong style="color: #6b7280;">所属:</strong><br>
      <span style="color: #111827; font-size: 16px;">${participantOrganization}</span>
    </p>

    ${
      isAlternativeDates && alternativeDates
        ? `
    <div style="margin-top: 15px;">
      <strong style="color: #6b7280;">希望候補日:</strong>
      <ul style="margin: 8px 0; padding-left: 20px; color: #111827;">
        ${alternativeDates
          .map(
            (date) => `
          <li style="margin-bottom: 5px; font-size: 15px;">
            ${formatDateTimeRange(date.start_at, date.end_at)}
          </li>
        `
          )
          .join('')}
      </ul>
    </div>
    `
        : slotStartAt && slotEndAt
        ? `
    <p style="margin: 15px 0 8px 0;">
      <strong style="color: #6b7280;">確定日時:</strong><br>
      <span style="color: #111827; font-size: 16px; font-weight: 500;">
        ${formatDateTimeRange(slotStartAt, slotEndAt)}
      </span>
    </p>
    `
        : ''
    }

    ${
      participantComment
        ? `
    <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #f3f4f6;">
      <strong style="color: #6b7280;">コメント:</strong><br>
      <p style="margin: 8px 0; color: #111827; white-space: pre-wrap; background-color: #f9fafb; padding: 12px; border-radius: 6px; font-size: 14px;">
${participantComment}
      </p>
    </div>
    `
        : ''
    }
  </div>

  <div style="text-align: center; margin-top: 30px;">
    <a href="${adminUrl}" style="display: inline-block; background-color: #3b82f6; color: white; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500; font-size: 14px;">
      管理画面で確認する
    </a>
  </div>

  <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; text-align: center;">
    <p style="margin: 0;">このメールは打合せ枠調整ツールから自動送信されています</p>
  </div>
</body>
</html>
  `

  return { subject, html }
}

interface CancellationEmailData {
  scheduleTitle: string
  participantName: string
  participantOrganization: string
  slotStartAt: string | null
  slotEndAt: string | null
  adminUrl: string
}

export function generateCancellationNotificationEmail(data: CancellationEmailData): {
  subject: string
  html: string
} {
  const {
    scheduleTitle,
    participantName,
    participantOrganization,
    slotStartAt,
    slotEndAt,
    adminUrl,
  } = data

  const isNoDateSlot = !slotStartAt

  const subject = `【予約キャンセル】${participantName}さんが予約をキャンセルしました - ${scheduleTitle}`

  const html = `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="font-family: 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin-bottom: 20px;">
    <h2 style="margin: 0 0 10px 0; color: #dc2626; font-size: 20px;">
      ❌ 予約がキャンセルされました
    </h2>
    <p style="margin: 0; color: #666; font-size: 14px;">スケジュール: ${scheduleTitle}</p>
  </div>

  <div style="background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
    <h3 style="margin: 0 0 15px 0; font-size: 16px; color: #374151; border-bottom: 2px solid #f3f4f6; padding-bottom: 8px;">
      キャンセルされた予約
    </h3>

    <p style="margin: 0 0 8px 0;">
      <strong style="color: #6b7280;">参加者名:</strong><br>
      <span style="color: #111827; font-size: 16px;">${participantName}</span>
    </p>

    <p style="margin: 0 0 8px 0;">
      <strong style="color: #6b7280;">所属:</strong><br>
      <span style="color: #111827; font-size: 16px;">${participantOrganization}</span>
    </p>

    ${
      isNoDateSlot
        ? `
    <p style="margin: 15px 0 8px 0;">
      <strong style="color: #6b7280;">種別:</strong><br>
      <span style="color: #111827; font-size: 16px;">
        「どの日程も不可」の候補日送信
      </span>
    </p>
    `
        : slotStartAt && slotEndAt
        ? `
    <p style="margin: 15px 0 8px 0;">
      <strong style="color: #6b7280;">キャンセルされた日時:</strong><br>
      <span style="color: #111827; font-size: 16px; font-weight: 500;">
        ${formatDateTimeRange(slotStartAt, slotEndAt)}
      </span>
    </p>
    `
        : ''
    }
  </div>

  <div style="text-align: center; margin-top: 30px;">
    <a href="${adminUrl}" style="display: inline-block; background-color: #3b82f6; color: white; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500; font-size: 14px;">
      管理画面で確認する
    </a>
  </div>

  <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px; text-align: center;">
    <p style="margin: 0;">このメールは打合せ枠調整ツールから自動送信されています</p>
  </div>
</body>
</html>
  `

  return { subject, html }
}
