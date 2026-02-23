const statusColors: Record<string, string> = {
    active: 'badge-green', confirmed: 'badge-green', completed: 'badge-green', open: 'badge-green', paid: 'badge-green', resolved: 'badge-green',
    pending: 'badge-yellow', processing: 'badge-yellow', inProgress: 'badge-yellow',
    blocked: 'badge-red', cancelled: 'badge-red', failed: 'badge-red', suspended: 'badge-red', closed: 'badge-red', refunded: 'badge-red',
    full: 'badge-blue', finalized: 'badge-blue',
    high: 'badge-red', medium: 'badge-yellow', low: 'badge-blue',
};

export default function StatusBadge({ status }: { status: string }) {
    return <span className={statusColors[status] || 'badge-gray'}>{status}</span>;
}
