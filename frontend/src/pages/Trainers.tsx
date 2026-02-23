import { useEffect, useState } from 'react';
import { Eye, CheckCircle, XCircle } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Trainers() {
    const [trainers, setTrainers] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [detailModal, setDetailModal] = useState<any>(null);

    const fetchTrainers = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 20 };
            if (statusFilter) params.status = statusFilter;
            const { data } = await api.get('/trainers', { params });
            setTrainers(data.data); setMeta(data.meta || {});
        } catch { toast.error('Failed to load trainers'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchTrainers(); }, [page, statusFilter]);

    const changeStatus = async (id: string, status: string) => {
        try { await api.patch(`/trainers/${id}/status`, { status }); toast.success(`Trainer ${status}`); fetchTrainers(); }
        catch { toast.error('Failed'); }
    };

    const viewDetail = async (id: string) => {
        try { const { data } = await api.get(`/trainers/${id}`); setDetailModal(data.data); }
        catch { toast.error('Failed to load trainer'); }
    };

    return (
        <div className="space-y-6">
            <h1 className="page-title">Trainers</h1>
            <div className="card flex flex-wrap gap-3 items-center">
                <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="">All Status</option>
                    {['pending', 'active', 'suspended'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead><tr className="border-b border-surface-700/50">
                            {['Name', 'Specialties', 'Rate', 'Areas', 'Rating', 'Status', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                        </tr></thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                            ) : trainers.map(t => (
                                <tr key={t._id} className="table-row">
                                    <td className="table-cell font-medium">{t.userId?.name || '—'}</td>
                                    <td className="table-cell"><div className="flex gap-1 flex-wrap">{(t.specialties || []).slice(0, 2).map((s: string) => <span key={s} className="badge-blue text-xs">{s}</span>)}</div></td>
                                    <td className="table-cell text-surface-300">₹{t.hourlyRate}/hr</td>
                                    <td className="table-cell text-surface-400">{(t.serviceAreas || []).join(', ') || '—'}</td>
                                    <td className="table-cell"><span className="text-amber-400">★</span> {t.avgRating?.toFixed(1) || 'N/A'}</td>
                                    <td className="table-cell"><StatusBadge status={t.status} /></td>
                                    <td className="table-cell">
                                        <div className="flex gap-1">
                                            <button onClick={() => viewDetail(t._id)} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400"><Eye className="w-4 h-4" /></button>
                                            {t.status !== 'active' && <button onClick={() => changeStatus(t._id, 'active')} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-surface-400 hover:text-emerald-400"><CheckCircle className="w-4 h-4" /></button>}
                                            {t.status !== 'suspended' && <button onClick={() => changeStatus(t._id, 'suspended')} className="p-1.5 rounded-lg hover:bg-amber-500/10 text-surface-400 hover:text-amber-400"><XCircle className="w-4 h-4" /></button>}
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

            <Modal open={!!detailModal} onClose={() => setDetailModal(null)} title="Trainer Details" wide>
                {detailModal && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><p className="text-surface-400">Name</p><p className="font-medium">{detailModal.userId?.name}</p></div>
                            <div><p className="text-surface-400">Email</p><p className="font-medium">{detailModal.userId?.email}</p></div>
                            <div><p className="text-surface-400">Hourly Rate</p><p className="font-medium">₹{detailModal.hourlyRate}</p></div>
                            <div><p className="text-surface-400">Session Duration</p><p className="font-medium">{detailModal.sessionDuration} min</p></div>
                            <div><p className="text-surface-400">Rating</p><p className="font-medium"><span className="text-amber-400">★</span> {detailModal.avgRating?.toFixed(1) || 'N/A'} ({detailModal.totalReviews || 0} reviews)</p></div>
                            <div><p className="text-surface-400">Status</p><StatusBadge status={detailModal.status} /></div>
                        </div>
                        <div><p className="text-surface-400 text-sm mb-1">Bio</p><p className="text-sm">{detailModal.bio}</p></div>
                        <div><p className="text-surface-400 text-sm mb-1">Specialties</p><div className="flex gap-2 flex-wrap">{(detailModal.specialties || []).map((s: string) => <span key={s} className="badge-blue">{s}</span>)}</div></div>
                        <div><p className="text-surface-400 text-sm mb-1">Service Areas</p><div className="flex gap-2 flex-wrap">{(detailModal.serviceAreas || []).map((a: string) => <span key={a} className="badge-gray">{a}</span>)}</div></div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
