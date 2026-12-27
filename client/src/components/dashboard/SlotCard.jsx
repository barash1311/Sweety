import { Pencil, Plus, Trash2 } from 'lucide-react';
import { SLOT_META } from '../../utils/slots.js';

export function SlotCard({ slot, reading, onAdd, onEdit, onDelete }) {
  const meta = SLOT_META[slot];

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5 transition-colors sm:px-5 ${
        reading
          ? 'border-slate-200 bg-white'
          : 'border-dashed border-slate-200 bg-slate-50/70'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: reading ? meta.color : '#cbd5e1' }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">{meta.label}</p>
          {reading ? (
            <p className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
              {reading.value}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dL</span>
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-500">Not recorded yet</p>
          )}
        </div>
      </div>

      {reading ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(reading)}
            aria-label={`Edit ${meta.label} reading`}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(reading)}
            aria-label={`Delete ${meta.label} reading`}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onAdd(slot)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-teal-700 transition-colors hover:border-teal-200 hover:bg-teal-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add reading</span>
        </button>
      )}
    </div>
  );
}
