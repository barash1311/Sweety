import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Hash,
  Plus,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useReports } from '../hooks/useReports.js';
import { useReadingMutations, useReadingsList } from '../hooks/useReadings.js';
import {
  formatAverage,
  formatLongDate,
  formatShortDate,
  getGreeting,
  getTodayDateString,
  shiftDate,
} from '../utils/dates.js';
import { READING_SLOTS } from '../utils/slots.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { SummaryStatCard } from '../components/dashboard/SummaryStatCard.jsx';
import { SlotCard } from '../components/dashboard/SlotCard.jsx';
import { ReadingFormModal } from '../components/readings/ReadingFormModal.jsx';
import { MonthlyTrendChart } from '../components/reports/MonthlyTrendChart.jsx';

export function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [formState, setFormState] = useState({ open: false, mode: 'create', slot: null, reading: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');

  const reportQuery = useReports(selectedDate);
  const recentQuery = useReadingsList({ page: 1, limit: 6 });
  const { createReading, updateReading, deleteReading, isCreating, isUpdating, isDeleting } =
    useReadingMutations();

  const daily = reportQuery.data?.daily;
  const readingBySlot = new Map((daily?.readings || []).map((r) => [r.slot, r]));
  const occupiedSlots = Array.from(readingBySlot.keys());
  const recordedCount = daily?.count ?? 0;
  const firstName = user?.name?.split(' ')[0] || 'there';
  const isToday = selectedDate === today;

  const openAddModal = (slot = null) => {
    setActionError('');
    setFormState({ open: true, mode: 'create', slot, reading: null });
  };

  const openEditModal = (reading) => {
    setActionError('');
    setFormState({ open: true, mode: 'edit', slot: reading.slot, reading });
  };

  const closeFormModal = () => {
    setFormState((prev) => ({ ...prev, open: false }));
  };

  const handleSubmitReading = async (payload) => {
    if (formState.mode === 'edit' && formState.reading) {
      await updateReading({ id: formState.reading.id, payload });
    } else {
      await createReading(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError('');
    try {
      await deleteReading(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err?.message || 'Unable to delete reading.');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{formatLongDate(selectedDate)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
              aria-label="Previous day"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              disabled={isToday}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:text-teal-700"
            >
              {isToday ? 'Today' : 'Go to today'}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
              disabled={selectedDate >= today}
              aria-label="Next day"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button onClick={() => openAddModal(null)}>
            <Plus className="h-4 w-4" />
            <span>Add reading</span>
          </Button>
        </div>
      </div>

      {actionError && <Alert variant="error">{actionError}</Alert>}

      {reportQuery.isError && (
        <Alert variant="error">
          {reportQuery.error?.message || 'Unable to load daily summary.'}
        </Alert>
      )}

      {reportQuery.isLoading ? (
        <Spinner label="Loading readings..." />
      ) : (
        <>
          {/* Summary Stats */}
          <section aria-label="Daily summary" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <SummaryStatCard label="Highest" value={daily?.highest} icon={ArrowUp} />
            <SummaryStatCard label="Lowest" value={daily?.lowest} icon={ArrowDown} />
            <SummaryStatCard label="Average" value={formatAverage(daily?.average)} icon={Activity} />
            <SummaryStatCard
              label="Recorded"
              value={`${recordedCount} / 4`}
              unit=""
              icon={Hash}
            />
          </section>

          {/* Daily Slots */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {isToday ? "Today's readings" : `Readings for ${formatShortDate(selectedDate)}`}
                </h2>
                <p className="text-xs text-slate-500">
                  {recordedCount} of 4 recorded
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="h-2 w-28 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={recordedCount}
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-label="Daily reading progress"
                >
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all"
                    style={{ width: `${(recordedCount / 4) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {READING_SLOTS.map((slot) => (
                <SlotCard
                  key={slot}
                  slot={slot}
                  reading={readingBySlot.get(slot) || null}
                  onAdd={(chosenSlot) => openAddModal(chosenSlot)}
                  onEdit={openEditModal}
                  onDelete={(reading) => setDeleteTarget(reading)}
                />
              ))}
            </div>
          </Card>

          {/* Recent Readings & Quick Report Access */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 sm:p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent readings</h2>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {recentQuery.data?.data?.length ? (
                <div className="divide-y divide-slate-100">
                  {recentQuery.data.data.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{item.slotLabel}</p>
                        <p className="text-xs text-slate-500">
                          {formatShortDate(item.readingDate)}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-900">
                        {item.value}{' '}
                        <span className="text-xs font-normal text-slate-500">mg/dL</span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-slate-500">
                  No readings recorded yet.
                </p>
              )}
            </Card>

            <Card className="flex flex-col justify-between p-5 sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Period summaries</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Month-to-date and previous calendar month averages.
                </p>
                <div className="mt-4 space-y-3">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Month to date</p>
                    <p className="mt-0.5 text-lg font-semibold text-slate-900">
                      {formatAverage(reportQuery.data?.monthToDate?.average)}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        {reportQuery.data?.monthToDate?.count
                          ? `mg/dL (${reportQuery.data.monthToDate.count} readings)`
                          : 'No readings'}
                      </span>
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Previous month</p>
                    <p className="mt-0.5 text-lg font-semibold text-slate-900">
                      {formatAverage(reportQuery.data?.previousMonth?.average)}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        {reportQuery.data?.previousMonth?.count
                          ? `mg/dL (${reportQuery.data.previousMonth.count} readings)`
                          : 'No readings'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <Link
                to="/reports"
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50"
              >
                <span>Open full reports</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Card>
          </div>

          <MonthlyTrendChart month={selectedDate.slice(0, 7)} title="Monthly trend overview" />
        </>
      )}

      <ReadingFormModal
        open={formState.open}
        mode={formState.mode}
        defaultDate={selectedDate}
        defaultSlot={formState.slot}
        occupiedSlots={occupiedSlots}
        initialReading={formState.reading}
        isSaving={isCreating || isUpdating}
        onSubmitReading={handleSubmitReading}
        onClose={closeFormModal}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete reading"
        message={
          deleteTarget
            ? `Delete your ${deleteTarget.slotLabel} reading (${deleteTarget.value} mg/dL) for ${formatShortDate(deleteTarget.readingDate)}?`
            : ''
        }
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
