import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, ShieldCheck, ShieldOff, Eye } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import toast from 'react-hot-toast';

export default function Users() {
    const [users, setUsers] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [loading, setLoading] = useState(true);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 20 };
            if (search) params.search = search;
            if (roleFilter) params.role = roleFilter;
            if (statusFilter) params.status = statusFilter;
            const { data } = await api.get('/users', { params });
            setUsers(data.data);
            setMeta(data.meta || {});
        } catch { toast.error('Failed to load users'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchUsers(); }, [page, roleFilter, statusFilter]);

    const toggleBlock = async (id: string, currentStatus: string) => {
        try {
            const action = currentStatus === 'blocked' ? 'unblock' : 'block';
            await api.patch(`/users/${id}/${action}`);
            toast.success(`User ${action}ed`);
            fetchUsers();
        } catch { toast.error('Action failed'); }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="page-title">Users</h1>
                    <p className="text-surface-400 text-sm mt-1">{meta.total ?? 0} total users</p>
                </div>
            </div>

            {/* Filters */}
            <div className="card flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                    <input className="input pl-10" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && fetchUsers()} />
                </div>
                <select className="input w-auto" value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}>
                    <option value="">All Roles</option>
                    {['SuperAdmin', 'Support', 'GroundOwner', 'Trainer', 'User'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="blocked">Blocked</option>
                </select>
            </div>

            {/* Table */}
            <div className="card p-0 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-surface-700/50">
                                {['Name', 'Email', 'Role', 'City', 'Status', 'Actions'].map(h => <th key={h} className="table-head px-4 py-3 text-left">{h}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="table-cell text-center py-12"><div className="w-6 h-6 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></td></tr>
                            ) : users.length === 0 ? (
                                <tr><td colSpan={6} className="table-cell text-center py-12 text-surface-500">No users found</td></tr>
                            ) : users.map(u => (
                                <tr key={u._id} className="table-row">
                                    <td className="table-cell font-medium flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold">{u.name?.charAt(0)}</div>
                                        {u.name}
                                    </td>
                                    <td className="table-cell text-surface-400">{u.email}</td>
                                    <td className="table-cell"><span className="badge-purple">{u.role}</span></td>
                                    <td className="table-cell text-surface-400">{u.city || '—'}</td>
                                    <td className="table-cell"><StatusBadge status={u.status} /></td>
                                    <td className="table-cell">
                                        <div className="flex items-center gap-2">
                                            <Link to={`/users/${u._id}`} className="p-1.5 rounded-lg hover:bg-surface-700 text-surface-400 hover:text-primary-400 transition-colors"><Eye className="w-4 h-4" /></Link>
                                            <button onClick={() => toggleBlock(u._id, u.status)} className={`p-1.5 rounded-lg transition-colors ${u.status === 'blocked' ? 'hover:bg-emerald-500/10 text-surface-400 hover:text-emerald-400' : 'hover:bg-red-500/10 text-surface-400 hover:text-red-400'}`}>
                                                {u.status === 'blocked' ? <ShieldCheck className="w-4 h-4" /> : <ShieldOff className="w-4 h-4" />}
                                            </button>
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
        </div>
    );
}
