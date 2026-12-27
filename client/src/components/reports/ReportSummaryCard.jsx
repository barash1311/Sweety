import { Card } from '../common/Card.jsx';
import { formatAverage, formatShortDate } from '../../utils/dates.js';

export function ReportSummaryCard({ title, report }) {
  if (!report) return null;

  const isSingleDay = report.from === report.to;
  const rangeText = isSingleDay
    ? formatShortDate(report.from)
    : `${formatShortDate(report.from)} – ${formatShortDate(report.to)}`;

  const isEmpty = !report.count || report.count === 0;

  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-0.5 text-xs text-slate-500">{rangeText}</p>
      </div>

      {isEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">No readings recorded</p>
          <p className="mt-1 text-xs text-slate-500">
            No measurements were logged for this period.
          </p>
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-xs font-medium text-slate-500">Average</dt>
            <dd className="mt-1 text-xl font-semibold text-slate-900">
              {formatAverage(report.average)}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dL</span>
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-xs font-medium text-slate-500">Readings</dt>
            <dd className="mt-1 text-xl font-semibold text-slate-900">{report.count}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-xs font-medium text-slate-500">Highest</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">
              {report.highest}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dL</span>
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-xs font-medium text-slate-500">Lowest</dt>
            <dd className="mt-1 text-lg font-semibold text-slate-900">
              {report.lowest}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dL</span>
            </dd>
          </div>
        </dl>
      )}
    </Card>
  );
}
