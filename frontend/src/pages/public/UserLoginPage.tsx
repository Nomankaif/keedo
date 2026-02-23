import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, Zap, Eye, EyeOff } from 'lucide-react';
import api from '../../api/client';
import toast from 'react-hot-toast';

export default function UserLoginPage() {
    const [form, setForm] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await api.post('/auth/login', form);
            localStorage.setItem('accessToken', data.data.accessToken);
            localStorage.setItem('refreshToken', data.data.refreshToken);
            toast.success('Welcome back!');
            const role = data.data.user?.role;
            window.location.href = '/admin';
        } catch (err: any) {
            toast.error(err.response?.data?.error?.message || 'Invalid credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center py-20 px-4 relative">
            {/* BG Effects */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary-900/20 via-surface-900 to-surface-900" />
            <div className="absolute top-1/3 -right-32 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/3 -left-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />

            <div className="relative w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-8">
                    <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30">
                            <Zap className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xl font-bold bg-gradient-to-r from-white to-surface-300 bg-clip-text text-transparent">SportSpot</span>
                    </Link>
                    <h2 className="text-2xl font-bold text-white mt-4">Welcome back</h2>
                    <p className="text-surface-400 mt-2">Sign in to your account to continue</p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-8 rounded-2xl bg-surface-800/80 border border-surface-700/50 backdrop-blur-xl space-y-5">
                    <div>
                        <label className="label">Email Address</label>
                        <input
                            required
                            type="email"
                            value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                            className="input"
                            placeholder="john@example.com"
                        />
                    </div>

                    <div>
                        <label className="label">Password</label>
                        <div className="relative">
                            <input
                                required
                                type={showPassword ? 'text' : 'password'}
                                value={form.password}
                                onChange={e => setForm({ ...form, password: e.target.value })}
                                className="input pr-10"
                                placeholder="Enter your password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-200 transition-colors"
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full btn-primary py-3 text-base"
                    >
                        {loading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <>
                                <LogIn className="w-5 h-5" />
                                Sign In
                            </>
                        )}
                    </button>

                    <p className="text-center text-sm text-surface-400">
                        Don't have an account?{' '}
                        <Link to="/signup" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
                            Sign up
                        </Link>
                    </p>
                </form>

                {/* Admin link */}
                <p className="text-center text-xs text-surface-600 mt-6">
                    Admin?{' '}
                    <Link to="/admin/login" className="text-surface-500 hover:text-surface-300 transition-colors">
                        Go to admin panel
                    </Link>
                </p>
            </div>
        </div>
    );
}
