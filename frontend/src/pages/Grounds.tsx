import { useEffect, useState } from 'react';
import { Search, Plus, Eye, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Grounds() {
    const [grounds, setGrounds] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [detailModal, setDetailModal] = useState<any>(null);
    const [slotsModal, setSlotsModal] = useState<any>(null);
    const [slots, setSlots] = useState<any[]>([]);

    const fetchGrounds = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 20 };
            if (statusFilter) params.status = statusFilter;
            const { data } = await api.get('/grounds', { params });
            setGrounds(data.data); setMeta(data.meta || {});
        } catch { toast.error('Failed to load grounds'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchGrounds(); }, [page, statusFilter]);

    const changeStatus = async (id: string, status: string) => {
        try { await api.patch(`/grounds/${id}/status`, { status }); toast.success(`Ground ${status}`); fetchGrounds(); }
        catch { toast.error('Failed'); }
    };

    const deleteGround = async (id: string) => {
        if (!confirm('Delete this ground?')) return;
        try { await api.delete(`/grounds/${id}`); toast.success('Ground deleted'); fetchGrounds(); }
        catch { toast.error('Failed'); }
    };

    const viewSlots = async (id: string) => {
        setSlotsModal(id);
        try { const { data } = await api.get(`/grounds/${id}/slots`); setSlots(data.data); }
        catch { toast.error('Failed to load slots'); }
    };

    return (
        <div className="space-y-6">
            <h1 className="page-title">Grounds</h1>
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
                            {['Name', 'City', 'Sports', 'Owner', 'Status', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                        </tr></thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                            ) : grounds.map(g => (
                                <tr key={g._id} className="table-row">
                                    <td className="table-cell font-medium">{g.name}</td>
                                    <td className="table-cell text-surface-400">{g.city}</td>
                                    <td className="table-cell">
                                        <div className="flex gap-1 flex-wrap">{(g.sports || []).map((s: string) => <span key={s} className="badge-blue text-xs capitalize">{s}</span>)}</div>
                                    </td>
                                    <td className="table-cell text-surface-400">{g.ownerId?.name || '—'}</td>
                                    <td className="table-cell"><StatusBadge status={g.status} /></td>
                                    <td className="table-cell">
                                        <div className="flex gap-1">
                                            <button onClick={() => setDetailModal(g)} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400"><Eye className="w-4 h-4" /></button>
                                            <button onClick={() => viewSlots(g._id)} className="p-1.5 rounded-lg hover:bg-blue-500/10 text-surface-400 hover:text-blue-400 text-xs font-medium">Slots</button>
                                            {g.status !== 'active' && <button onClick={() => changeStatus(g._id, 'active')} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-surface-400 hover:text-emerald-400"><CheckCircle className="w-4 h-4" /></button>}
                                            {g.status !== 'suspended' && <button onClick={() => changeStatus(g._id, 'suspended')} className="p-1.5 rounded-lg hover:bg-amber-500/10 text-surface-400 hover:text-amber-400"><XCircle className="w-4 h-4" /></button>}
                                            <button onClick={() => deleteGround(g._id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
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

            <Modal open={!!detailModal} onClose={() => setDetailModal(null)} title="Ground Details" wide>
                {detailModal && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><p className="text-surface-400">Name</p><p className="font-medium">{detailModal.name}</p></div>
                            <div><p className="text-surface-400">City</p><p className="font-medium">{detailModal.city}</p></div>
                            <div><p className="text-surface-400">Address</p><p className="font-medium">{detailModal.address}</p></div>
                            <div><p className="text-surface-400">Status</p><StatusBadge status={detailModal.status} /></div>
                        </div>
                        <div><p className="text-surface-400 text-sm mb-1">Sports</p><div className="flex gap-2">{(detailModal.sports || []).map((s: string) => <span key={s} className="badge-blue capitalize">{s}</span>)}</div></div>
                        <div><p className="text-surface-400 text-sm mb-1">Amenities</p><div className="flex gap-2 flex-wrap">{(detailModal.amenities || []).map((a: string) => <span key={a} className="badge-gray">{a}</span>)}</div></div>
                        <div><p className="text-surface-400 text-sm mb-1">Description</p><p className="text-sm">{detailModal.description || '—'}</p></div>
                    </div>
                )}
            </Modal>

            <Modal open={!!slotsModal} onClose={() => { setSlotsModal(null); setSlots([]); }} title="Ground Slots" wide>
                <div className="space-y-2">
                    {slots.length === 0 ? <p className="text-surface-400 text-sm">No slots found</p> : slots.map((s: any) => (
                        <div key={s._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                            <div><p className="text-sm font-medium">{s.date} · {s.startTime} – {s.endTime}</p><p className="text-xs text-surface-400">₹{s.price}</p></div>
                            <div className="flex gap-2 items-center">
                                {s.isBooked ? <span className="badge-red">Booked</span> : s.isBlocked ? <span className="badge-yellow">Blocked</span> : <span className="badge-green">Available</span>}
                            </div>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    );
}
