import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadingFormModal } from '../src/components/readings/ReadingFormModal.jsx';
import { getTodayDateString, shiftDate } from '../src/utils/dates.js';

describe('ReadingFormModal', () => {
  const today = getTodayDateString();
  const tomorrow = shiftDate(today, 1);

  it('renders required fields and validates empty glucose value', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        onSubmitReading={onSubmit}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/reading date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/glucose value/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(['39', '601', '125.5'])('rejects invalid glucose value %s', async (invalid) => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        onSubmitReading={onSubmit}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    await user.type(input, invalid);
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('Value must be a whole number between 40 and 600 mg/dl.')
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects future reading dates', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        onSubmitReading={onSubmit}
        onClose={vi.fn()}
      />
    );

    const dateInput = screen.getByLabelText(/reading date/i);
    await user.clear(dateInput);
    await user.type(dateInput, tomorrow);
    await user.type(screen.getByLabelText(/glucose value/i), '120');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading and closes modal', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        defaultSlot="AFTER_LUNCH"
        onSubmitReading={onSubmit}
        onClose={onClose}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '145');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        readingDate: today,
        slot: 'AFTER_LUNCH',
        value: 145,
      });
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('displays duplicate slot API error and preserves entered data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new Error('You already have an After lunch reading for this date.'));

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        defaultSlot="AFTER_LUNCH"
        onSubmitReading={onSubmit}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/glucose value/i);
    await user.type(input, '142');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('You already have an After lunch reading for this date.')
    ).toBeInTheDocument();
    expect(input).toHaveValue('142');
  });

  it('displays daily reading limit error returned by backend', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new Error('You can add only 4 readings per day.'));

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        onSubmitReading={onSubmit}
        onClose={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/glucose value/i), '130');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('You can add only 4 readings per day.')).toBeInTheDocument();
  });

  it('prefills existing values in edit mode and supports cancel', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ReadingFormModal
        open={true}
        mode="edit"
        initialReading={{
          id: 'reading-1',
          readingDate: '2026-10-15',
          slot: 'MORNING_FASTING',
          value: 96,
        }}
        onSubmitReading={vi.fn()}
        onClose={onClose}
      />
    );

    expect(screen.getByLabelText(/reading date/i)).toHaveValue('2026-10-15');
    expect(screen.getByLabelText(/time slot/i)).toHaveValue('MORNING_FASTING');
    expect(screen.getByLabelText(/glucose value/i)).toHaveValue('96');

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('disables submit button while saving', () => {
    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        isSaving={true}
        onSubmitReading={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
  });

  it('re-enables slots when switching to a different date in create mode', async () => {
    const user = userEvent.setup();
    const yesterday = shiftDate(today, -1);

    render(
      <ReadingFormModal
        open={true}
        defaultDate={today}
        occupiedSlots={['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']}
        onSubmitReading={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const morningOption = screen.getByRole('option', { name: /morning \(fasting\)/i });
    expect(morningOption).toBeDisabled();

    const dateInput = screen.getByLabelText(/reading date/i);
    await user.clear(dateInput);
    await user.type(dateInput, yesterday);

    expect(screen.getByRole('option', { name: /morning \(fasting\)/i })).not.toBeDisabled();
  });
});
