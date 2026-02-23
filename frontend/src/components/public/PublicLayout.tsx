import { Outlet } from 'react-router-dom';
import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';

export default function PublicLayout() {
    return (
        <div className="min-h-screen bg-surface-900 flex flex-col">
            <PublicNavbar />
            <main className="flex-1 pt-16">
                <Outlet />
            </main>
            <PublicFooter />
        </div>
    );
}
