export function formatStamp(value?: string | null): string {
  return value
    ? new Date(value).toLocaleString('de-CH', {
        timeZone: 'Europe/Zurich',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : 'Unbekannt'
}
export function duration(seconds?: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0)
    return 'Unbekannt'
  const s = Math.floor(seconds)
  return `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ' Std. ' : ''}${Math.floor((s % 3600) / 60)} Min. ${s % 60} Sek.`
}

export const windowLabels = {
  open: 'Offen',
  closed: 'Geschlossen',
  unknown: 'Unbekannt',
} as const
export function formatValue(value: number | null): string {
  return value === null || !Number.isFinite(value) ? '—' : value.toFixed(2)
}
