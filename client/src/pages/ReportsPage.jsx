import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useReports } from '../hooks/useReports.js';
import { formatLongDate, getTodayDateString } from '../utils/dates.js';
import { SLOT_META } from '../utils/slots.js';
import { Card } from '../components/common/Card.jsx';
import { Input } from '../components/common/Input.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ReportSummaryCard } from '../components/reports/ReportSummaryCard.jsx';
import { MonthlyTrendChart } from '../components/reports/MonthlyTrendChart.jsx';

export function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [chartMonth, setChartMonth] = useState(today.slice(0, 7));
  const query = useReports(selectedDate);

  const reportData = query.data;
  const dailyReadings = reportData?.daily?.readings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Daily, month-to-date, and previous calendar month summaries anchored to your selected
            date.
          </p>
        </div>

        <div className="w-full sm:w-52">
          <Input
            id="report-reference-date"
            label="Reference date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
          />
        </div>
      </div>

      {query.isError && (
        <Alert variant="error">
          {query.error?.message || 'Unable to load reports for this date.'}
        </Alert>
      )}

      {query.isLoading ? (
        <Spinner label="Generating reports..." />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <ReportSummaryCard title="Daily report" report={reportData?.daily} />
            <ReportSummaryCard title="Month-to-date report" report={reportData?.monthToDate} />
            <ReportSummaryCard title="Previous month report" report={reportData?.previousMonth} />
          </div>

          <Card className="p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900">Slot-wise breakdown</h2>
              <p className="mt-0.5 text-xs text-slate-500">{formatLongDate(selectedDate)}</p>
            </div>

            {dailyReadings.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No readings on this date"
                description="Select another date or record a reading from the dashboard."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {dailyReadings.map((item) => {
                  const meta = SLOT_META[item.slot];
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-3 text-sm"
                    >
                      <span className="inline-flex items-center gap-2.5 font-medium text-slate-900">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta?.color || '#0f766e' }}
                          aria-hidden="true"
                        />
                        {item.slotLabel}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {item.value}{' '}
                        <span className="text-xs font-normal text-slate-500">mg/dL</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <MonthlyTrendChart month={chartMonth} onMonthChange={setChartMonth} />
        </>
      )}
    </div>
  );
}
