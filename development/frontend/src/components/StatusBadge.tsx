import type { CatStatus } from '../types/kmerch';

const STATUS_STYLES: Record<CatStatus, { label: string; className: string }> = {
  AVAILABLE: {
    label: '● Tersedia',
    className: 'bg-status-available-bg text-status-available-text',
  },
  RESERVED: {
    label: '● Sedang Dipesan',
    className: 'bg-status-reserved-bg text-status-reserved-text',
  },
  SOLD: {
    label: '● Terjual',
    className: 'bg-status-sold-bg text-status-sold-text',
  },
};

export function StatusBadge({ status }: { status: CatStatus }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.AVAILABLE;
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
