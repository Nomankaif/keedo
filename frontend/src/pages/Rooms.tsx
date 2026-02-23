import { useEffect, useState } from 'react';
import { Search, XCircle, Flag, Eye } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Rooms() {
    const [rooms, setRooms] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [flagModal, setFlagModal] = useState<string | null>(null);
    const [flagReason, setFlagReason] = useState('');
    const [detailModal, setDetailModal] = useState<any>(null);

    const fetchRooms = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 20 };
            if (statusFilter) params.status = statusFilter;
            const { data } = await api.get('/rooms', { params });
            setRooms(data.data); setMeta(data.meta || {});
        } catch { toast.error('Failed to load rooms'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchRooms(); }, [page, statusFilter]);

    const closeRoom = async (id: string) => {
        if (!confirm('Close this room?')) return;
        try { await api.patch(`/rooms/${id}/close`); toast.success('Room closed'); fetchRooms(); }
        catch { toast.error('Failed'); }
    };

    const flagRoom = async () => {
        if (!flagModal || !flagReason) return;
        try { await api.patch(`/rooms/${flagModal}/flag`, { reason: flagReason }); toast.success('Room flagged'); setFlagModal(null); setFlagReason(''); fetchRooms(); }
        catch { toast.error('Failed'); }
    };

    const viewDetail = async (id: string) => {
        try { const { data } = await api.get(`/rooms/${id}`); setDetailModal(data.data); }
        catch { toast.error('Failed to load room'); }
    };

    return (
        <div className="space-y-6">
            <h1 className="page-title">Rooms</h1>
            <div className="card flex flex-wrap gap-3 items-center">
                <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="">All Status</option>
                    {['open', 'full', 'finalized', 'cancelled', 'completed'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead><tr className="border-b border-surface-700/50">
                            {['Sport', 'City', 'Creator', 'Players', 'Status', 'Created', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                        </tr></thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                            ) : rooms.map(r => (
                                <tr key={r._id} className="table-row">
                                    <td className="table-cell font-medium capitalize">{r.sport}</td>
                                    <td className="table-cell text-surface-400">{r.city}</td>
                                    <td className="table-cell text-surface-400">{r.createdBy?.name || '—'}</td>
                                    <td className="table-cell">{r.currentPlayers}/{r.maxPlayers}</td>
                                    <td className="table-cell"><StatusBadge status={r.status} /></td>
                                    <td className="table-cell text-surface-400">{new Date(r.createdAt).toLocaleDateString()}</td>
                                    <td className="table-cell">
                                        <div className="flex gap-1">
                                            <button onClick={() => viewDetail(r._id)} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400"><Eye className="w-4 h-4" /></button>
                                            <button onClick={() => setFlagModal(r._id)} className="p-1.5 rounded-lg hover:bg-amber-500/10 text-surface-400 hover:text-amber-400"><Flag className="w-4 h-4" /></button>
                                            {r.status !== 'cancelled' && <button onClick={() => closeRoom(r._id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400"><XCircle className="w-4 h-4" /></button>}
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

            <Modal open={!!flagModal} onClose={() => setFlagModal(null)} title="Flag Room">
                <div className="space-y-3">
                    <label className="label">Reason</label>
                    <textarea className="input" rows={3} value={flagReason} onChange={e => setFlagReason(e.target.value)} placeholder="Why is this room being flagged?" />
                    <button className="btn-primary w-full" onClick={flagRoom}>Submit Flag</button>
                </div>
            </Modal>

            <Modal open={!!detailModal} onClose={() => setDetailModal(null)} title="Room Details" wide>
                {detailModal && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><p className="text-surface-400">Sport</p><p className="capitalize font-medium">{detailModal.room?.sport}</p></div>
                            <div><p className="text-surface-400">City</p><p className="font-medium">{detailModal.room?.city}</p></div>
                            <div><p className="text-surface-400">Players</p><p className="font-medium">{detailModal.room?.currentPlayers}/{detailModal.room?.maxPlayers}</p></div>
                            <div><p className="text-surface-400">Status</p><StatusBadge status={detailModal.room?.status} /></div>
                        </div>
                        <div><p className="text-surface-400 text-sm mb-1">Description</p><p className="text-sm">{detailModal.room?.description || 'No description'}</p></div>
                        <div>
                            <p className="text-surface-400 text-sm mb-2">Members ({detailModal.members?.length || 0})</p>
                            <div className="space-y-2">
                                {(detailModal.members || []).map((m: any) => (
                                    <div key={m._id} className="flex items-center gap-3 p-2 rounded-lg bg-surface-700/30">
                                        <div className="w-7 h-7 rounded-lg bg-primary-500/20 flex items-center justify-center text-primary-400 text-xs font-bold">{m.userId?.name?.charAt(0)}</div>
                                        <span className="text-sm">{m.userId?.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
