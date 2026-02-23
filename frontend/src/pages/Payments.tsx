import { useEffect, useState } from 'react';
import { Download, Settings, ArrowRightCircle, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import toast from 'react-hot-toast';

export default function Payments() {
    const [tab, setTab] = useState<'payments' | 'payouts' | 'commission'>('payments');
    const [payments, setPayments] = useState<any[]>([]);
    const [payouts, setPayouts] = useState<any[]>([]);
    const [pMeta, setPMeta] = useState<any>({});
    const [poMeta, setPoMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [commission, setCommission] = useState<any>(null);
    const [newRate, setNewRate] = useState('');

    const fetchPayments = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/payments', { params: { page, limit: 20 } });
            setPayments(data.data); setPMeta(data.meta || {});
        } catch { } finally { setLoading(false); }
    };

    const fetchPayouts = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/payments/payouts', { params: { page, limit: 20 } });
            setPayouts(data.data); setPoMeta(data.meta || {});
        } catch { } finally { setLoading(false); }
    };

    const fetchCommission = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/payments/commission');
            setCommission(data.data);
            setNewRate(data.data.globalRate?.toString() || '10');
        } catch { } finally { setLoading(false); }
    };

    useEffect(() => { setPage(1); }, [tab]);
    useEffect(() => {
        if (tab === 'payments') fetchPayments();
        else if (tab === 'payouts') fetchPayouts();
        else fetchCommission();
    }, [page, tab]);

    const processPayout = async (id: string) => {
        try { await api.post(`/payments/payouts/${id}/process`); toast.success('Processing'); fetchPayouts(); }
        catch { toast.error('Failed'); }
    };

    const completePayout = async (id: string) => {
        try { await api.post(`/payments/payouts/${id}/complete`); toast.success('Completed'); fetchPayouts(); }
        catch { toast.error('Failed'); }
    };

    const exportCSV = async () => {
        try {
            const res = await api.get('/payments/payouts/export', { responseType: 'blob' });
            const url = URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a'); a.href = url; a.download = 'payouts.csv'; a.click();
            toast.success('Exported');
        } catch { toast.error('Export failed'); }
    };

    const updateCommission = async () => {
        try {
            await api.put('/payments/commission', { globalRate: parseFloat(newRate) });
            toast.success('Commission updated');
            fetchCommission();
        } catch { toast.error('Failed'); }
    };

    return (
        <div className="space-y-6">
            <h1 className="page-title">Payments & Payouts</h1>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-surface-800 rounded-xl w-fit">
                {(['payments', 'payouts', 'commission'] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`px-5 py-2 rounded-lg text-sm font-medium transition-all capitalize ${tab === t ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/25' : 'text-surface-400 hover:text-surface-200'}`}>{t}</button>
                ))}
            </div>

            {tab === 'payments' && (
                <div className="card p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead><tr className="border-b border-surface-700/50">
                                {['ID', 'Type', 'User', 'Amount', 'Commission', 'Net', 'Status', 'Date'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                            </tr></thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={8} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                                ) : payments.map(p => (
                                    <tr key={p._id} className="table-row">
                                        <td className="table-cell text-xs text-surface-500 font-mono">{p._id?.slice(-6)}</td>
                                        <td className="table-cell capitalize"><span className="badge-blue">{p.bookingType}</span></td>
                                        <td className="table-cell text-surface-400">{p.userId?.name || '—'}</td>
                                        <td className="table-cell font-medium">₹{p.amount}</td>
                                        <td className="table-cell text-surface-400">₹{p.commissionAmount} ({p.commissionRate}%)</td>
                                        <td className="table-cell text-emerald-400">₹{p.netAmount}</td>
                                        <td className="table-cell"><StatusBadge status={p.status} /></td>
                                        <td className="table-cell text-surface-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {pMeta.totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-surface-700/50">
                            <p className="text-sm text-surface-400">Page {pMeta.page} of {pMeta.totalPages}</p>
                            <div className="flex gap-2">
                                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={!pMeta.hasPrev} className="btn-secondary text-xs">Previous</button>
                                <button onClick={() => setPage(p => p + 1)} disabled={!pMeta.hasNext} className="btn-secondary text-xs">Next</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {tab === 'payouts' && (
                <>
                    <div className="flex justify-end"><button onClick={exportCSV} className="btn-secondary"><Download className="w-4 h-4" /> Export CSV</button></div>
                    <div className="card p-0 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead><tr className="border-b border-surface-700/50">
                                    {['Partner', 'Type', 'Amount', 'Period', 'Status', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                                </tr></thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={6} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                                    ) : payouts.map(p => (
                                        <tr key={p._id} className="table-row">
                                            <td className="table-cell text-xs font-mono text-surface-400">{p.partnerId?.slice(-6)}</td>
                                            <td className="table-cell capitalize"><span className="badge-purple">{p.partnerType}</span></td>
                                            <td className="table-cell font-medium">₹{p.amount}</td>
                                            <td className="table-cell text-surface-400 text-xs">{new Date(p.periodStart).toLocaleDateString()} – {new Date(p.periodEnd).toLocaleDateString()}</td>
                                            <td className="table-cell"><StatusBadge status={p.status} /></td>
                                            <td className="table-cell">
                                                <div className="flex gap-1">
                                                    {p.status === 'pending' && <button onClick={() => processPayout(p._id)} className="btn-secondary text-xs py-1"><ArrowRightCircle className="w-3 h-3" /> Process</button>}
                                                    {p.status === 'processing' && <button onClick={() => completePayout(p._id)} className="btn-success text-xs py-1"><CheckCircle2 className="w-3 h-3" /> Complete</button>}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {tab === 'commission' && commission && (
                <div className="card max-w-md">
                    <h3 className="section-title mb-4 flex items-center gap-2"><Settings className="w-5 h-5 text-primary-400" /> Commission Settings</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="label">Global Commission Rate (%)</label>
                            <input type="number" className="input" value={newRate} onChange={e => setNewRate(e.target.value)} min="0" max="100" step="0.1" />
                        </div>
                        <p className="text-xs text-surface-400">Last updated: {commission.updatedAt ? new Date(commission.updatedAt).toLocaleString() : 'Never'}</p>
                        <button className="btn-primary" onClick={updateCommission}>Save Changes</button>
                    </div>
                </div>
            )}
        </div>
    );
}
