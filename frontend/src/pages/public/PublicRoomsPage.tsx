import { useState, useEffect } from 'react';
import { Users, Search, MapPin, Plus, LogIn, Trophy, X, UserPlus, UserMinus, Eye, Calendar, MapPinned, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import toast from 'react-hot-toast';

interface LinkedGround {
    groundId: string; groundName: string; slotId: string;
    date: string; startTime: string; endTime: string;
}
interface Room {
    _id: string;
    createdBy: { _id: string; name: string };
    sport: string; city: string; description?: string;
    maxPlayers: number; currentPlayers: number; status: string;
    linkedGround?: LinkedGround;
    createdAt: string;
}
interface Member {
    _id: string;
    userId: { _id: string; name: string; avatar?: string };
    joinedAt: string;
}
interface Ground { _id: string; name: string; location?: string; city?: string; sports?: string[]; }
interface Slot { _id: string; date: string; startTime: string; endTime: string; price: number; }

export default function PublicRoomsPage() {
    const { user } = useAuth();
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ sport: '', city: '', description: '', maxPlayers: 10 });

    // Detail modal
    const [detailRoom, setDetailRoom] = useState<Room | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [loadingDetail, setLoadingDetail] = useState(false);

    // Ground booking (host only)
    const [showGroundPicker, setShowGroundPicker] = useState(false);
    const [grounds, setGrounds] = useState<Ground[]>([]);
    const [loadingGrounds, setLoadingGrounds] = useState(false);
    const [selectedGround, setSelectedGround] = useState<Ground | null>(null);
    const [slots, setSlots] = useState<Slot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
    const [booking, setBooking] = useState(false);

    useEffect(() => { fetchRooms(); }, []);

    const fetchRooms = async () => {
        try {
            const { data } = await api.get('/public/rooms', { params: { limit: 100 } });
            setRooms(data.data || []);
        } catch { setRooms([]); }
        finally { setLoading(false); }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        setCreating(true);
        try {
            await api.post('/rooms', form);
            toast.success('Room created! You are the first member.');
            setShowCreate(false);
            setForm({ sport: '', city: '', description: '', maxPlayers: 10 });
            fetchRooms();
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Failed to create room');
        } finally { setCreating(false); }
    };

    const handleJoin = async (roomId: string) => {
        if (!user) return;
        try {
            await api.post(`/rooms/${roomId}/join`);
            toast.success('Joined room! 🎉');
            fetchRooms();
            if (detailRoom?._id === roomId) openDetail(roomId);
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Failed to join room');
        }
    };

    const handleLeave = async (roomId: string) => {
        if (!user) return;
        try {
            await api.post(`/rooms/${roomId}/leave`);
            toast.success('Left room');
            fetchRooms();
            if (detailRoom?._id === roomId) openDetail(roomId);
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Failed to leave room');
        }
    };

    const handleCancel = async (roomId: string) => {
        if (!user) return;
        try {
            await api.patch(`/rooms/${roomId}/close`);
            toast.success('Room cancelled');
            setDetailRoom(null);
            fetchRooms();
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Failed to cancel');
        }
    };

    const openDetail = async (roomId: string) => {
        setLoadingDetail(true);
        try {
            const { data } = await api.get(`/rooms/${roomId}`);
            setDetailRoom(data.data.room);
            setMembers(data.data.members || []);
        } catch {
            toast.error('Could not load room details');
        } finally { setLoadingDetail(false); }
    };

    // ─── Ground picker for host ──────────────────────────────────────────
    const openGroundPicker = async () => {
        setShowGroundPicker(true);
        setSelectedGround(null);
        setSelectedSlot(null);
        setSlots([]);
        setLoadingGrounds(true);
        try {
            const { data } = await api.get('/public/grounds', { params: { limit: 100 } });
            setGrounds(data.data || []);
        } catch { setGrounds([]); }
        finally { setLoadingGrounds(false); }
    };

    const pickGround = async (g: Ground) => {
        setSelectedGround(g);
        setSelectedSlot(null);
        setLoadingSlots(true);
        try {
            const { data } = await api.get(`/public/grounds/${g._id}/slots`);
            setSlots(data.data || []);
        } catch { setSlots([]); }
        finally { setLoadingSlots(false); }
    };

    const handleLinkGround = async () => {
        if (!detailRoom || !selectedGround || !selectedSlot) return;
        setBooking(true);
        try {
            await api.post(`/rooms/${detailRoom._id}/link-ground`, {
                groundId: selectedGround._id,
                slotId: selectedSlot._id,
            });
            toast.success('Ground booked & linked to room! 🏟️');
            setShowGroundPicker(false);
            openDetail(detailRoom._id);
            fetchRooms();
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Failed to book ground');
        } finally { setBooking(false); }
    };

    const isMember = (room: Room) => members.some(m => m.userId?._id === user?._id);
    const isCreator = (room: Room) => room.createdBy?._id === user?._id;

    const filtered = rooms.filter(r => {
        if (!search) return true;
        const q = search.toLowerCase();
        return r.sport.toLowerCase().includes(q) || r.city.toLowerCase().includes(q) || (r.description?.toLowerCase().includes(q));
    });

    const statusColors: Record<string, string> = {
        open: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
        full: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
        finalized: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
        completed: 'bg-surface-500/15 text-surface-300 border-surface-500/20',
        cancelled: 'bg-red-500/15 text-red-400 border-red-500/20',
    };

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
                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-surface-900 to-surface-900" />
                <div className="absolute top-1/2 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-medium mb-6">
                        <Users className="w-4 h-4" /> Find Teammates
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-4">
                        Game <span className="bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent">Rooms</span>
                    </h1>
                    <p className="text-lg text-surface-400 max-w-xl mx-auto">
                        Create or join game rooms to find players, then the host books a ground for everyone.
                    </p>
                </div>
            </section>

            {/* Controls */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
                <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-2xl bg-surface-800/80 border border-surface-700/50 backdrop-blur-xl">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                        <input type="text" placeholder="Search by sport or city..." value={search} onChange={e => setSearch(e.target.value)} className="input pl-10" />
                    </div>
                    {user ? (
                        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary whitespace-nowrap">
                            <Plus className="w-4 h-4" /> Create Room
                        </button>
                    ) : (
                        <Link to="/login" className="btn-primary whitespace-nowrap flex items-center gap-2">
                            <LogIn className="w-4 h-4" /> Login to Create
                        </Link>
                    )}
                </div>
            </section>

            {/* Create Form */}
            {showCreate && user && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
                    <form onSubmit={handleCreate} className="p-6 rounded-2xl bg-surface-800 border border-surface-700/50 space-y-4">
                        <h3 className="text-lg font-semibold text-white mb-2">Create a New Room</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="label">Sport *</label>
                                <input required value={form.sport} onChange={e => setForm({ ...form, sport: e.target.value })} className="input" placeholder="e.g. Football, Cricket" />
                            </div>
                            <div>
                                <label className="label">City *</label>
                                <input required value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="input" placeholder="e.g. Lahore" />
                            </div>
                            <div>
                                <label className="label">Max Players *</label>
                                <input required type="number" min={2} max={50} value={form.maxPlayers} onChange={e => setForm({ ...form, maxPlayers: +e.target.value })} className="input" />
                            </div>
                        </div>
                        <div>
                            <label className="label">Description</label>
                            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="input min-h-[80px]" placeholder="Tell players about your game..." />
                        </div>
                        <div className="flex gap-3 justify-end">
                            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
                            <button type="submit" disabled={creating} className="btn-primary">
                                {creating ? 'Creating...' : 'Create Room'}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* Rooms List */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {loading ? (
                    <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-20">
                        <Users className="w-16 h-16 text-surface-600 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-surface-300 mb-2">No Rooms Found</h3>
                        <p className="text-surface-500">Be the first to create a game room!</p>
                    </div>
                ) : (
                    <>
                        <p className="text-sm text-surface-400 mb-6">{filtered.length} room{filtered.length !== 1 ? 's' : ''} available</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filtered.map(room => (
                                <div key={room._id} className="group rounded-2xl bg-surface-800/50 border border-surface-700/50 overflow-hidden hover:border-purple-500/30 hover:shadow-xl hover:shadow-purple-500/5 transition-all duration-300 hover:-translate-y-1">
                                    <div className="p-6">
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <Trophy className="w-4 h-4 text-purple-400" />
                                                    <h3 className="text-lg font-semibold text-white group-hover:text-purple-400 transition-colors">{room.sport}</h3>
                                                </div>
                                                <div className="flex items-center gap-1.5 text-sm text-surface-400">
                                                    <MapPin className="w-3.5 h-3.5" /> {room.city}
                                                </div>
                                            </div>
                                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusColors[room.status] || statusColors.open}`}>
                                                {room.status}
                                            </span>
                                        </div>

                                        {room.description && <p className="text-sm text-surface-400 mb-4 line-clamp-2">{room.description}</p>}

                                        {/* Linked ground badge */}
                                        {room.linkedGround?.groundName && (
                                            <div className="mb-4 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
                                                <MapPinned className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                                <span className="text-xs font-medium text-emerald-400 truncate">{room.linkedGround.groundName}</span>
                                            </div>
                                        )}

                                        {/* Player Bar */}
                                        <div className="mb-4">
                                            <div className="flex items-center justify-between text-sm mb-1.5">
                                                <span className="text-surface-400">Players</span>
                                                <span className="font-medium text-surface-200">{room.currentPlayers}/{room.maxPlayers}</span>
                                            </div>
                                            <div className="w-full h-2 rounded-full bg-surface-700">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${room.currentPlayers >= room.maxPlayers ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-purple-500 to-purple-400'}`}
                                                    style={{ width: `${(room.currentPlayers / room.maxPlayers) * 100}%` }}
                                                />
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs text-surface-500">by {room.createdBy?.name || 'Anonymous'}</span>
                                            <div className="flex gap-2">
                                                <button onClick={() => openDetail(room._id)} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-700 text-surface-300 hover:bg-surface-600 transition-colors flex items-center gap-1">
                                                    <Eye className="w-3 h-3" /> View
                                                </button>
                                                {room.status === 'open' && user && (
                                                    <button onClick={() => handleJoin(room._id)} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 text-white hover:bg-purple-500 transition-colors flex items-center gap-1">
                                                        <UserPlus className="w-3 h-3" /> Join
                                                    </button>
                                                )}
                                                {room.status === 'open' && !user && (
                                                    <Link to="/login" className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-700 text-surface-300 hover:bg-surface-600 transition-colors">Login to Join</Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </section>

            {/* ─── Room Detail Modal ──────────────────────────────────────────── */}
            {(detailRoom || loadingDetail) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setDetailRoom(null); setShowGroundPicker(false); }} />
                    <div className="relative w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-2xl bg-surface-800 border border-surface-700/50 shadow-2xl">
                        {loadingDetail && !detailRoom ? (
                            <div className="flex justify-center p-10"><div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" /></div>
                        ) : detailRoom && !showGroundPicker ? (
                            <>
                                {/* Header */}
                                <div className="sticky top-0 bg-surface-800 border-b border-surface-700/50 p-5 flex items-center justify-between z-10">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <Trophy className="w-5 h-5 text-purple-400" />
                                            <h3 className="text-lg font-bold text-white">{detailRoom.sport}</h3>
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusColors[detailRoom.status]}`}>{detailRoom.status}</span>
                                        </div>
                                        <p className="text-sm text-surface-400 mt-0.5">{detailRoom.city} · Host: {detailRoom.createdBy?.name}</p>
                                    </div>
                                    <button onClick={() => setDetailRoom(null)} className="p-2 hover:bg-surface-700 rounded-xl transition-colors">
                                        <X className="w-5 h-5 text-surface-400" />
                                    </button>
                                </div>

                                <div className="p-5 space-y-5">
                                    {detailRoom.description && <p className="text-sm text-surface-300 leading-relaxed">{detailRoom.description}</p>}

                                    {/* Linked Ground Info — visible to ALL members */}
                                    {detailRoom.linkedGround?.groundName ? (
                                        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                                            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                                                <MapPinned className="w-4 h-4" /> Ground Booked
                                            </div>
                                            <div className="text-white font-medium">{detailRoom.linkedGround.groundName}</div>
                                            <div className="flex items-center gap-3 text-sm text-surface-300">
                                                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-surface-400" />
                                                    {new Date(detailRoom.linkedGround.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                                </span>
                                                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-surface-400" />
                                                    {detailRoom.linkedGround.startTime} – {detailRoom.linkedGround.endTime}
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-3 rounded-xl bg-surface-700/30 border border-surface-700/50 text-sm text-surface-400 flex items-center gap-2">
                                            <MapPinned className="w-4 h-4" /> No ground booked yet
                                        </div>
                                    )}

                                    {/* Player count */}
                                    <div>
                                        <div className="flex items-center justify-between text-sm mb-1.5">
                                            <span className="text-surface-400 font-medium">Players Joined</span>
                                            <span className="font-semibold text-white">{detailRoom.currentPlayers}/{detailRoom.maxPlayers}</span>
                                        </div>
                                        <div className="w-full h-3 rounded-full bg-surface-700">
                                            <div
                                                className={`h-full rounded-full transition-all ${detailRoom.currentPlayers >= detailRoom.maxPlayers ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-purple-500 to-purple-400'}`}
                                                style={{ width: `${(detailRoom.currentPlayers / detailRoom.maxPlayers) * 100}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Members */}
                                    <div>
                                        <h4 className="text-sm font-semibold text-surface-300 mb-3 flex items-center gap-2">
                                            <Users className="w-4 h-4 text-purple-400" /> Members ({members.length})
                                        </h4>
                                        <div className="space-y-2">
                                            {members.map(m => (
                                                <div key={m._id} className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-700/30 border border-surface-700/50">
                                                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                                                        {m.userId?.name?.charAt(0) || '?'}
                                                    </div>
                                                    <span className="text-sm text-surface-200 font-medium flex-1">{m.userId?.name || 'Unknown'}</span>
                                                    {m.userId?._id === detailRoom.createdBy?._id && (
                                                        <span className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-[10px] font-semibold text-purple-400">Host</span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Action buttons */}
                                    <div className="border-t border-surface-700/50 pt-4 space-y-3">
                                        {!user && (
                                            <Link to="/login" className="w-full py-3 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-500 transition-colors flex items-center justify-center gap-2">
                                                <LogIn className="w-4 h-4" /> Login to Join
                                            </Link>
                                        )}

                                        {user && detailRoom.status === 'open' && !isMember(detailRoom) && (
                                            <button onClick={() => handleJoin(detailRoom._id)} className="w-full py-3 rounded-xl bg-purple-600 text-white text-sm font-semibold hover:bg-purple-500 transition-colors flex items-center justify-center gap-2">
                                                <UserPlus className="w-4 h-4" /> Join This Room
                                            </button>
                                        )}

                                        {user && isMember(detailRoom) && !isCreator(detailRoom) && detailRoom.status !== 'cancelled' && (
                                            <button onClick={() => handleLeave(detailRoom._id)} className="w-full py-2.5 rounded-xl bg-surface-700 text-surface-300 text-sm font-semibold hover:bg-red-500/10 hover:text-red-400 transition-colors flex items-center justify-center gap-2">
                                                <UserMinus className="w-4 h-4" /> Leave Room
                                            </button>
                                        )}

                                        {/* Host-only: Book a Ground (only if no ground linked yet) */}
                                        {user && isCreator(detailRoom) && !detailRoom.linkedGround?.groundId && (detailRoom.status === 'open' || detailRoom.status === 'full') && (
                                            <button
                                                onClick={openGroundPicker}
                                                className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2"
                                            >
                                                <Calendar className="w-4 h-4" /> Book a Ground for This Game
                                            </button>
                                        )}

                                        {user && isCreator(detailRoom) && detailRoom.status === 'open' && (
                                            <button onClick={() => handleCancel(detailRoom._id)} className="w-full py-2.5 rounded-xl bg-surface-700 text-surface-300 text-sm font-semibold hover:bg-red-500/10 hover:text-red-400 transition-colors flex items-center justify-center gap-2">
                                                <X className="w-4 h-4" /> Cancel Room
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </>
                        ) : detailRoom && showGroundPicker ? (
                            /* ─── Ground Picker (host only) ─────────────────────────── */
                            <>
                                <div className="sticky top-0 bg-surface-800 border-b border-surface-700/50 p-5 flex items-center justify-between z-10">
                                    <div>
                                        <h3 className="text-lg font-bold text-white">
                                            {selectedGround ? `Pick a Slot — ${selectedGround.name}` : 'Choose a Ground'}
                                        </h3>
                                        <p className="text-sm text-surface-400 mt-0.5">Booking for room: {detailRoom.sport}</p>
                                    </div>
                                    <button onClick={() => { if (selectedGround) { setSelectedGround(null); setSlots([]); } else setShowGroundPicker(false); }} className="p-2 hover:bg-surface-700 rounded-xl transition-colors">
                                        <X className="w-5 h-5 text-surface-400" />
                                    </button>
                                </div>

                                <div className="p-5 space-y-3">
                                    {!selectedGround ? (
                                        /* Ground list */
                                        loadingGrounds ? (
                                            <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                                        ) : grounds.length === 0 ? (
                                            <p className="text-center text-surface-400 py-10">No grounds available</p>
                                        ) : (
                                            grounds.map(g => (
                                                <button
                                                    key={g._id}
                                                    onClick={() => pickGround(g)}
                                                    className="w-full p-4 rounded-xl border-2 border-surface-700 bg-surface-700/30 hover:border-emerald-500/50 transition-all text-left flex items-center gap-3"
                                                >
                                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                                                        {g.name?.charAt(0) || 'G'}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-semibold text-white">{g.name}</div>
                                                        {g.city && <div className="text-xs text-surface-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{g.city}</div>}
                                                    </div>
                                                </button>
                                            ))
                                        )
                                    ) : (
                                        /* Slot picker */
                                        <>
                                            {loadingSlots ? (
                                                <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                                            ) : Object.keys(slotsByDate).length === 0 ? (
                                                <div className="text-center py-10">
                                                    <Calendar className="w-10 h-10 text-surface-600 mx-auto mb-3" />
                                                    <p className="text-surface-400">No available slots for this ground.</p>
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
                                                                const sel = selectedSlot?._id === slot._id;
                                                                return (
                                                                    <button
                                                                        key={slot._id}
                                                                        onClick={() => setSelectedSlot(sel ? null : slot)}
                                                                        className={`p-3 rounded-xl border-2 text-left transition-all duration-200 ${sel ? 'border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10' : 'border-surface-700 bg-surface-700/30 hover:border-surface-600'}`}
                                                                    >
                                                                        <div className="text-sm text-surface-200 font-medium flex items-center gap-1">
                                                                            <Clock className="w-3.5 h-3.5 text-surface-400" />
                                                                            {slot.startTime} – {slot.endTime}
                                                                        </div>
                                                                        <div className="text-sm text-emerald-400 font-semibold mt-1">₹{slot.price}</div>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                ))
                                            )}

                                            {Object.keys(slotsByDate).length > 0 && (
                                                <div className="pt-3 border-t border-surface-700/50">
                                                    {selectedSlot ? (
                                                        <button
                                                            onClick={handleLinkGround}
                                                            disabled={booking}
                                                            className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                                                        >
                                                            {booking ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <>Book & Link to Room — ₹{selectedSlot.price}</>}
                                                        </button>
                                                    ) : (
                                                        <p className="text-center text-sm text-surface-400">Select a time slot above</p>
                                                    )}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}
        </div>
    );
}
