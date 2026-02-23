import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Calendar, ShieldCheck, ShieldOff } from 'lucide-react';
import api from '../api/client';
import StatusBadge from '../components/StatusBadge';
import toast from 'react-hot-toast';

export default function UserDetail() {
    const { id } = useParams();
    const [user, setUser] = useState<any>(null);
    const [bookings, setBookings] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            api.get(`/users/${id}`),
            api.get(`/users/${id}/bookings`).catch(() => ({ data: { data: { groundBookings: [], trainerBookings: [] } } })),
        ]).then(([uRes, bRes]) => {
            setUser(uRes.data.data);
            setBookings(bRes.data.data);
        }).finally(() => setLoading(false));
    }, [id]);

    const toggleBlock = async () => {
        if (!user) return;
        const action = user.status === 'blocked' ? 'unblock' : 'block';
        try {
            const { data } = await api.patch(`/users/${id}/${action}`);
            setUser(data.data);
            toast.success(`User ${action}ed`);
        } catch { toast.error('Action failed'); }
    };

    if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
    if (!user) return <p className="text-surface-400">User not found</p>;

    return (
        <div className="space-y-6">
            <Link to="/users" className="inline-flex items-center gap-2 text-surface-400 hover:text-surface-200 text-sm"><ArrowLeft className="w-4 h-4" /> Back to Users</Link>

            <div className="card flex flex-col sm:flex-row items-start gap-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-primary-500/20">
                    {user.name?.charAt(0)}
                </div>
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        <h1 className="text-2xl font-bold text-white">{user.name}</h1>
                        <StatusBadge status={user.status} />
                        <span className="badge-purple">{user.role}</span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-surface-400">
                        <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" /> {user.email}</span>
                        {user.city && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {user.city}</span>}
                        <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
                <button onClick={toggleBlock} className={user.status === 'blocked' ? 'btn-success' : 'btn-danger'}>
                    {user.status === 'blocked' ? <><ShieldCheck className="w-4 h-4" /> Unblock</> : <><ShieldOff className="w-4 h-4" /> Block</>}
                </button>
            </div>

            {bookings && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="card">
                        <h3 className="section-title mb-4">Ground Bookings ({bookings.groundBookings?.length || 0})</h3>
                        <div className="space-y-2">
                            {(bookings.groundBookings || []).map((b: any) => (
                                <div key={b._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                                    <div>
                                        <p className="text-sm font-medium">{b.groundId?.name || 'Ground'}</p>
                                        <p className="text-xs text-surface-400">₹{b.totalAmount}</p>
                                    </div>
                                    <StatusBadge status={b.status} />
                                </div>
                            ))}
                            {(bookings.groundBookings || []).length === 0 && <p className="text-sm text-surface-500">No ground bookings</p>}
                        </div>
                    </div>
                    <div className="card">
                        <h3 className="section-title mb-4">Trainer Bookings ({bookings.trainerBookings?.length || 0})</h3>
                        <div className="space-y-2">
                            {(bookings.trainerBookings || []).map((b: any) => (
                                <div key={b._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                                    <div>
                                        <p className="text-sm font-medium">Trainer Session</p>
                                        <p className="text-xs text-surface-400">₹{b.totalAmount}</p>
                                    </div>
                                    <StatusBadge status={b.status} />
                                </div>
                            ))}
                            {(bookings.trainerBookings || []).length === 0 && <p className="text-sm text-surface-500">No trainer bookings</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
