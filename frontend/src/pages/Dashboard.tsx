import { useEffect, useState } from 'react';
import { Users, MapPin, CalendarCheck, DollarSign, TrendingUp, Activity, Dumbbell, Search } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatsCard from '../components/StatsCard';
import StatusBadge from '../components/StatusBadge';

interface KPIs { [key: string]: number | string; }

export default function Dashboard() {
    const { user } = useAuth();
    const role = user?.role;

    const [kpis, setKpis] = useState<KPIs | null>(null);
    const [bookingChart, setBookingChart] = useState<any[]>([]);
    const [revenueChart, setRevenueChart] = useState<any[]>([]);
    const [activity, setActivity] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const isAdmin = role === 'SuperAdmin' || role === 'Support';

        const promises: Promise<any>[] = [api.get('/dashboard/kpis')];
        if (isAdmin) {
            promises.push(api.get('/dashboard/charts/bookings'));
            promises.push(api.get('/dashboard/charts/revenue'));
            promises.push(api.get('/dashboard/activity'));
        }

        Promise.all(promises).then(([kRes, bRes, rRes, aRes]) => {
            setKpis(kRes.data.data);
            if (isAdmin && bRes && rRes) {
                const gTrend = bRes.data.data.groundTrend || [];
                const tTrend = bRes.data.data.trainerTrend || [];
                const allDates = [...new Set([...gTrend.map((g: any) => g._id), ...tTrend.map((t: any) => t._id)])].sort();
                setBookingChart(allDates.map(d => ({
                    date: d,
                    ground: gTrend.find((g: any) => g._id === d)?.count || 0,
                    trainer: tTrend.find((t: any) => t._id === d)?.count || 0,
                })));
                setRevenueChart((rRes.data.data || []).map((r: any) => ({ date: r._id, revenue: r.revenue })));
            }
            if (isAdmin && aRes) setActivity(aRes.data.data);
        }).catch(() => { }).finally(() => setLoading(false));
    }, [role]);

    if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;

    // ── GroundOwner Dashboard ─────────────────────────────────────────────────
    if (role === 'GroundOwner') {
        return (
            <div className="space-y-6">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="text-surface-400 text-sm mt-1">Ground Owner Overview</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatsCard title="My Grounds" value={kpis?.totalGrounds ?? 0} icon={MapPin} color="primary" />
                    <StatsCard title="Active Bookings" value={kpis?.activeBookings ?? 0} icon={CalendarCheck} color="emerald" />
                    <StatsCard title="Revenue" value={`₹${Number(kpis?.revenue ?? 0).toLocaleString()}`} icon={DollarSign} color="amber" />
                </div>
                <div className="card p-6 text-center">
                    <MapPin className="w-10 h-10 text-primary-400 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-white mb-1">Manage Your Grounds</h3>
                    <p className="text-surface-400 text-sm mb-4">Add grounds, manage time slots, and track bookings</p>
                    <a href="/admin/my-grounds" className="btn-primary inline-block">Go to My Grounds</a>
                </div>
            </div>
        );
    }

    // ── Trainer Dashboard ─────────────────────────────────────────────────────
    if (role === 'Trainer') {
        return (
            <div className="space-y-6">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="text-surface-400 text-sm mt-1">Fitness Coach Overview</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatsCard title="Total Bookings" value={kpis?.totalBookings ?? 0} icon={CalendarCheck} color="primary" />
                    <StatsCard title="Active Bookings" value={kpis?.activeBookings ?? 0} icon={Activity} color="emerald" />
                    <StatsCard title="Revenue" value={`₹${Number(kpis?.revenue ?? 0).toLocaleString()}`} icon={DollarSign} color="amber" />
                </div>
                <div className="card p-6 text-center">
                    <Dumbbell className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-white mb-1">Manage Your Profile</h3>
                    <p className="text-surface-400 text-sm mb-4">Edit your bio, set availability, and manage bookings</p>
                    <a href="/admin/my-profile" className="btn-primary inline-block">Go to My Profile</a>
                </div>
            </div>
        );
    }

    // ── Player/User Dashboard ─────────────────────────────────────────────────
    if (role === 'User') {
        return (
            <div className="space-y-6">
                <div>
                    <h1 className="page-title">My Dashboard</h1>
                    <p className="text-surface-400 text-sm mt-1">Welcome back, {user?.name || 'Player'}!</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="card p-6 text-center hover:border-emerald-500/30 transition-all">
                        <MapPin className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                        <h3 className="text-lg font-semibold text-white mb-1">Browse Grounds</h3>
                        <p className="text-surface-400 text-sm mb-4">Find and book sports grounds near you</p>
                        <a href="/grounds" className="btn-primary inline-flex items-center gap-2"><Search className="w-4 h-4" /> Explore Grounds</a>
                    </div>
                    <div className="card p-6 text-center hover:border-purple-500/30 transition-all">
                        <Dumbbell className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                        <h3 className="text-lg font-semibold text-white mb-1">Find Coaches</h3>
                        <p className="text-surface-400 text-sm mb-4">Book sessions with expert fitness coaches</p>
                        <a href="/coaches" className="btn-primary inline-flex items-center gap-2"><Search className="w-4 h-4" /> Explore Coaches</a>
                    </div>
                </div>
                <div className="card">
                    <h3 className="section-title flex items-center gap-2 mb-4"><CalendarCheck className="w-5 h-5 text-primary-400" /> My Bookings</h3>
                    <a href="/admin/bookings" className="text-sm text-primary-400 hover:text-primary-300">View all my bookings →</a>
                </div>
            </div>
        );
    }

    // ── SuperAdmin / Support Dashboard ────────────────────────────────────────
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="text-surface-400 text-sm mt-1">Overview of your sports platform</p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                <StatsCard title="Total Users" value={kpis?.totalUsers ?? 0} icon={Users} color="primary" />
                <StatsCard title="Total Rooms" value={kpis?.totalRooms ?? 0} icon={MapPin} color="blue" />
                <StatsCard title="Active Bookings" value={kpis?.activeBookings ?? 0} icon={CalendarCheck} color="emerald" />
                <StatsCard title="Revenue" value={`₹${Number(kpis?.revenue ?? 0).toLocaleString()}`} icon={DollarSign} color="amber" />
                <StatsCard title="Cancellation Rate" value={`${kpis?.cancellationRate ?? 0}%`} icon={TrendingUp} color="red" />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card">
                    <h3 className="section-title mb-4">Booking Trends (30 days)</h3>
                    <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={bookingChart}>
                            <defs>
                                <linearGradient id="gGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} /></linearGradient>
                                <linearGradient id="tGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                            </defs>
                            <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }} />
                            <Area type="monotone" dataKey="ground" name="Ground" stroke="#6366f1" fill="url(#gGrad)" strokeWidth={2} />
                            <Area type="monotone" dataKey="trainer" name="Trainer" stroke="#10b981" fill="url(#tGrad)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div className="card">
                    <h3 className="section-title mb-4">Revenue (30 days)</h3>
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={revenueChart}>
                            <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12, fontSize: 12 }} />
                            <Bar dataKey="revenue" name="Revenue (₹)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Activity */}
            {activity && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="card">
                        <h3 className="section-title mb-4 flex items-center gap-2"><Activity className="w-5 h-5 text-primary-400" /> Latest Ground Bookings</h3>
                        <div className="space-y-3">
                            {(activity.latestGroundBookings || []).map((b: any) => (
                                <div key={b._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                                    <div>
                                        <p className="text-sm font-medium text-surface-100">{b.groundId?.name || 'Ground'}</p>
                                        <p className="text-xs text-surface-400">{b.userId?.name || 'User'}</p>
                                    </div>
                                    <StatusBadge status={b.status} />
                                </div>
                            ))}
                            {(activity.latestGroundBookings || []).length === 0 && <p className="text-sm text-surface-500">No bookings yet</p>}
                        </div>
                    </div>
                    <div className="card">
                        <h3 className="section-title mb-4 flex items-center gap-2"><Activity className="w-5 h-5 text-amber-400" /> Open Dispute Tickets</h3>
                        <div className="space-y-3">
                            {(activity.openTickets || []).map((t: any) => (
                                <div key={t._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                                    <div>
                                        <p className="text-sm font-medium text-surface-100">{t.title}</p>
                                        <p className="text-xs text-surface-400">by {t.createdBy?.name || 'Unknown'}</p>
                                    </div>
                                    <StatusBadge status={t.priority || 'medium'} />
                                </div>
                            ))}
                            {(activity.openTickets || []).length === 0 && <p className="text-sm text-surface-500">No open tickets</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
