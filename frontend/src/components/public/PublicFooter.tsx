import { Link } from 'react-router-dom';
import { Zap, Mail, MapPin, Phone } from 'lucide-react';

export default function PublicFooter() {
    return (
        <footer className="bg-surface-800/50 border-t border-surface-700/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="md:col-span-1">
                        <Link to="/" className="flex items-center gap-2.5 mb-4">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30">
                                <Zap className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-lg font-bold bg-gradient-to-r from-white to-surface-300 bg-clip-text text-transparent">SportSpot</span>
                        </Link>
                        <p className="text-sm text-surface-400 leading-relaxed">
                            Your one-stop platform to book sports grounds, find professional coaches, and connect with fellow players.
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h4 className="text-sm font-semibold text-surface-200 uppercase tracking-wider mb-4">Quick Links</h4>
                        <ul className="space-y-2.5">
                            {[
                                { to: '/', label: 'Home' },
                                { to: '/grounds', label: 'Grounds' },
                                { to: '/coaches', label: 'Coaches' },
                                { to: '/rooms', label: 'Rooms' },
                            ].map(l => (
                                <li key={l.to}>
                                    <Link to={l.to} className="text-sm text-surface-400 hover:text-primary-400 transition-colors">{l.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Support */}
                    <div>
                        <h4 className="text-sm font-semibold text-surface-200 uppercase tracking-wider mb-4">Support</h4>
                        <ul className="space-y-2.5">
                            {['Help Center', 'Terms of Service', 'Privacy Policy', 'FAQ'].map(l => (
                                <li key={l}>
                                    <span className="text-sm text-surface-400 hover:text-primary-400 transition-colors cursor-pointer">{l}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h4 className="text-sm font-semibold text-surface-200 uppercase tracking-wider mb-4">Contact</h4>
                        <ul className="space-y-3">
                            <li className="flex items-center gap-2 text-sm text-surface-400">
                                <Mail className="w-4 h-4 text-primary-400 flex-shrink-0" />
                                support@sportspot.com
                            </li>
                            <li className="flex items-center gap-2 text-sm text-surface-400">
                                <Phone className="w-4 h-4 text-primary-400 flex-shrink-0" />
                                +1 (555) 123-4567
                            </li>
                            <li className="flex items-center gap-2 text-sm text-surface-400">
                                <MapPin className="w-4 h-4 text-primary-400 flex-shrink-0" />
                                123 Sports Avenue, CA
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-10 pt-6 border-t border-surface-700/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-surface-500">&copy; {new Date().getFullYear()} SportSpot. All rights reserved.</p>
                    <div className="flex items-center gap-6">
                        <span className="text-xs text-surface-500 hover:text-surface-300 cursor-pointer transition-colors">Terms</span>
                        <span className="text-xs text-surface-500 hover:text-surface-300 cursor-pointer transition-colors">Privacy</span>
                        <span className="text-xs text-surface-500 hover:text-surface-300 cursor-pointer transition-colors">Cookies</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
