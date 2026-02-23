import type { ReactNode } from 'react';
import { type LucideIcon } from 'lucide-react';

interface Props {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: string;
    trendUp?: boolean;
    color?: 'primary' | 'emerald' | 'amber' | 'red' | 'blue';
}

const colorMap = {
    primary: { bg: 'bg-primary-500/10', icon: 'text-primary-400', ring: 'ring-primary-500/20' },
    emerald: { bg: 'bg-emerald-500/10', icon: 'text-emerald-400', ring: 'ring-emerald-500/20' },
    amber: { bg: 'bg-amber-500/10', icon: 'text-amber-400', ring: 'ring-amber-500/20' },
    red: { bg: 'bg-red-500/10', icon: 'text-red-400', ring: 'ring-red-500/20' },
    blue: { bg: 'bg-blue-500/10', icon: 'text-blue-400', ring: 'ring-blue-500/20' },
};

export default function StatsCard({ title, value, icon: Icon, trend, trendUp, color = 'primary' }: Props) {
    const c = colorMap[color];
    return (
        <div className="card-hover">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-surface-400 mb-1">{title}</p>
                    <p className="text-3xl font-bold text-white">{value}</p>
                    {trend && (
                        <p className={`text-xs mt-2 font-medium ${trendUp ? 'text-emerald-400' : 'text-red-400'}`}>
                            {trendUp ? '↑' : '↓'} {trend}
                        </p>
                    )}
                </div>
                <div className={`w-12 h-12 rounded-2xl ${c.bg} ring-1 ${c.ring} flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${c.icon}`} />
                </div>
            </div>
        </div>
    );
}
