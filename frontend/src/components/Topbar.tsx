import { LogOut, Bell, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Topbar() {
    const { user, logout } = useAuth();

    return (
        <header className="h-16 glass border-b border-surface-700/50 flex items-center justify-between px-6 sticky top-0 z-20">
            {/* Search */}
            <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
                <input type="text" placeholder="Search..." className="input pl-10 bg-surface-700/30 border-surface-700" />
            </div>

            {/* Right */}
            <div className="flex items-center gap-4">
                <button className="relative p-2.5 rounded-xl hover:bg-surface-700/50 transition-colors text-surface-400 hover:text-surface-200">
                    <Bell className="w-5 h-5" />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full ring-2 ring-surface-800" />
                </button>

                <div className="h-8 w-px bg-surface-700" />

                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {user?.name?.charAt(0) || 'A'}
                    </div>
                    <div className="hidden sm:block">
                        <p className="text-sm font-semibold text-surface-100">{user?.name}</p>
                        <p className="text-xs text-surface-400">{user?.role}</p>
                    </div>
                </div>

                <button
                    onClick={logout}
                    className="p-2.5 rounded-xl hover:bg-red-500/10 text-surface-400 hover:text-red-400 transition-colors"
                    title="Logout"
                >
                    <LogOut className="w-5 h-5" />
                </button>
            </div>
        </header>
    );
}
