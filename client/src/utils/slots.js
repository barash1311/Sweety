export const READING_SLOTS = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

export const SLOT_META = {
  MORNING_FASTING: {
    key: 'MORNING_FASTING',
    label: 'Morning (fasting)',
    shortLabel: 'Fasting',
    color: '#0f766e',
  },
  AFTER_BREAKFAST: {
    key: 'AFTER_BREAKFAST',
    label: 'After breakfast',
    shortLabel: 'Breakfast',
    color: '#2563eb',
  },
  AFTER_LUNCH: {
    key: 'AFTER_LUNCH',
    label: 'After lunch',
    shortLabel: 'Lunch',
    color: '#d97706',
  },
  AFTER_DINNER: {
    key: 'AFTER_DINNER',
    label: 'After dinner',
    shortLabel: 'Dinner',
    color: '#7c3aed',
  },
};

export function getSlotLabel(slot) {
  return SLOT_META[slot]?.label || slot;
}
