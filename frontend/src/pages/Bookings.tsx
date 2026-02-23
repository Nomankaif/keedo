import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Bookings() {
    const [tab, setTab] = useState<'grounds' | 'trainers'>('grounds');
    const [bookings, setBookings] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [detailModal, setDetailModal] = useState<any>(null);
    const [statusModal, setStatusModal] = useState<{ id: string; type: string } | null>(null);
    const [newStatus, setNewStatus] = useState('');
    const [cancelReason, setCancelReason] = useState('');

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 20 };
            if (statusFilter) params.status = statusFilter;
            const { data } = await api.get(`/bookings/${tab}`, { params });
            setBookings(data.data); setMeta(data.meta || {});
        } catch { toast.error('Failed to load bookings'); }
        finally { setLoading(false); }
    };

    useEffect(() => { setPage(1); }, [tab]);
    useEffect(() => { fetchBookings(); }, [page, tab, statusFilter]);

    const viewDetail = async (id: string) => {
        try { const { data } = await api.get(`/bookings/${tab}/${id}`); setDetailModal(data.data); }
        catch { toast.error('Failed to load booking'); }
    };

    const updateStatus = async () => {
        if (!statusModal || !newStatus) return;
        try {
            await api.patch(`/bookings/${statusModal.type}/${statusModal.id}/status`, { status: newStatus, cancelReason: newStatus === 'cancelled' ? cancelReason : undefined });
            toast.success('Status updated');
            setStatusModal(null); setNewStatus(''); setCancelReason('');
            fetchBookings();
        } catch { toast.error('Failed'); }
    };

    return (
        <div className="space-y-6">
            <h1 className="page-title">Bookings</h1>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-surface-800 rounded-xl w-fit">
                {(['grounds', 'trainers'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`px-5 py-2 rounded-lg text-sm font-medium transition-all capitalize ${tab === t ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25' : 'text-surface-400 hover:text-surface-200'}`}>{t}</button>
                ))}
            </div>

            <div className="card flex flex-wrap gap-3 items-center">
                <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="">All Status</option>
                    {['pending', 'confirmed', 'completed', 'cancelled', 'refunded'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead><tr className="border-b border-surface-700/50">
                            {['ID', tab === 'grounds' ? 'Ground' : 'Trainer', 'User', 'Amount', 'Status', 'Date', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                        </tr></thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                            ) : bookings.length === 0 ? (
                                <tr><td colSpan={7} className="table-cell text-center py-12 text-surface-500">No bookings found</td></tr>
                            ) : bookings.map(b => (
                                <tr key={b._id} className="table-row">
                                    <td className="table-cell text-xs text-surface-500 font-mono">{b._id?.slice(-6)}</td>
                                    <td className="table-cell font-medium">{tab === 'grounds' ? (b.groundId?.name || '—') : (b.trainerId?.userId?.name || '—')}</td>
                                    <td className="table-cell text-surface-400">{b.userId?.name || '—'}</td>
                                    <td className="table-cell text-surface-300">₹{b.totalAmount}</td>
                                    <td className="table-cell"><StatusBadge status={b.status} /></td>
                                    <td className="table-cell text-surface-400">{new Date(b.createdAt).toLocaleDateString()}</td>
                                    <td className="table-cell">
                                        <div className="flex gap-1">
                                            <button onClick={() => viewDetail(b._id)} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400"><Eye className="w-4 h-4" /></button>
                                            <button onClick={() => setStatusModal({ id: b._id, type: tab })} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-amber-400 text-xs font-medium">Status</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {meta.totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-surface-700/50">
                        <p className="text-sm text-surface-400">Page {meta.page} of {meta.totalPages}</p>
                        <div className="flex gap-2">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={!meta.hasPrev} className="btn-secondary text-xs">Previous</button>
                            <button onClick={() => setPage(p => p + 1)} disabled={!meta.hasNext} className="btn-secondary text-xs">Next</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Detail Modal */}
            <Modal open={!!detailModal} onClose={() => setDetailModal(null)} title="Booking Details" wide>
                {detailModal && (
                    <div className="space-y-4 text-sm">
                        <div className="grid grid-cols-2 gap-4">
                            <div><p className="text-surface-400">Amount</p><p className="font-medium text-lg">₹{detailModal.totalAmount}</p></div>
                            <div><p className="text-surface-400">Status</p><StatusBadge status={detailModal.status} /></div>
                            <div><p className="text-surface-400">User</p><p className="font-medium">{detailModal.userId?.name} ({detailModal.userId?.email})</p></div>
                            <div><p className="text-surface-400">Created</p><p className="font-medium">{new Date(detailModal.createdAt).toLocaleString()}</p></div>
                        </div>
                        {detailModal.timeline && detailModal.timeline.length > 0 && (
                            <div><p className="text-surface-400 mb-2">Timeline</p>
                                <div className="space-y-2">{detailModal.timeline.map((t: any, i: number) => (
                                    <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-surface-700/30">
                                        <div className="w-2 h-2 rounded-full bg-primary-500" />
                                        <span className="font-medium">{t.action}</span>
                                        <span className="text-surface-400 text-xs">{new Date(t.at).toLocaleString()}</span>
                                    </div>
                                ))}</div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Status Change Modal */}
            <Modal open={!!statusModal} onClose={() => setStatusModal(null)} title="Change Booking Status">
                <div className="space-y-4">
                    <select className="input" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                        <option value="">Select Status</option>
                        {['confirmed', 'completed', 'cancelled', 'refunded'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {newStatus === 'cancelled' && <textarea className="input" rows={2} value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Reason for cancellation" />}
                    <button className="btn-primary w-full" onClick={updateStatus} disabled={!newStatus}>Update Status</button>
                </div>
            </Modal>
        </div>
    );
}
