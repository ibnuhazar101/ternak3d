'use client';

import { useAuth } from '@/lib/auth-context';
import FarmDashboard from '@/components/FarmDashboard';
import LoginScreen from '@/components/LoginScreen';

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          height: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0b130d',
          color: '#7f9f88',
          fontSize: 13,
          fontFamily: 'ui-sans-serif, system-ui',
        }}
      >
        Memuat...
      </div>
    );
  }

  return user ? <FarmDashboard /> : <LoginScreen />;
}
