import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Zap, MapPin, Dumbbell, User } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';

type RoleOption = 'User' | 'GroundOwner' | 'Trainer';

const roles: { value: RoleOption; label: string; icon: typeof User; desc: string; color: string }[] = [
    { value: 'User', label: 'Player', icon: User, desc: 'Browse & book grounds and coaches', color: 'from-blue-500 to-cyan-500' },
    { value: 'GroundOwner', label: 'Ground Owner', icon: MapPin, desc: 'List your grounds & manage bookings', color: 'from-emerald-500 to-green-500' },
    { value: 'Trainer', label: 'Fitness Coach', icon: Dumbbell, desc: 'Offer coaching & manage sessions', color: 'from-purple-500 to-pink-500' },
];

export default function SignupPage() {
    const navigate = useNavigate();
    const [role, setRole] = useState<RoleOption>('User');
    const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', city: '' });
    const [showPw, setShowPw] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await api.post('/auth/register', { ...form, role });
            localStorage.setItem('accessToken', data.data.accessToken);
            localStorage.setItem('refreshToken', data.data.refreshToken);
            toast.success('Account created successfully!');
            // Full reload so AuthProvider picks up new token
            window.location.href = '/admin';
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setForm(prev => ({ ...prev, [field]: e.target.value }));

    return (
        <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
            </div>

            <div className="relative w-full max-w-lg">
                {/* Logo */}
                <div className="text-center mb-6">
                    <Link to="/" className="inline-flex items-center gap-2">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-2xl shadow-primary-500/30">
                            <Zap className="w-6 h-6 text-white" />
                        </div>
                    </Link>
                    <h1 className="text-2xl font-bold text-white mt-3">Create Your Account</h1>
                    <p className="text-surface-400 text-sm mt-1">Join the sports community</p>
                </div>

                <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 shadow-2xl space-y-5">
                    {/* Role Selection */}
                    <div>
                        <label className="label mb-2">I am a...</label>
                        <div className="grid grid-cols-3 gap-2">
                            {roles.map(r => {
                                const Icon = r.icon;
                                const active = role === r.value;
                                return (
                                    <button
                                        key={r.value}
                                        type="button"
                                        onClick={() => setRole(r.value)}
                                        className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all duration-200 text-center
                                            ${active
                                                ? 'border-primary-500 bg-primary-500/10 shadow-lg shadow-primary-500/10'
                                                : 'border-surface-700 bg-surface-800/50 hover:border-surface-600'
                                            }`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${r.color} flex items-center justify-center ${active ? 'shadow-lg' : 'opacity-60'} transition-all`}>
                                            <Icon className="w-5 h-5 text-white" />
                                        </div>
                                        <span className={`text-xs font-semibold ${active ? 'text-white' : 'text-surface-400'}`}>{r.label}</span>
                                        <span className="text-[10px] text-surface-500 leading-tight">{r.desc}</span>
                                        {active && (
                                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Form Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="label">Full Name</label>
                            <input type="text" className="input" placeholder="John Doe" value={form.name} onChange={set('name')} required />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="label">Email</label>
                            <input type="email" className="input" placeholder="john@example.com" value={form.email} onChange={set('email')} required />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="label">Password</label>
                            <div className="relative">
                                <input type={showPw ? 'text' : 'password'} className="input pr-11" placeholder="••••••••" value={form.password} onChange={set('password')} required minLength={6} />
                                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-200">
                                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="label">Phone</label>
                            <input type="tel" className="input" placeholder="+92 300 1234567" value={form.phone} onChange={set('phone')} />
                        </div>
                        <div>
                            <label className="label">City</label>
                            <input type="text" className="input" placeholder="Karachi" value={form.city} onChange={set('city')} />
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
                        {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Account'}
                    </button>

                    <p className="text-center text-sm text-surface-400">
                        Already have an account? <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">Sign In</Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
