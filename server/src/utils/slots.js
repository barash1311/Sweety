export const READING_SLOTS = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

export const SLOT_LABELS = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

export const SLOT_ORDER = {
  MORNING_FASTING: 0,
  AFTER_BREAKFAST: 1,
  AFTER_LUNCH: 2,
  AFTER_DINNER: 3,
};

export function getSlotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

export function getDuplicateSlotMessage(slot) {
  const label = getSlotLabel(slot);
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}
