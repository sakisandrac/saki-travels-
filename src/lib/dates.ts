const DAY_MS = 86400000;
function dayNumber(date: string): number { return Date.parse(date + 'T00:00:00Z') / DAY_MS; }
export function daysUntil(target: string, today: string): number { return Math.max(0, dayNumber(target) - dayNumber(today)); }
export function localDate(now = new Date()): string {
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
}
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
}
