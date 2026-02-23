import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Zap, LogOut, User, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/grounds', label: 'Grounds' },
    { to: '/coaches', label: 'Coaches' },
    { to: '/rooms', label: 'Rooms' },
];

export default function PublicNavbar() {
    const [open, setOpen] = useState(false);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-surface-900/80 border-b border-surface-700/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2.5 group">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-shadow">
                            <Zap className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-lg font-bold bg-gradient-to-r from-white to-surface-300 bg-clip-text text-transparent">
                            SportSpot
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden md:flex items-center gap-1">
                        {navLinks.map(({ to, label }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={to === '/'}
                                className={({ isActive }) =>
                                    `px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${isActive
                                        ? 'bg-primary-600/15 text-primary-400 border border-primary-500/20'
                                        : 'text-surface-300 hover:text-white hover:bg-surface-700/50'
                                    }`
                                }
                            >
                                {label}
                            </NavLink>
                        ))}
                    </nav>

                    {/* Auth Buttons */}
                    <div className="hidden md:flex items-center gap-3">
                        {user ? (
                            <>
                                <Link to="/admin" className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-800 border border-surface-700 hover:border-primary-500/30 transition-colors">
                                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold">
                                        {user.name?.charAt(0) || 'U'}
                                    </div>
                                    <span className="text-sm text-surface-200 font-medium">{user.name}</span>
                                </Link>
                                <Link to="/admin" className="p-2 rounded-xl text-surface-400 hover:text-primary-400 hover:bg-primary-500/10 transition-colors" title="Dashboard">
                                    <LayoutDashboard className="w-4 h-4" />
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className="p-2 rounded-xl text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                    title="Logout"
                                >
                                    <LogOut className="w-4 h-4" />
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="px-4 py-2 rounded-xl text-sm font-medium text-surface-300 hover:text-white hover:bg-surface-700/50 transition-all">
                                    Log In
                                </Link>
                                <Link to="/signup" className="px-5 py-2 rounded-xl text-sm font-semibold bg-primary-600 text-white hover:bg-primary-500 shadow-lg shadow-primary-500/25 transition-all">
                                    Sign Up
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile Hamburger */}
                    <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-xl text-surface-400 hover:text-white hover:bg-surface-700/50 transition-colors">
                        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {open && (
                <div className="md:hidden border-t border-surface-700/50 bg-surface-900/95 backdrop-blur-xl">
                    <nav className="px-4 py-3 space-y-1">
                        {navLinks.map(({ to, label }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={to === '/'}
                                onClick={() => setOpen(false)}
                                className={({ isActive }) =>
                                    `block px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive
                                        ? 'bg-primary-600/15 text-primary-400'
                                        : 'text-surface-300 hover:text-white hover:bg-surface-700/50'
                                    }`
                                }
                            >
                                {label}
                            </NavLink>
                        ))}
                        <div className="border-t border-surface-700/50 pt-3 mt-3 space-y-1">
                            {user ? (
                                <>
                                    <Link to="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-surface-200 hover:text-primary-400 hover:bg-primary-500/10 transition-colors">
                                        <LayoutDashboard className="w-4 h-4 text-primary-400" />
                                        My Dashboard
                                    </Link>
                                    <div className="flex items-center gap-2 px-4 py-2.5">
                                        <User className="w-4 h-4 text-primary-400" />
                                        <span className="text-sm text-surface-200">{user.name}</span>
                                    </div>
                                    <button onClick={() => { handleLogout(); setOpen(false); }} className="w-full text-left px-4 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link to="/login" onClick={() => setOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm text-surface-300 hover:text-white hover:bg-surface-700/50">Log In</Link>
                                    <Link to="/signup" onClick={() => setOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold bg-primary-600 text-white text-center hover:bg-primary-500">Sign Up</Link>
                                </>
                            )}
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
}
