import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

// Admin
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import AdminLogin from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import UserDetail from './pages/UserDetail';
import Rooms from './pages/Rooms';
import Grounds from './pages/Grounds';
import Trainers from './pages/Trainers';
import Bookings from './pages/Bookings';
import Payments from './pages/Payments';
import Disputes from './pages/Disputes';
import OwnerGroundsPage from './pages/OwnerGroundsPage';
import TrainerProfilePage from './pages/TrainerProfilePage';

// Public
import PublicLayout from './components/public/PublicLayout';
import HomePage from './pages/public/HomePage';
import PublicGroundsPage from './pages/public/PublicGroundsPage';
import PublicCoachesPage from './pages/public/PublicCoachesPage';
import PublicRoomsPage from './pages/public/PublicRoomsPage';
import SignupPage from './pages/public/SignupPage';
import UserLoginPage from './pages/public/UserLoginPage';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: { background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155', borderRadius: '12px' },
                        success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
                        error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
                    }}
                />
                <Routes>
                    {/* ─── Public Routes ──────────────────────────────── */}
                    <Route element={<PublicLayout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/grounds" element={<PublicGroundsPage />} />
                        <Route path="/coaches" element={<PublicCoachesPage />} />
                        <Route path="/rooms" element={<PublicRoomsPage />} />
                    </Route>
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/login" element={<UserLoginPage />} />

                    {/* ─── Admin Routes ──────────────────────────────── */}
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                        <Route path="/admin" element={<Dashboard />} />
                        {/* SuperAdmin / Support */}
                        <Route path="/admin/users" element={<Users />} />
                        <Route path="/admin/users/:id" element={<UserDetail />} />
                        <Route path="/admin/rooms" element={<Rooms />} />
                        <Route path="/admin/grounds" element={<Grounds />} />
                        <Route path="/admin/trainers" element={<Trainers />} />
                        <Route path="/admin/payments" element={<Payments />} />
                        <Route path="/admin/disputes" element={<Disputes />} />
                        {/* GroundOwner */}
                        <Route path="/admin/my-grounds" element={<OwnerGroundsPage />} />
                        {/* Trainer */}
                        <Route path="/admin/my-profile" element={<TrainerProfilePage />} />
                        {/* Shared */}
                        <Route path="/admin/bookings" element={<Bookings />} />
                    </Route>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
