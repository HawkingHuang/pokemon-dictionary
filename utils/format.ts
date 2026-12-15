import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

// Format a national dex id as #0006
export const formatDexNumber = (id: number) => '#' + String(id).padStart(4, '0')

// Within two days reads relative ("3 hours ago"); older shows the date ("Dec 1", or "Dec 1, 2025" for another year)
export const formatTimeAgo = (iso: string): string => {
  const then = dayjs(iso)
  const now = dayjs()
  if (now.diff(then, 'day') < 2) return then.fromNow()
  return then.format(then.isSame(now, 'year') ? 'MMM D' : 'MMM D, YYYY')
}
