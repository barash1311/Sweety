import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ReportSummaryCard } from '../src/components/reports/ReportSummaryCard.jsx';

describe('ReportSummaryCard', () => {
  it('renders independent empty state when count is zero', () => {
    render(
      <ReportSummaryCard
        title="Previous month report"
        report={{
          from: '2026-09-01',
          to: '2026-09-30',
          highest: null,
          lowest: null,
          average: null,
          count: 0,
        }}
      />
    );

    expect(screen.getByText('Previous month report')).toBeInTheDocument();
    expect(screen.getByText('No readings recorded')).toBeInTheDocument();
  });

  it('formats average to exactly one decimal place', () => {
    render(
      <ReportSummaryCard
        title="Daily report"
        report={{
          from: '2026-10-15',
          to: '2026-10-15',
          highest: 165,
          lowest: 95,
          average: 128,
          count: 4,
        }}
      />
    );

    expect(screen.getByText('128.0')).toBeInTheDocument();
    expect(screen.getByText('165')).toBeInTheDocument();
    expect(screen.getByText('95')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });
});
