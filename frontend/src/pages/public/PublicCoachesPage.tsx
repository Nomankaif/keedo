import { useState, useEffect } from 'react';
import { Dumbbell, Search, MapPin, Clock, DollarSign, Calendar, X, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import toast from 'react-hot-toast';

interface Trainer {
    _id: string;
    userId: { _id: string; name: string; avatar?: string; city?: string };
    bio: string; specialties: string[]; hourlyRate: number;
    sessionDuration: number; serviceAreas: string[]; status: string;
}
interface Slot {
    _id: string; date: string; startTime: string; endTime: string; isBooked: boolean;
}

export default function PublicCoachesPage() {
    const [trainers, setTrainers] = useState<Trainer[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // Booking state
    const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
    const [slots, setSlots] = useState<Slot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
    const [booking, setBooking] = useState(false);

    const isLoggedIn = !!localStorage.getItem('accessToken');

    useEffect(() => { fetchTrainers(); }, []);

    const fetchTrainers = async () => {
        try {
            const { data } = await api.get('/public/trainers', { params: { limit: 100 } });
            setTrainers(data.data || []);
        } catch { setTrainers([]); }
        finally { setLoading(false); }
    };

    const openSlots = async (trainer: Trainer) => {
        setSelectedTrainer(trainer);
        setSelectedSlot(null);
        setLoadingSlots(true);
        try {
            const { data } = await api.get(`/public/trainers/${trainer._id}/availability`);
            setSlots(data.data || []);
        } catch { setSlots([]); }
        finally { setLoadingSlots(false); }
    };

    const handleBook = async () => {
        if (!selectedSlot || !selectedTrainer) return;
        setBooking(true);
        try {
            await api.post('/bookings/trainers', {
                trainerId: selectedTrainer._id,
                availabilityId: selectedSlot._id,
                date: selectedSlot.date,
                startTime: selectedSlot.startTime,
                endTime: selectedSlot.endTime,
            });
            toast.success('Session booked! 🎉');
            setSelectedTrainer(null);
            setSelectedSlot(null);
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Booking failed');
        } finally { setBooking(false); }
    };

    const filtered = trainers.filter(t => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (
            t.userId?.name?.toLowerCase().includes(q) ||
            t.specialties.some(s => s.toLowerCase().includes(q)) ||
            t.serviceAreas.some(a => a.toLowerCase().includes(q))
        );
    });

    const getInitials = (name?: string) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : 'C';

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
                <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-surface-900 to-surface-900" />
                <div className="absolute top-1/2 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-6">
                        <Dumbbell className="w-4 h-4" /> Certified Professionals
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-4">
                        Find Your <span className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">Coach</span>
                    </h1>
                    <p className="text-lg text-surface-400 max-w-xl mx-auto">
                        Train with the best — browse certified coaches and level up your performance.
                    </p>
                </div>
            </section>

            {/* Search */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
                <div className="p-4 rounded-2xl bg-surface-800/80 border border-surface-700/50 backdrop-blur-xl">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                        <input type="text" placeholder="Search by name, specialty, or area..." value={search} onChange={e => setSearch(e.target.value)} className="input pl-10" />
                    </div>
                </div>
            </section>

            {/* Results */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {loading ? (
                    <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-20">
                        <Dumbbell className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-surface-300 mb-2">No Coaches Found</h3>
                        <p className="text-surface-500">Try adjusting your search criteria.</p>
                    </div>
                ) : (
                    <>
                        <p className="text-sm text-surface-400 mb-6">{filtered.length} coach{filtered.length !== 1 ? 'es' : ''} available</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filtered.map(trainer => (
                                <div key={trainer._id} className="group rounded-2xl bg-surface-800/50 border border-surface-700/50 overflow-hidden hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 hover:-translate-y-1">
                                    {/* Profile Header */}
                                    <div className="p-6 pb-4">
                                        <div className="flex items-start gap-4">
                                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-blue-500/20 flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
                                                {trainer.userId?.avatar ? (
                                                    <img src={trainer.userId.avatar} alt={trainer.userId.name} className="w-full h-full object-cover rounded-2xl" />
                                                ) : getInitials(trainer.userId?.name)}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h3 className="text-lg font-semibold text-white group-hover:text-blue-400 transition-colors truncate">{trainer.userId?.name || 'Coach'}</h3>
                                                {trainer.serviceAreas.length > 0 && (
                                                    <div className="flex items-center gap-1.5 text-sm text-surface-400 mt-1">
                                                        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                                                        <span className="truncate">{trainer.serviceAreas.join(', ')}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bio */}
                                    {trainer.bio && (
                                        <div className="px-6 pb-4">
                                            <p className="text-sm text-surface-400 line-clamp-2 leading-relaxed">{trainer.bio}</p>
                                        </div>
                                    )}

                                    {/* Specialties */}
                                    {trainer.specialties.length > 0 && (
                                        <div className="px-6 pb-4">
                                            <div className="flex flex-wrap gap-1.5">
                                                {trainer.specialties.slice(0, 4).map(s => (
                                                    <span key={s} className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs font-medium text-blue-400">{s}</span>
                                                ))}
                                                {trainer.specialties.length > 4 && (
                                                    <span className="px-2.5 py-1 rounded-lg bg-surface-700/50 text-xs text-surface-400">+{trainer.specialties.length - 4}</span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Footer */}
                                    <div className="px-6 py-4 border-t border-surface-700/50">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-1.5 text-sm">
                                                <DollarSign className="w-4 h-4 text-emerald-400" />
                                                <span className="font-semibold text-white">₹{trainer.hourlyRate}</span>
                                                <span className="text-surface-500">/hr</span>
                                            </div>
                                            <div className="flex items-center gap-1.5 text-sm text-surface-400">
                                                <Clock className="w-3.5 h-3.5" /> {trainer.sessionDuration} min
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => openSlots(trainer)}
                                            className="w-full py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-semibold hover:bg-blue-500/20 transition-colors flex items-center justify-center gap-2"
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
            {selectedTrainer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedTrainer(null)} />
                    <div className="relative w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl bg-surface-800 border border-surface-700/50 shadow-2xl">
                        {/* Header */}
                        <div className="sticky top-0 bg-surface-800 border-b border-surface-700/50 p-5 flex items-center justify-between z-10">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
                                    {getInitials(selectedTrainer.userId?.name)}
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white">{selectedTrainer.userId?.name || 'Coach'}</h3>
                                    <p className="text-sm text-surface-400">₹{selectedTrainer.hourlyRate}/hr · {selectedTrainer.sessionDuration} min</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedTrainer(null)} className="p-2 hover:bg-surface-700 rounded-xl transition-colors">
                                <X className="w-5 h-5 text-surface-400" />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            {loadingSlots ? (
                                <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
                            ) : Object.keys(slotsByDate).length === 0 ? (
                                <div className="text-center py-10">
                                    <Calendar className="w-10 h-10 text-surface-600 mx-auto mb-3" />
                                    <p className="text-surface-400">No available slots at the moment.</p>
                                </div>
                            ) : (
                                Object.entries(slotsByDate).map(([date, dateSlots]) => (
                                    <div key={date}>
                                        <h4 className="text-sm font-semibold text-surface-300 mb-2 flex items-center gap-2">
                                            <Calendar className="w-4 h-4 text-blue-400" />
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
                                                                ? 'border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/10'
                                                                : 'border-surface-700 bg-surface-700/30 hover:border-surface-600'
                                                            }`}
                                                    >
                                                        <div className="flex items-center gap-1.5 text-sm text-surface-200 font-medium">
                                                            <Clock className="w-3.5 h-3.5 text-surface-400" />
                                                            {slot.startTime} - {slot.endTime}
                                                        </div>
                                                        <div className="flex items-center gap-1 text-sm text-blue-400 font-semibold mt-1">
                                                            <DollarSign className="w-3.5 h-3.5" /> ₹{selectedTrainer.hourlyRate}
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
                                            className="w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                        >
                                            {booking ? (
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                                <>Book for ₹{selectedTrainer.hourlyRate}</>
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
