export function Progress({ label, completed, total }: { label: string; completed: number; total: number }) {
  const percent = total > 0 ? Math.max(0, Math.min(100, completed / total * 100)) : 0;
  return <div className="progress"><span>{label}: {completed} / {total}</span><progress aria-label={label} max={100} value={percent}/></div>;
}
