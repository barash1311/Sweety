import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '../common/Modal.jsx';
import { Input } from '../common/Input.jsx';
import { Button } from '../common/Button.jsx';
import { Alert } from '../common/Alert.jsx';
import { getTodayDateString } from '../../utils/dates.js';
import { READING_SLOTS, SLOT_META } from '../../utils/slots.js';
import { readingFormSchema } from '../../validations/readingValidation.js';

export function ReadingFormModal({
  open,
  mode = 'create',
  defaultDate,
  defaultSlot,
  occupiedSlots = [],
  initialReading = null,
  isSaving = false,
  onSubmitReading,
  onClose,
}) {
  const today = getTodayDateString();
  const [serverError, setServerError] = useState('');

  const isEdit = mode === 'edit' && Boolean(initialReading);

  const pickInitialSlot = () => {
    if (isEdit) return initialReading.slot;
    if (defaultSlot && !occupiedSlots.includes(defaultSlot)) return defaultSlot;
    return READING_SLOTS.find((slot) => !occupiedSlots.includes(slot)) || READING_SLOTS[0];
  };

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(readingFormSchema),
    defaultValues: {
      readingDate: isEdit ? initialReading.readingDate : defaultDate || today,
      slot: pickInitialSlot(),
      value: isEdit ? String(initialReading.value) : '',
    },
  });

  const watchedDate = watch('readingDate');
  const activeOccupiedSlots =
    !isEdit && watchedDate === (defaultDate || today) ? occupiedSlots : [];

  useEffect(() => {
    if (open) {
      reset({
        readingDate: isEdit ? initialReading.readingDate : defaultDate || today,
        slot: pickInitialSlot(),
        value: isEdit ? String(initialReading.value) : '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, initialReading?.id, defaultDate, defaultSlot]);

  const busy = isSaving || isSubmitting;

  const handleClose = () => {
    setServerError('');
    onClose();
  };

  const handleValidSubmit = async (values) => {
    setServerError('');
    try {
      await onSubmitReading({
        readingDate: values.readingDate,
        slot: values.slot,
        value: Number(values.value.trim()),
      });
      handleClose();
    } catch (err) {
      setServerError(err?.message || 'Unable to save reading. Please try again.');
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? 'Edit reading' : 'Add reading'}
      description={
        isEdit
          ? 'Update the date, time slot, or glucose measurement.'
          : 'Record a blood glucose measurement in mg/dL.'
      }
      onClose={handleClose}
    >
      {serverError && (
        <Alert variant="error" className="mb-4">
          {serverError}
        </Alert>
      )}

      <form onSubmit={handleSubmit(handleValidSubmit)} noValidate className="space-y-4">
        <Input
          id="reading-date"
          label="Reading date"
          type="date"
          max={today}
          error={errors.readingDate?.message}
          {...register('readingDate')}
        />

        <div className="space-y-1.5">
          <label htmlFor="reading-slot" className="block text-sm font-medium text-slate-700">
            Time slot
          </label>
          <select
            id="reading-slot"
            aria-invalid={errors.slot ? 'true' : 'false'}
            className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
            {...register('slot')}
          >
            {READING_SLOTS.map((slot) => {
              const occupied =
                !isEdit && activeOccupiedSlots.includes(slot) && slot !== defaultSlot;
              return (
                <option key={slot} value={slot} disabled={occupied}>
                  {SLOT_META[slot].label}
                  {occupied ? ' (recorded)' : ''}
                </option>
              );
            })}
          </select>
          {errors.slot?.message && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {errors.slot.message}
            </p>
          )}
        </div>

        <Input
          id="reading-value"
          label="Glucose value (mg/dL)"
          type="text"
          inputMode="numeric"
          placeholder="e.g. 125"
          autoComplete="off"
          helperText="Enter a whole number between 40 and 600 mg/dL."
          error={errors.value?.message}
          {...register('value')}
        />

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving...' : isEdit ? 'Save changes' : 'Save reading'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
