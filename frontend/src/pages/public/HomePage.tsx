import { Link } from 'react-router-dom';
import { MapPin, Dumbbell, Users, CreditCard, ArrowRight, Star, Shield, Clock, Trophy, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const features = [
    { icon: MapPin, title: 'Book Grounds', desc: 'Find and book the best sports grounds near you with real-time availability.', color: 'from-emerald-400 to-emerald-600' },
    { icon: Dumbbell, title: 'Find Coaches', desc: 'Connect with certified professional coaches to level up your game.', color: 'from-blue-400 to-blue-600' },
    { icon: Users, title: 'Join Rooms', desc: 'Create or join game rooms to find teammates and opponents instantly.', color: 'from-purple-400 to-purple-600' },
    { icon: CreditCard, title: 'Easy Payments', desc: 'Secure and seamless payments for all your bookings in one place.', color: 'from-amber-400 to-amber-600' },
];

const steps = [
    { num: '01', title: 'Create Account', desc: 'Sign up in seconds and set up your sports profile.' },
    { num: '02', title: 'Explore', desc: 'Browse grounds, coaches, and open game rooms in your area.' },
    { num: '03', title: 'Book & Play', desc: 'Reserve your slot, join a room, and get on the field!' },
];

const stats = [
    { value: '500+', label: 'Sports Grounds', icon: MapPin },
    { value: '200+', label: 'Pro Coaches', icon: Trophy },
    { value: '10k+', label: 'Active Players', icon: Users },
    { value: '50+', label: 'Cities', icon: Star },
];

export default function HomePage() {
    const { user } = useAuth();
    return (
        <div className="overflow-hidden">
            {/* ─── Hero ──────────────────────────────────────────────── */}
            <section className="relative min-h-[90vh] flex items-center justify-center">
                {/* Background */}
                <div className="absolute inset-0">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary-900/40 via-surface-900 to-surface-900" />
                    <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
                    <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-500/5 rounded-full blur-3xl" />
                </div>

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium mb-8 animate-pulse">
                        <Star className="w-4 h-4" />
                        The #1 Sports Booking Platform
                    </div>

                    <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-tight mb-6">
                        <span className="bg-gradient-to-r from-white via-surface-100 to-surface-300 bg-clip-text text-transparent">
                            Your Sports,{' '}
                        </span>
                        <br />
                        <span className="bg-gradient-to-r from-primary-400 to-purple-400 bg-clip-text text-transparent">
                            Your Way
                        </span>
                    </h1>

                    <p className="text-lg sm:text-xl text-surface-400 max-w-2xl mx-auto mb-10 leading-relaxed">
                        Book premium sports grounds, train with professional coaches, and connect with players in your city — all in one platform.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link
                            to={user ? '/admin' : '/signup'}
                            className="group px-8 py-3.5 rounded-2xl font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-500 shadow-xl shadow-primary-500/25 hover:shadow-primary-500/40 transition-all duration-300 flex items-center gap-2"
                        >
                            {user ? (<><LayoutDashboard className="w-5 h-5" /> Go to Dashboard</>) : (<>Get Started Free <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>)}
                        </Link>
                        <Link
                            to="/grounds"
                            className="px-8 py-3.5 rounded-2xl font-semibold text-surface-200 bg-surface-800 border border-surface-700 hover:border-surface-600 hover:bg-surface-700 transition-all duration-300"
                        >
                            Explore Grounds
                        </Link>
                    </div>

                    {/* Trust Indicators */}
                    <div className="mt-16 flex flex-wrap items-center justify-center gap-8">
                        {[
                            { icon: Shield, text: 'Verified Venues' },
                            { icon: Clock, text: 'Instant Booking' },
                            { icon: Star, text: '4.9/5 Rating' },
                        ].map(({ icon: Icon, text }) => (
                            <div key={text} className="flex items-center gap-2 text-surface-400 text-sm">
                                <Icon className="w-4 h-4 text-primary-400" />
                                {text}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── Features ────────────────────────────────────────── */}
            <section className="py-24 relative">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Everything You Need</h2>
                        <p className="text-surface-400 text-lg max-w-xl mx-auto">One platform for all your sporting needs — from finding grounds to connecting with coaches.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map(({ icon: Icon, title, desc, color }) => (
                            <div key={title} className="group p-6 rounded-2xl bg-surface-800/50 border border-surface-700/50 hover:border-primary-500/30 hover:shadow-xl hover:shadow-primary-500/5 transition-all duration-300 hover:-translate-y-1">
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                                    <Icon className="w-6 h-6 text-white" />
                                </div>
                                <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                                <p className="text-sm text-surface-400 leading-relaxed">{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── How It Works ────────────────────────────────────── */}
            <section className="py-24 bg-surface-800/30 border-y border-surface-700/30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How It Works</h2>
                        <p className="text-surface-400 text-lg max-w-xl mx-auto">Get started in three simple steps and hit the field in minutes.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {steps.map(({ num, title, desc }, i) => (
                            <div key={num} className="relative text-center p-8">
                                <div className="text-6xl font-extrabold bg-gradient-to-b from-primary-500/20 to-transparent bg-clip-text text-transparent mb-4">{num}</div>
                                <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
                                <p className="text-surface-400 leading-relaxed">{desc}</p>
                                {i < 2 && (
                                    <div className="hidden md:block absolute top-16 -right-4 w-8">
                                        <ArrowRight className="w-6 h-6 text-surface-600" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── Stats ──────────────────────────────────────────── */}
            <section className="py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                        {stats.map(({ value, label, icon: Icon }) => (
                            <div key={label} className="text-center p-8 rounded-2xl bg-surface-800/50 border border-surface-700/50 hover:border-primary-500/20 transition-all">
                                <Icon className="w-8 h-8 text-primary-400 mx-auto mb-4" />
                                <div className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-primary-400 to-purple-400 bg-clip-text text-transparent mb-2">{value}</div>
                                <div className="text-sm text-surface-400 font-medium">{label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── CTA ────────────────────────────────────────────── */}
            {!user && (
                <section className="py-24">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 to-primary-800 p-12 sm:p-16 text-center">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
                            <div className="relative">
                                <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ready to Play?</h2>
                                <p className="text-primary-100 text-lg max-w-lg mx-auto mb-8">
                                    Join thousands of sports enthusiasts. Create your free account and start booking today.
                                </p>
                                <Link
                                    to="/signup"
                                    className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-white text-primary-700 font-semibold shadow-xl hover:shadow-2xl hover:bg-primary-50 transition-all duration-300"
                                >
                                    Create Free Account
                                    <ArrowRight className="w-5 h-5" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
