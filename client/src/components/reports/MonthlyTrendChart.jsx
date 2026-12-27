import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { useTrends } from '../../hooks/useReports.js';
import {
  formatMonthLabel,
  formatShortDate,
  getCurrentMonthString,
  shiftMonth,
} from '../../utils/dates.js';
import { READING_SLOTS, SLOT_META } from '../../utils/slots.js';
import { Card } from '../common/Card.jsx';
import { Spinner } from '../common/Spinner.jsx';
import { Alert } from '../common/Alert.jsx';
import { EmptyState } from '../common/EmptyState.jsx';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const dateStr = payload[0]?.payload?.date;
  const nonNullEntries = payload.filter(
    (entry) => entry.value !== null && entry.value !== undefined
  );
  if (nonNullEntries.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
      <p className="mb-1.5 font-semibold text-slate-900">{formatShortDate(dateStr)}</p>
      <div className="space-y-1">
        {nonNullEntries.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-semibold text-slate-900">{entry.value} mg/dL</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyTrendChart({
  month,
  onMonthChange,
  title = 'Monthly glucose trends',
  externalQuery = null,
}) {
  const currentMonth = getCurrentMonthString();
  const internalQuery = useTrends(externalQuery ? null : month);
  const query = externalQuery || internalQuery;
  const data = query.data;
  const hasReadings = Boolean(data?.totalReadings && data.totalReadings > 0);

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {formatMonthLabel(month)} · Values in mg/dL
          </p>
        </div>

        {onMonthChange && (
          <div className="inline-flex items-center self-start rounded-lg border border-slate-200 bg-white p-0.5 sm:self-auto">
            <button
              type="button"
              onClick={() => onMonthChange(shiftMonth(month, -1))}
              aria-label="Previous month"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2.5 text-xs font-medium text-slate-700">
              {formatMonthLabel(month)}
            </span>
            <button
              type="button"
              onClick={() => onMonthChange(shiftMonth(month, 1))}
              disabled={month >= currentMonth}
              aria-label="Next month"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {query.isError && (
        <Alert variant="error">
          {query.error?.message || 'Unable to load monthly trend chart.'}
        </Alert>
      )}

      {query.isLoading ? (
        <Spinner label="Loading trends..." />
      ) : !hasReadings ? (
        <EmptyState
          icon={TrendingUp}
          title={`No readings in ${formatMonthLabel(month)}`}
          description="Add readings for this month to see how values trend across each daily slot."
        />
      ) : (
        <div className="h-72 w-full sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.series} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                unit=""
                domain={['auto', 'auto']}
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
                iconType="circle"
              />
              {READING_SLOTS.map((slot) => (
                <Line
                  key={slot}
                  type="monotone"
                  dataKey={slot}
                  name={SLOT_META[slot].label}
                  stroke={SLOT_META[slot].color}
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 1.5 }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
