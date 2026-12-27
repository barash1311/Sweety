import { Card } from '../common/Card.jsx';

export function SummaryStatCard({ label, value, unit = 'mg/dL', icon: Icon }) {
  const hasValue = value !== null && value !== undefined && value !== '—';

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-slate-400" />}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tracking-tight text-slate-900">
          {hasValue ? value : '—'}
        </span>
        {hasValue && unit && <span className="text-xs font-medium text-slate-500">{unit}</span>}
      </div>
    </Card>
  );
}
