import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BarChart3, Eye } from 'lucide-react';
import { useDoctorPatientReports, useDoctorPatientTrends } from '../hooks/useDoctor.js';
import { formatLongDate, getTodayDateString } from '../utils/dates.js';
import { SLOT_META } from '../utils/slots.js';
import { Card } from '../components/common/Card.jsx';
import { Input } from '../components/common/Input.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ReportSummaryCard } from '../components/reports/ReportSummaryCard.jsx';
import { MonthlyTrendChart } from '../components/reports/MonthlyTrendChart.jsx';

export function DoctorPatientReportPage() {
  const { patientId } = useParams();
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [chartMonth, setChartMonth] = useState(today.slice(0, 7));

  const reportQuery = useDoctorPatientReports(patientId, selectedDate);
  const trendsQuery = useDoctorPatientTrends(patientId, chartMonth);

  const reportData = reportQuery.data;
  const patient = reportData?.patient;
  const dailyReadings = reportData?.daily?.readings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/doctor"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to patient list</span>
          </Link>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {patient ? patient.name : 'Patient reports'}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
              <Eye className="h-3.5 w-3.5" />
              Read-only view
            </span>
          </div>
          {patient && <p className="mt-1 text-sm text-slate-500">{patient.email}</p>}
        </div>

        <div className="w-full sm:w-52">
          <Input
            id="doctor-reference-date"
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

      {reportQuery.isError && (
        <Alert variant="error">
          {reportQuery.error?.message || 'Unable to load reports for this patient.'}
        </Alert>
      )}

      {reportQuery.isLoading ? (
        <Spinner label="Loading patient reports..." />
      ) : reportData ? (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <ReportSummaryCard title="Daily report" report={reportData.daily} />
            <ReportSummaryCard title="Month-to-date report" report={reportData.monthToDate} />
            <ReportSummaryCard title="Previous month report" report={reportData.previousMonth} />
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
                description="This patient did not log any readings on the selected date."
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

          <MonthlyTrendChart
            month={chartMonth}
            onMonthChange={setChartMonth}
            externalQuery={trendsQuery}
          />
        </>
      ) : null}
    </div>
  );
}
