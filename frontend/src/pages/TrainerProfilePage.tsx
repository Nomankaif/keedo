import { useEffect, useState } from 'react';
import { Dumbbell, Save, Plus, Calendar, Clock, DollarSign, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import api from '../api/client';
import toast from 'react-hot-toast';

interface TrainerProfile {
    _id: string; bio: string; specialties: string[]; hourlyRate: number;
    sessionDuration: number; serviceAreas: string[]; status: string; certDocs: string[];
}
interface Availability {
    _id: string; trainerId: string; date: string; startTime: string; endTime: string; isBooked: boolean;
}
interface Booking {
    _id: string; trainerId: any; userId: any; date: string; startTime: string;
    endTime: string; status: string; totalAmount: number; createdAt: string;
}

export default function TrainerProfilePage() {
    const [profile, setProfile] = useState<TrainerProfile | null>(null);
    const [availability, setAvailability] = useState<Availability[]>([]);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Edit form state
    const [bio, setBio] = useState('');
    const [specialties, setSpecialties] = useState('');
    const [hourlyRate, setHourlyRate] = useState(0);
    const [sessionDuration, setSessionDuration] = useState(60);
    const [serviceAreas, setServiceAreas] = useState('');

    // Availability form
    const [avForm, setAvForm] = useState({ date: '', startTime: '', endTime: '' });
    const [showAvForm, setShowAvForm] = useState(false);

    const fetchData = async () => {
        try {
            const [tRes, bRes] = await Promise.all([
                api.get('/trainers', { params: { limit: 1 } }),
                api.get('/bookings/trainers', { params: { limit: 100 } }),
            ]);
            const trainers = tRes.data.data || [];
            if (trainers.length > 0) {
                const t = trainers[0];
                setProfile(t);
                setBio(t.bio); setSpecialties(t.specialties.join(', '));
                setHourlyRate(t.hourlyRate); setSessionDuration(t.sessionDuration);
                setServiceAreas(t.serviceAreas.join(', '));
                // fetch availability
                const avRes = await api.get(`/trainers/${t._id}/availability`);
                setAvailability(avRes.data.data || []);
            }
            setBookings(bRes.data.data || []);
        } catch { toast.error('Failed to load profile'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    const handleSave = async () => {
        if (!profile) return;
        setSaving(true);
        try {
            const body = {
                bio, hourlyRate, sessionDuration,
                specialties: specialties.split(',').map(s => s.trim()).filter(Boolean),
                serviceAreas: serviceAreas.split(',').map(s => s.trim()).filter(Boolean),
            };
            await api.put(`/trainers/${profile._id}`, { data: JSON.stringify(body) });
            toast.success('Profile updated!');
            fetchData();
        } catch (err: any) { toast.error(err.response?.data?.error?.message || 'Failed'); }
        finally { setSaving(false); }
    };

    const handleAddAvailability = async () => {
        if (!profile) return;
        try {
            await api.post(`/trainers/${profile._id}/availability`, avForm);
            toast.success('Availability added!');
            setShowAvForm(false);
            setAvForm({ date: '', startTime: '', endTime: '' });
            const avRes = await api.get(`/trainers/${profile._id}/availability`);
            setAvailability(avRes.data.data || []);
        } catch (err: any) { toast.error(err.response?.data?.error?.message || 'Failed'); }
    };

    const handleDeleteAvailability = async (avId: string) => {
        if (!profile) return;
        try {
            await api.delete(`/trainers/${profile._id}/availability/${avId}`);
            toast.success('Removed');
            setAvailability(prev => prev.filter(a => a._id !== avId));
        } catch { toast.error('Failed'); }
    };

    const handleBookingStatus = async (bookingId: string, status: string) => {
        try {
            await api.patch(`/bookings/trainers/${bookingId}/status`, { status });
            toast.success(`Booking ${status}`);
            fetchData();
        } catch { toast.error('Failed'); }
    };

    if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;
    if (!profile) return (
        <div className="card text-center py-12">
            <Dumbbell className="w-12 h-12 text-surface-600 mx-auto mb-3" />
            <p className="text-surface-400">No trainer profile found. Your profile should have been created during signup.</p>
        </div>
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="page-title">My Coach Profile</h1>
                <p className="text-surface-400 text-sm mt-1">Manage your profile, availability, and bookings</p>
            </div>

            {/* Profile Editor */}
            <div className="card space-y-4">
                <h3 className="section-title flex items-center gap-2"><Dumbbell className="w-5 h-5 text-primary-400" /> Profile Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                        <label className="label">Bio</label>
                        <textarea className="input min-h-[80px]" value={bio} onChange={e => setBio(e.target.value)} />
                    </div>
                    <div>
                        <label className="label">Specialties (comma separated)</label>
                        <input className="input" placeholder="Yoga, Fitness, CrossFit" value={specialties} onChange={e => setSpecialties(e.target.value)} />
                    </div>
                    <div>
                        <label className="label">Service Areas (comma separated)</label>
                        <input className="input" placeholder="Karachi, Lahore" value={serviceAreas} onChange={e => setServiceAreas(e.target.value)} />
                    </div>
                    <div>
                        <label className="label">Hourly Rate (₹)</label>
                        <input type="number" className="input" value={hourlyRate || ''} onChange={e => setHourlyRate(Number(e.target.value))} />
                    </div>
                    <div>
                        <label className="label">Session Duration (minutes)</label>
                        <input type="number" className="input" value={sessionDuration || ''} onChange={e => setSessionDuration(Number(e.target.value))} />
                    </div>
                </div>
                <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
                    <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
                </button>
            </div>

            {/* Availability */}
            <div className="card space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="section-title flex items-center gap-2"><Clock className="w-5 h-5 text-emerald-400" /> Availability</h3>
                    <button onClick={() => setShowAvForm(!showAvForm)} className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"><Plus className="w-4 h-4" /> Add</button>
                </div>
                {showAvForm && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <input type="date" className="input text-sm" value={avForm.date} onChange={e => setAvForm(p => ({ ...p, date: e.target.value }))} />
                        <input type="time" className="input text-sm" value={avForm.startTime} onChange={e => setAvForm(p => ({ ...p, startTime: e.target.value }))} />
                        <input type="time" className="input text-sm" value={avForm.endTime} onChange={e => setAvForm(p => ({ ...p, endTime: e.target.value }))} />
                        <button onClick={handleAddAvailability} className="btn-primary text-sm">Add Slot</button>
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {availability.map(a => (
                        <div key={a._id} className={`flex items-center justify-between p-3 rounded-xl text-sm ${a.isBooked ? 'bg-red-500/10 border border-red-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'}`}>
                            <div>
                                <span className="text-surface-200 font-medium"><Calendar className="w-3 h-3 inline mr-1" />{a.date}</span>
                                <span className="text-surface-400 ml-2">{a.startTime} - {a.endTime}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`text-xs px-2 py-0.5 rounded-full ${a.isBooked ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                    {a.isBooked ? 'Booked' : 'Free'}
                                </span>
                                {!a.isBooked && (
                                    <button onClick={() => handleDeleteAvailability(a._id)} className="p-1 hover:bg-red-500/20 rounded-lg">
                                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                    {availability.length === 0 && <p className="text-sm text-surface-500 col-span-full">No availability set yet. Add your time slots above.</p>}
                </div>
            </div>

            {/* Bookings */}
            <div className="card space-y-4">
                <h3 className="section-title flex items-center gap-2"><DollarSign className="w-5 h-5 text-amber-400" /> My Bookings</h3>
                <div className="space-y-2">
                    {bookings.map(b => (
                        <div key={b._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                            <div>
                                <span className="text-sm text-surface-200 font-medium">{b.userId?.name || 'User'}</span>
                                <span className="text-xs text-surface-500 ml-3">{b.date} {b.startTime}-{b.endTime}</span>
                                <span className="text-xs text-surface-400 ml-2">₹{b.totalAmount}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`badge text-xs ${b.status === 'confirmed' ? 'badge-success' : b.status === 'cancelled' ? 'badge-error' : 'badge-warning'}`}>{b.status}</span>
                                {b.status === 'confirmed' && (
                                    <button onClick={() => handleBookingStatus(b._id, 'completed')} className="p-1 hover:bg-emerald-500/20 rounded-lg" title="Complete">
                                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                                    </button>
                                )}
                                {(b.status === 'pending' || b.status === 'confirmed') && (
                                    <button onClick={() => handleBookingStatus(b._id, 'cancelled')} className="p-1 hover:bg-red-500/20 rounded-lg" title="Cancel">
                                        <XCircle className="w-4 h-4 text-red-400" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                    {bookings.length === 0 && <p className="text-sm text-surface-500">No bookings yet</p>}
                </div>
            </div>
        </div>
    );
}
