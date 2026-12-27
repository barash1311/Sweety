import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SlotCard } from '../src/components/dashboard/SlotCard.jsx';

describe('SlotCard', () => {
  it('shows recorded reading value and triggers edit/delete callbacks', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const reading = {
      id: '1',
      slot: 'MORNING_FASTING',
      value: 96,
      readingDate: '2026-10-15',
    };

    render(
      <SlotCard
        slot="MORNING_FASTING"
        reading={reading}
        onAdd={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText('Morning (fasting)')).toBeInTheDocument();
    expect(screen.getByText(/96/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit morning \(fasting\) reading/i }));
    expect(onEdit).toHaveBeenCalledWith(reading);

    await user.click(screen.getByRole('button', { name: /delete morning \(fasting\) reading/i }));
    expect(onDelete).toHaveBeenCalledWith(reading);
  });

  it('shows Add reading action for empty slot', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();

    render(
      <SlotCard
        slot="AFTER_DINNER"
        reading={null}
        onAdd={onAdd}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(onAdd).toHaveBeenCalledWith('AFTER_DINNER');
  });
});
