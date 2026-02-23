import { NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, Users, DoorOpen, MapPin, Dumbbell,
    CalendarCheck, CreditCard, ShieldAlert, ChevronLeft, ChevronRight, Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface SidebarLink {
    to: string;
    icon: typeof LayoutDashboard;
    label: string;
    roles: string[];  // which roles can see this link
}

const allLinks: SidebarLink[] = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', roles: ['SuperAdmin', 'Support', 'GroundOwner', 'Trainer', 'User'] },
    { to: '/admin/users', icon: Users, label: 'Users', roles: ['SuperAdmin', 'Support'] },
    { to: '/admin/rooms', icon: DoorOpen, label: 'Rooms', roles: ['SuperAdmin', 'Support'] },
    { to: '/admin/grounds', icon: MapPin, label: 'All Grounds', roles: ['SuperAdmin', 'Support'] },
    { to: '/admin/my-grounds', icon: MapPin, label: 'My Grounds', roles: ['GroundOwner'] },
    { to: '/admin/trainers', icon: Dumbbell, label: 'All Trainers', roles: ['SuperAdmin', 'Support'] },
    { to: '/admin/my-profile', icon: Dumbbell, label: 'My Profile', roles: ['Trainer'] },
    { to: '/admin/bookings', icon: CalendarCheck, label: 'Bookings', roles: ['SuperAdmin', 'Support', 'GroundOwner', 'Trainer', 'User'] },
    { to: '/admin/payments', icon: CreditCard, label: 'Payments', roles: ['SuperAdmin', 'Support'] },
    { to: '/admin/disputes', icon: ShieldAlert, label: 'Disputes', roles: ['SuperAdmin', 'Support'] },
];

export default function Sidebar() {
    const [collapsed, setCollapsed] = useState(false);
    const location = useLocation();
    const { user } = useAuth();

    const links = allLinks.filter(l => user?.role && l.roles.includes(user.role));

    return (
        <aside className={`${collapsed ? 'w-20' : 'w-64'} h-screen sticky top-0 glass border-r border-surface-700/50 flex flex-col transition-all duration-300 z-30`}>
            {/* Logo */}
            <div className="h-16 flex items-center px-5 gap-3 border-b border-surface-700/50">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary-500/30">
                    <Zap className="w-5 h-5 text-white" />
                </div>
                {!collapsed && <span className="font-bold text-lg bg-gradient-to-r from-white to-surface-300 bg-clip-text text-transparent">SportsAdmin</span>}
            </div>

            {/* Nav */}
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
                {links.map(({ to, icon: Icon, label }) => {
                    const active = location.pathname === to || (to !== '/admin' && location.pathname.startsWith(to));
                    return (
                        <NavLink
                            key={to}
                            to={to}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                ${active
                                    ? 'bg-primary-600/15 text-primary-400 border border-primary-500/20 shadow-sm shadow-primary-500/10'
                                    : 'text-surface-400 hover:text-surface-100 hover:bg-surface-700/50'
                                }`}
                        >
                            <Icon className={`w-5 h-5 flex-shrink-0 ${active ? 'text-primary-400' : 'text-surface-500 group-hover:text-surface-300'}`} />
                            {!collapsed && <span>{label}</span>}
                        </NavLink>
                    );
                })}
            </nav>

            {/* Collapse toggle */}
            <button
                onClick={() => setCollapsed(!collapsed)}
                className="h-12 flex items-center justify-center border-t border-surface-700/50 text-surface-400 hover:text-surface-200 hover:bg-surface-700/30 transition-colors"
            >
                {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>
        </aside>
    );
}
