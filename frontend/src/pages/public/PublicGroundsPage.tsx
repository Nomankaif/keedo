import { useState, useEffect } from 'react';
import { MapPin, Search, Filter, Calendar, Clock, DollarSign, X, LogIn } from 'lucide-react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

interface Ground {
    _id: string; name: string; address: string; city: string;
    sports: string[]; amenities: string[]; images: string[];
    description?: string; status: string;
}
interface Slot {
    _id: string; date: string; startTime: string; endTime: string;
    price: number; isBooked: boolean;
}

export default function PublicGroundsPage() {
    const [grounds, setGrounds] = useState<Ground[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [cityFilter, setCityFilter] = useState('');
    const [cities, setCities] = useState<string[]>([]);

    // Booking state
    const [selectedGround, setSelectedGround] = useState<Ground | null>(null);
    const [slots, setSlots] = useState<Slot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
    const [booking, setBooking] = useState(false);

    const isLoggedIn = !!localStorage.getItem('accessToken');

    useEffect(() => { fetchGrounds(); }, []);

    const fetchGrounds = async () => {
        try {
            const { data } = await api.get('/public/grounds', { params: { limit: 100 } });
            const items = data.data || [];
            setGrounds(items);
            const uniqueCities = [...new Set(items.map((g: Ground) => g.city))].filter(Boolean) as string[];
            setCities(uniqueCities);
        } catch { setGrounds([]); }
        finally { setLoading(false); }
    };

    const openSlots = async (ground: Ground) => {
        setSelectedGround(ground);
        setSelectedSlot(null);
        setLoadingSlots(true);
        try {
            const { data } = await api.get(`/public/grounds/${ground._id}/slots`);
            setSlots(data.data || []);
        } catch { setSlots([]); }
        finally { setLoadingSlots(false); }
    };

    const handleBook = async () => {
        if (!selectedSlot || !selectedGround) return;
        setBooking(true);
        try {
            await api.post('/bookings/grounds', {
                groundId: selectedGround._id,
                slotId: selectedSlot._id,
            });
            toast.success('Booking confirmed! 🎉');
            setSelectedGround(null);
            setSelectedSlot(null);
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Booking failed');
        } finally { setBooking(false); }
    };

    const filtered = grounds.filter(g => {
        const matchesSearch = !search || g.name.toLowerCase().includes(search.toLowerCase()) || g.sports.some(s => s.toLowerCase().includes(search.toLowerCase()));
        const matchesCity = !cityFilter || g.city === cityFilter;
        return matchesSearch && matchesCity;
    });

    // Group slots by date
    const slotsByDate: Record<string, Slot[]> = {};
    slots.forEach(s => {
        if (!slotsByDate[s.date]) slotsByDate[s.date] = [];
        slotsByDate[s.date].push(s);
    });

    return (
        <div className="min-h-screen">
            {/* Header */}
            <section className="relative py-20 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/20 via-surface-900 to-surface-900" />
                <div className="absolute top-1/2 -right-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium mb-6">
                        <MapPin className="w-4 h-4" /> Premium Venues
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-4">
                        Sports <span className="bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">Grounds</span>
                    </h1>
                    <p className="text-lg text-surface-400 max-w-xl mx-auto">
                        Discover and book the finest sports facilities in your city.
                    </p>
                </div>
            </section>

            {/* Filters */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
                <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-2xl bg-surface-800/80 border border-surface-700/50 backdrop-blur-xl">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                        <input type="text" placeholder="Search grounds or sports..." value={search} onChange={e => setSearch(e.target.value)} className="input pl-10" />
                    </div>
                    <div className="relative sm:w-48">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                        <select value={cityFilter} onChange={e => setCityFilter(e.target.value)} className="input pl-10 appearance-none cursor-pointer">
                            <option value="">All Cities</option>
                            {cities.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                </div>
            </section>

            {/* Results */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {loading ? (
                    <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-20">
                        <MapPin className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-surface-300 mb-2">No Grounds Found</h3>
                        <p className="text-surface-500">Try adjusting your search or filters.</p>
                    </div>
                ) : (
                    <>
                        <p className="text-sm text-surface-400 mb-6">{filtered.length} ground{filtered.length !== 1 ? 's' : ''} found</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filtered.map(ground => (
                                <div key={ground._id} className="group rounded-2xl bg-surface-800/50 border border-surface-700/50 overflow-hidden hover:border-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 hover:-translate-y-1">
                                    {/* Image */}
                                    <div className="h-48 bg-gradient-to-br from-emerald-900/40 to-surface-800 relative overflow-hidden">
                                        {ground.images?.[0] ? (
                                            <img src={ground.images[0].startsWith('http') ? ground.images[0] : `/uploads/${ground.images[0]}`} alt={ground.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center"><MapPin className="w-12 h-12 text-surface-600" /></div>
                                        )}
                                        <div className="absolute top-3 right-3 flex gap-2">
                                            {ground.sports.slice(0, 2).map(s => (
                                                <span key={s} className="px-2.5 py-1 rounded-lg bg-surface-900/80 backdrop-blur-sm text-xs font-medium text-emerald-400 border border-emerald-500/20">{s}</span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Content */}
                                    <div className="p-5">
                                        <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-emerald-400 transition-colors">{ground.name}</h3>
                                        <div className="flex items-center gap-1.5 text-sm text-surface-400 mb-3">
                                            <MapPin className="w-3.5 h-3.5" /> {ground.city} — {ground.address}
                                        </div>
                                        {ground.description && (
                                            <p className="text-sm text-surface-500 mb-4 line-clamp-2">{ground.description}</p>
                                        )}
                                        {ground.amenities.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 mb-4">
                                                {ground.amenities.slice(0, 3).map(a => (
                                                    <span key={a} className="px-2 py-0.5 rounded-md bg-surface-700/50 text-xs text-surface-300">{a}</span>
                                                ))}
                                                {ground.amenities.length > 3 && (
                                                    <span className="px-2 py-0.5 rounded-md bg-surface-700/50 text-xs text-surface-400">+{ground.amenities.length - 3}</span>
                                                )}
                                            </div>
                                        )}
                                        <button
                                            onClick={() => openSlots(ground)}
                                            className="w-full py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-semibold hover:bg-emerald-500/20 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <Calendar className="w-4 h-4" /> View Slots & Book
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </section>

            {/* ─── Booking Modal ──────────────────────────────────────────────── */}
            {selectedGround && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedGround(null)} />
                    <div className="relative w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl bg-surface-800 border border-surface-700/50 shadow-2xl">
                        {/* Header */}
                        <div className="sticky top-0 bg-surface-800 border-b border-surface-700/50 p-5 flex items-center justify-between z-10">
                            <div>
                                <h3 className="text-lg font-bold text-white">{selectedGround.name}</h3>
                                <p className="text-sm text-surface-400">{selectedGround.city} — {selectedGround.address}</p>
                            </div>
                            <button onClick={() => setSelectedGround(null)} className="p-2 hover:bg-surface-700 rounded-xl transition-colors">
                                <X className="w-5 h-5 text-surface-400" />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            {loadingSlots ? (
                                <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                            ) : Object.keys(slotsByDate).length === 0 ? (
                                <div className="text-center py-10">
                                    <Calendar className="w-10 h-10 text-surface-600 mx-auto mb-3" />
                                    <p className="text-surface-400">No available slots at the moment.</p>
                                </div>
                            ) : (
                                Object.entries(slotsByDate).map(([date, dateSlots]) => (
                                    <div key={date}>
                                        <h4 className="text-sm font-semibold text-surface-300 mb-2 flex items-center gap-2">
                                            <Calendar className="w-4 h-4 text-emerald-400" />
                                            {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            {dateSlots.map(slot => {
                                                const isSelected = selectedSlot?._id === slot._id;
                                                return (
                                                    <button
                                                        key={slot._id}
                                                        onClick={() => setSelectedSlot(isSelected ? null : slot)}
                                                        className={`p-3 rounded-xl border-2 text-left transition-all duration-200 ${isSelected
                                                                ? 'border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
                                                                : 'border-surface-700 bg-surface-700/30 hover:border-surface-600'
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-1.5 text-sm text-surface-200 font-medium">
                                                            <Clock className="w-3.5 h-3.5 text-surface-400" />
                                                            {slot.startTime} - {slot.endTime}
                                                        </div>
                                                        <div className="flex items-center gap-1 text-sm text-emerald-400 font-semibold mt-1">
                                                            <DollarSign className="w-3.5 h-3.5" /> ₹{slot.price}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            )}

                            {/* Book / Login CTA */}
                            {Object.keys(slotsByDate).length > 0 && (
                                <div className="pt-3 border-t border-surface-700/50">
                                    {!isLoggedIn ? (
                                        <Link
                                            to="/login"
                                            className="w-full py-3 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-500 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <LogIn className="w-4 h-4" /> Login to Book
                                        </Link>
                                    ) : selectedSlot ? (
                                        <button
                                            onClick={handleBook}
                                            disabled={booking}
                                            className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                        >
                                            {booking ? (
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                                <>Book for ₹{selectedSlot.price}</>
                                            )}
                                        </button>
                                    ) : (
                                        <p className="text-center text-sm text-surface-400">Select a time slot above to book</p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
