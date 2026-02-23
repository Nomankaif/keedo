import { useEffect, useState } from 'react';
import { Plus, Eye, Edit2, DollarSign } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Disputes() {
    const [tickets, setTickets] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [loading, setLoading] = useState(true);
    const [createModal, setCreateModal] = useState(false);
    const [detailModal, setDetailModal] = useState<any>(null);
    const [editModal, setEditModal] = useState<any>(null);
    const [refundModal, setRefundModal] = useState<string | null>(null);
    const [form, setForm] = useState({ title: '', description: '', priority: 'medium' as string, bookingType: '' as string });
    const [editForm, setEditForm] = useState({ status: '', note: '', assignedTo: '' });
    const [refundAmount, setRefundAmount] = useState('');

    const fetchTickets = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 20 };
            if (statusFilter) params.status = statusFilter;
            if (priorityFilter) params.priority = priorityFilter;
            const { data } = await api.get('/disputes', { params });
            setTickets(data.data); setMeta(data.meta || {});
        } catch { toast.error('Failed to load tickets'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchTickets(); }, [page, statusFilter, priorityFilter]);

    const createTicket = async () => {
        try {
            await api.post('/disputes', form);
            toast.success('Ticket created');
            setCreateModal(false);
            setForm({ title: '', description: '', priority: 'medium', bookingType: '' });
            fetchTickets();
        } catch { toast.error('Failed'); }
    };

    const viewDetail = async (id: string) => {
        try { const { data } = await api.get(`/disputes/${id}`); setDetailModal(data.data); }
        catch { toast.error('Failed to load ticket'); }
    };

    const updateTicket = async () => {
        if (!editModal) return;
        try {
            const body: any = {};
            if (editForm.status) body.status = editForm.status;
            if (editForm.note) body.note = editForm.note;
            if (editForm.assignedTo) body.assignedTo = editForm.assignedTo;
            await api.patch(`/disputes/${editModal._id}`, body);
            toast.success('Ticket updated');
            setEditModal(null); setEditForm({ status: '', note: '', assignedTo: '' });
            fetchTickets();
        } catch { toast.error('Failed'); }
    };

    const refund = async () => {
        if (!refundModal) return;
        try {
            await api.post(`/disputes/${refundModal}/refund`, { refundAmount: parseFloat(refundAmount) });
            toast.success('Refund initiated');
            setRefundModal(null); setRefundAmount('');
            fetchTickets();
        } catch { toast.error('Failed'); }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="page-title">Disputes</h1>
                <button className="btn-primary" onClick={() => setCreateModal(true)}><Plus className="w-4 h-4" /> New Ticket</button>
            </div>

            <div className="card flex flex-wrap gap-3 items-center">
                <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="">All Status</option>
                    {['open', 'inProgress', 'resolved', 'closed'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className="input w-auto" value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value); setPage(1); }}>
                    <option value="">All Priority</option>
                    {['low', 'medium', 'high'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
            </div>

            <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead><tr className="border-b border-surface-700/50">
                            {['Title', 'Priority', 'Status', 'Created By', 'Assigned To', 'Created', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                        </tr></thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={7} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                            ) : tickets.map(t => (
                                <tr key={t._id} className="table-row">
                                    <td className="table-cell font-medium">{t.title}</td>
                                    <td className="table-cell"><StatusBadge status={t.priority} /></td>
                                    <td className="table-cell"><StatusBadge status={t.status} /></td>
                                    <td className="table-cell text-surface-400">{t.createdBy?.name || '—'}</td>
                                    <td className="table-cell text-surface-400">{t.assignedTo?.name || 'Unassigned'}</td>
                                    <td className="table-cell text-surface-400">{new Date(t.createdAt).toLocaleDateString()}</td>
                                    <td className="table-cell">
                                        <div className="flex gap-1">
                                            <button onClick={() => viewDetail(t._id)} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400"><Eye className="w-4 h-4" /></button>
                                            <button onClick={() => { setEditModal(t); setEditForm({ status: t.status, note: '', assignedTo: '' }); }} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-amber-400"><Edit2 className="w-4 h-4" /></button>
                                            {!t.refundInitiated && <button onClick={() => setRefundModal(t._id)} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-surface-400 hover:text-emerald-400"><DollarSign className="w-4 h-4" /></button>}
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

            {/* Create Modal */}
            <Modal open={createModal} onClose={() => setCreateModal(false)} title="New Dispute Ticket">
                <div className="space-y-4">
                    <div><label className="label">Title</label><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
                    <div><label className="label">Description</label><textarea className="input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
                    <div className="grid grid-cols-2 gap-3">
                        <div><label className="label">Priority</label><select className="input" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
                        <div><label className="label">Booking Type</label><select className="input" value={form.bookingType} onChange={e => setForm({ ...form, bookingType: e.target.value })}><option value="">N/A</option><option value="ground">Ground</option><option value="trainer">Trainer</option></select></div>
                    </div>
                    <button className="btn-primary w-full" onClick={createTicket}>Create Ticket</button>
                </div>
            </Modal>

            {/* Detail Modal */}
            <Modal open={!!detailModal} onClose={() => setDetailModal(null)} title="Ticket Details" wide>
                {detailModal && (
                    <div className="space-y-4 text-sm">
                        <div className="grid grid-cols-2 gap-4">
                            <div><p className="text-surface-400">Title</p><p className="font-medium">{detailModal.title}</p></div>
                            <div><p className="text-surface-400">Priority</p><StatusBadge status={detailModal.priority} /></div>
                            <div><p className="text-surface-400">Status</p><StatusBadge status={detailModal.status} /></div>
                            <div><p className="text-surface-400">Created By</p><p className="font-medium">{detailModal.createdBy?.name}</p></div>
                        </div>
                        <div><p className="text-surface-400 mb-1">Description</p><p>{detailModal.description}</p></div>
                        {detailModal.refundInitiated && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20"><p className="text-emerald-400 font-medium">Refund: ₹{detailModal.refundAmount}</p></div>}
                        {detailModal.notes?.length > 0 && (
                            <div><p className="text-surface-400 mb-2">Notes</p>
                                <div className="space-y-2">{detailModal.notes.map((n: any, i: number) => (
                                    <div key={i} className="p-3 rounded-xl bg-surface-700/30"><p>{n.content}</p><p className="text-xs text-surface-400 mt-1">{new Date(n.at).toLocaleString()}</p></div>
                                ))}</div>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Edit Modal */}
            <Modal open={!!editModal} onClose={() => setEditModal(null)} title="Update Ticket">
                <div className="space-y-4">
                    <div><label className="label">Status</label><select className="input" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}>{['open', 'inProgress', 'resolved', 'closed'].map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                    <div><label className="label">Add Note</label><textarea className="input" rows={2} value={editForm.note} onChange={e => setEditForm({ ...editForm, note: e.target.value })} placeholder="Optional note..." /></div>
                    <button className="btn-primary w-full" onClick={updateTicket}>Update</button>
                </div>
            </Modal>

            {/* Refund Modal */}
            <Modal open={!!refundModal} onClose={() => setRefundModal(null)} title="Initiate Refund">
                <div className="space-y-4">
                    <div><label className="label">Refund Amount (₹)</label><input type="number" className="input" value={refundAmount} onChange={e => setRefundAmount(e.target.value)} min="0" /></div>
                    <button className="btn-primary w-full" onClick={refund} disabled={!refundAmount}>Process Refund</button>
                </div>
            </Modal>
        </div>
    );
}
