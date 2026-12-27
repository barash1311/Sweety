import { useState } from 'react';
import { ChevronLeft, ChevronRight, History, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useReadingMutations, useReadingsList } from '../hooks/useReadings.js';
import { formatShortDate, getTodayDateString } from '../utils/dates.js';
import { SLOT_META } from '../utils/slots.js';
import { Card } from '../components/common/Card.jsx';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Spinner } from '../components/common/Spinner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { ReadingFormModal } from '../components/readings/ReadingFormModal.jsx';

const PAGE_LIMIT = 20;

export function HistoryPage() {
  const today = getTodayDateString();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [formState, setFormState] = useState({ open: false, mode: 'create', reading: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');

  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  const query = useReadingsList({
    from: invalidRange ? undefined : fromDate || undefined,
    to: invalidRange ? undefined : toDate || undefined,
    page,
    limit: PAGE_LIMIT,
  });

  const { createReading, updateReading, deleteReading, isCreating, isUpdating, isDeleting } =
    useReadingMutations();

  const readings = query.data?.data || [];
  const pagination = query.data?.pagination || { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 };
  const hasFilters = Boolean(fromDate || toDate);

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setPage(1);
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Reading history</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse, filter, edit, or remove your recorded glucose measurements.
          </p>
        </div>

        <Button
          onClick={() => setFormState({ open: true, mode: 'create', reading: null })}
        >
          <Plus className="h-4 w-4" />
          <span>Add reading</span>
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <Input
            id="history-from"
            label="From date"
            type="date"
            max={today}
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
          />
          <Input
            id="history-to"
            label="To date"
            type="date"
            max={today}
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
          />
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="w-full sm:w-auto"
            >
              <X className="h-4 w-4" />
              <span>Clear filters</span>
            </Button>
          </div>
        </div>
        {invalidRange && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-700">
            The start date cannot be after the end date.
          </p>
        )}
      </Card>

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {query.isError && (
        <Alert variant="error">
          {query.error?.message || 'Unable to load reading history.'}
        </Alert>
      )}

      {query.isLoading ? (
        <Spinner label="Loading reading history..." />
      ) : readings.length === 0 ? (
        <EmptyState
          icon={History}
          title={hasFilters ? 'No readings match these dates' : 'No readings yet'}
          description={
            hasFilters
              ? 'Try adjusting or clearing your date filters to view more readings.'
              : 'Record your first blood glucose measurement to start building your history.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => setFormState({ open: true, mode: 'create', reading: null })}>
                <Plus className="h-4 w-4" />
                <span>Add reading</span>
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Time slot</th>
                  <th className="px-5 py-3 text-right">Glucose</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {readings.map((item) => {
                  const meta = SLOT_META[item.slot];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {formatShortDate(item.readingDate)}
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: meta?.color || '#0f766e' }}
                            aria-hidden="true"
                          />
                          {item.slotLabel}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-slate-900">
                        {item.value}{' '}
                        <span className="text-xs font-normal text-slate-500">mg/dL</span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setFormState({ open: true, mode: 'edit', reading: item })
                            }
                            aria-label={`Edit ${item.slotLabel} reading on ${item.readingDate}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete ${item.slotLabel} reading on ${item.readingDate}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {readings.map((item) => {
              const meta = SLOT_META[item.slot];
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: meta?.color || '#0f766e' }}
                        aria-hidden="true"
                      />
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.slotLabel}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatShortDate(item.readingDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.value}{' '}
                      <span className="text-xs font-normal text-slate-500">mg/dL</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormState({ open: true, mode: 'edit', reading: item })}
                      aria-label={`Edit ${item.slotLabel} reading on ${item.readingDate}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.slotLabel} reading on ${item.readingDate}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-5 py-3 sm:flex-row">
            <p className="text-xs text-slate-500">
              Showing page <span className="font-medium text-slate-900">{pagination.page}</span> of{' '}
              <span className="font-medium text-slate-900">{Math.max(pagination.totalPages, 1)}</span>{' '}
              ({pagination.total} total)
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      <ReadingFormModal
        open={formState.open}
        mode={formState.mode}
        defaultDate={today}
        initialReading={formState.reading}
        isSaving={isCreating || isUpdating}
        onSubmitReading={handleSubmitReading}
        onClose={() => setFormState((prev) => ({ ...prev, open: false }))}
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
