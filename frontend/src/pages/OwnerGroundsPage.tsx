import { useEffect, useState } from 'react';
import { MapPin, Plus, Clock, DollarSign, Calendar, CheckCircle, XCircle, ChevronDown, ChevronUp, Image } from 'lucide-react';
import api from '../api/client';
import toast from 'react-hot-toast';

interface Ground {
    _id: string; name: string; address: string; city: string; sports: string[];
    amenities: string[]; description?: string; images: string[]; status: string;
}
interface Slot {
    _id: string; groundId: string; date: string; startTime: string; endTime: string;
    price: number; isBooked: boolean; isBlocked: boolean;
}
interface Booking {
    _id: string; groundId: any; slotId: any; userId: any; status: string;
    totalAmount: number; createdAt: string;
}

export default function OwnerGroundsPage() {
    const [grounds, setGrounds] = useState<Ground[]>([]);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [expandedGround, setExpandedGround] = useState<string | null>(null);
    const [slots, setSlots] = useState<Record<string, Slot[]>>({});
    const [slotForm, setSlotForm] = useState({ date: '', startTime: '', endTime: '', price: 0 });
    const [addingSlot, setAddingSlot] = useState<string | null>(null);

    // Ground creation form
    const [gForm, setGForm] = useState({ name: '', address: '', city: '', description: '', sports: '', amenities: '' });
    const [images, setImages] = useState<FileList | null>(null);
    const [creating, setCreating] = useState(false);

    const fetchData = async () => {
        try {
            const [gRes, bRes] = await Promise.all([
                api.get('/grounds', { params: { limit: 100 } }),
                api.get('/bookings/grounds', { params: { limit: 100 } }),
            ]);
            setGrounds(gRes.data.data || []);
            setBookings(bRes.data.data || []);
        } catch { toast.error('Failed to load data'); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, []);

    const fetchSlots = async (groundId: string) => {
        try {
            const { data } = await api.get(`/grounds/${groundId}/slots`);
            setSlots(prev => ({ ...prev, [groundId]: data.data || [] }));
        } catch { }
    };

    const toggleGround = (id: string) => {
        if (expandedGround === id) { setExpandedGround(null); return; }
        setExpandedGround(id);
        if (!slots[id]) fetchSlots(id);
    };

    const handleCreateGround = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        try {
            const formData = new FormData();
            const body = {
                name: gForm.name, address: gForm.address, city: gForm.city,
                description: gForm.description,
                sports: gForm.sports.split(',').map(s => s.trim()).filter(Boolean),
                amenities: gForm.amenities.split(',').map(s => s.trim()).filter(Boolean),
            };
            formData.append('data', JSON.stringify(body));
            if (images) { Array.from(images).forEach(f => formData.append('images', f)); }
            await api.post('/grounds', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            toast.success('Ground created!');
            setShowAdd(false);
            setGForm({ name: '', address: '', city: '', description: '', sports: '', amenities: '' });
            setImages(null);
            fetchData();
        } catch (err: any) { toast.error(err.response?.data?.error?.message || 'Failed'); }
        finally { setCreating(false); }
    };

    const handleAddSlot = async (groundId: string) => {
        try {
            await api.post(`/grounds/${groundId}/slots`, { ...slotForm, price: Number(slotForm.price) });
            toast.success('Slot added!');
            setAddingSlot(null);
            setSlotForm({ date: '', startTime: '', endTime: '', price: 0 });
            fetchSlots(groundId);
        } catch (err: any) { toast.error(err.response?.data?.error?.message || 'Failed'); }
    };

    const handleBookingStatus = async (bookingId: string, status: string) => {
        try {
            await api.patch(`/bookings/grounds/${bookingId}/status`, { status });
            toast.success(`Booking ${status}`);
            fetchData();
        } catch { toast.error('Failed'); }
    };

    if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="page-title">My Grounds</h1>
                    <p className="text-surface-400 text-sm mt-1">Manage your sports grounds, slots, and bookings</p>
                </div>
                <button onClick={() => setShowAdd(!showAdd)} className="btn-primary flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Ground
                </button>
            </div>

            {/* Add Ground Form */}
            {showAdd && (
                <form onSubmit={handleCreateGround} className="card space-y-4">
                    <h3 className="section-title">Add New Ground</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div><label className="label">Name</label><input className="input" value={gForm.name} onChange={e => setGForm(p => ({ ...p, name: e.target.value }))} required /></div>
                        <div><label className="label">City</label><input className="input" value={gForm.city} onChange={e => setGForm(p => ({ ...p, city: e.target.value }))} required /></div>
                        <div className="sm:col-span-2"><label className="label">Address</label><input className="input" value={gForm.address} onChange={e => setGForm(p => ({ ...p, address: e.target.value }))} required /></div>
                        <div><label className="label">Sports (comma separated)</label><input className="input" placeholder="Cricket, Football" value={gForm.sports} onChange={e => setGForm(p => ({ ...p, sports: e.target.value }))} required /></div>
                        <div><label className="label">Amenities (comma separated)</label><input className="input" placeholder="Parking, Floodlights" value={gForm.amenities} onChange={e => setGForm(p => ({ ...p, amenities: e.target.value }))} /></div>
                        <div className="sm:col-span-2"><label className="label">Description</label><input className="input" value={gForm.description} onChange={e => setGForm(p => ({ ...p, description: e.target.value }))} /></div>
                        <div className="sm:col-span-2">
                            <label className="label flex items-center gap-2"><Image className="w-4 h-4" /> Images</label>
                            <input type="file" multiple accept="image/*" className="input" onChange={e => setImages(e.target.files)} />
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button type="submit" disabled={creating} className="btn-primary">{creating ? 'Creating...' : 'Create Ground'}</button>
                        <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl text-surface-300 hover:bg-surface-700/50 transition-colors">Cancel</button>
                    </div>
                </form>
            )}

            {/* Grounds List */}
            {grounds.length === 0 ? (
                <div className="card text-center py-12">
                    <MapPin className="w-12 h-12 text-surface-600 mx-auto mb-3" />
                    <p className="text-surface-400">No grounds yet. Add your first ground above!</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {grounds.map(g => (
                        <div key={g._id} className="card">
                            <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleGround(g._id)}>
                                <div className="flex items-center gap-4">
                                    {g.images[0] ? (
                                        <img src={g.images[0]} alt={g.name} className="w-16 h-16 rounded-xl object-cover" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-xl bg-surface-700 flex items-center justify-center"><MapPin className="w-6 h-6 text-surface-500" /></div>
                                    )}
                                    <div>
                                        <h3 className="text-lg font-semibold text-white">{g.name}</h3>
                                        <p className="text-sm text-surface-400">{g.address}, {g.city}</p>
                                        <div className="flex gap-1 mt-1">{g.sports.map(s => <span key={s} className="badge badge-primary text-xs">{s}</span>)}</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className={`badge ${g.status === 'active' ? 'badge-success' : 'badge-warning'}`}>{g.status}</span>
                                    {expandedGround === g._id ? <ChevronUp className="w-5 h-5 text-surface-400" /> : <ChevronDown className="w-5 h-5 text-surface-400" />}
                                </div>
                            </div>

                            {expandedGround === g._id && (
                                <div className="mt-4 border-t border-surface-700/50 pt-4 space-y-4">
                                    {/* Slots */}
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-sm font-semibold text-surface-200 flex items-center gap-2"><Clock className="w-4 h-4" /> Available Slots</h4>
                                            <button onClick={() => setAddingSlot(addingSlot === g._id ? null : g._id)} className="text-xs text-primary-400 hover:text-primary-300">+ Add Slot</button>
                                        </div>
                                        {addingSlot === g._id && (
                                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3">
                                                <input type="date" className="input text-sm" value={slotForm.date} onChange={e => setSlotForm(p => ({ ...p, date: e.target.value }))} />
                                                <input type="time" className="input text-sm" value={slotForm.startTime} onChange={e => setSlotForm(p => ({ ...p, startTime: e.target.value }))} />
                                                <input type="time" className="input text-sm" value={slotForm.endTime} onChange={e => setSlotForm(p => ({ ...p, endTime: e.target.value }))} />
                                                <input type="number" className="input text-sm" placeholder="Price" value={slotForm.price || ''} onChange={e => setSlotForm(p => ({ ...p, price: Number(e.target.value) }))} />
                                                <button onClick={() => handleAddSlot(g._id)} className="btn-primary text-sm">Add</button>
                                            </div>
                                        )}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                            {(slots[g._id] || []).map(s => (
                                                <div key={s._id} className={`flex items-center justify-between p-3 rounded-xl text-sm ${s.isBooked ? 'bg-red-500/10 border border-red-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'}`}>
                                                    <div>
                                                        <span className="text-surface-200 font-medium"><Calendar className="w-3 h-3 inline mr-1" />{s.date}</span>
                                                        <span className="text-surface-400 ml-2">{s.startTime} - {s.endTime}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-surface-300"><DollarSign className="w-3 h-3 inline" />₹{s.price}</span>
                                                        <span className={`text-xs px-2 py-0.5 rounded-full ${s.isBooked ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>{s.isBooked ? 'Booked' : 'Available'}</span>
                                                    </div>
                                                </div>
                                            ))}
                                            {(slots[g._id] || []).length === 0 && <p className="text-sm text-surface-500 col-span-full">No slots added yet</p>}
                                        </div>
                                    </div>

                                    {/* Bookings for this ground */}
                                    <div>
                                        <h4 className="text-sm font-semibold text-surface-200 mb-3 flex items-center gap-2"><Calendar className="w-4 h-4" /> Bookings</h4>
                                        <div className="space-y-2">
                                            {bookings.filter(b => b.groundId?._id === g._id || b.groundId === g._id).map(b => (
                                                <div key={b._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-700/30">
                                                    <div>
                                                        <span className="text-sm text-surface-200">{b.userId?.name || 'User'}</span>
                                                        <span className="text-xs text-surface-500 ml-2">{new Date(b.createdAt).toLocaleDateString()}</span>
                                                        <span className="text-xs text-surface-400 ml-2">₹{b.totalAmount}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`badge text-xs ${b.status === 'confirmed' ? 'badge-success' : b.status === 'cancelled' ? 'badge-error' : 'badge-warning'}`}>{b.status}</span>
                                                        {b.status === 'confirmed' && (
                                                            <button onClick={() => handleBookingStatus(b._id, 'completed')} className="p-1 hover:bg-emerald-500/20 rounded-lg" title="Mark Complete">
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
                                            {bookings.filter(b => b.groundId?._id === g._id || b.groundId === g._id).length === 0 && (
                                                <p className="text-sm text-surface-500">No bookings yet</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
