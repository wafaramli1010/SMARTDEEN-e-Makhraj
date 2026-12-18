import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import { auth } from './firebase';
import {
  isAndroidNativeApp,
  signOutNativeGoogle,
} from './lib/nativeGoogleAuth';
import AuthRoute from './routes/auth';

import IndexRoute from './routes/index';
import MakhrajRoute from './routes/makhraj';
import SemakRoute from './routes/semak';
import RekodRoute from './routes/rekod';
import KeliruRoute from './routes/keliru';
import FatihahRoute from './routes/fatihah';
import TetapanRoute from './routes/tetapan';
import BottomNav from './components/BottomNav';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [previousPath, setPreviousPath] = useState<string>('/');

  useEffect(() => {
    return onAuthStateChanged(
      auth,
      (firebaseUser) => {
        setUser(firebaseUser);
        setAuthError('');
        setAuthReady(true);

        if (firebaseUser) {
          const email = firebaseUser.email ?? '';
          const loginType = firebaseUser.providerData.some(
            (provider) => provider.providerId === 'google.com',
          )
            ? 'Google'
            : 'Email';

          localStorage.setItem(
            'emakhraj_user',
            JSON.stringify({
              uid: firebaseUser.uid,
              email,
              name: firebaseUser.displayName || email.split('@')[0] || 'Pengguna',
              loginType,
            }),
          );
        } else {
          localStorage.removeItem('emakhraj_user');
        }
      },
      (error) => {
        console.error('Firebase session listener failed:', error);
        setAuthError('Sesi Firebase tidak dapat disahkan. Sila muat semula.');
        setAuthReady(true);
      },
    );
  }, []);

  const handleLoginSuccess = () => {
    setAuthError('');
    setCurrentPath('/');
  };

  const handleLogout = async () => {
    setAuthError('');
    const usedGoogleProvider = auth.currentUser?.providerData.some(
      (provider) => provider.providerId === 'google.com',
    ) ?? false;

    try {
      await signOut(auth);
    } catch (error) {
      console.error('Firebase sign-out failed:', error);
      setAuthError('Log keluar gagal. Sila cuba lagi.');
      return;
    }

    let nativeGoogleSignOutFailed = false;
    if (usedGoogleProvider && isAndroidNativeApp()) {
      try {
        await signOutNativeGoogle();
      } catch (error) {
        console.error('Native Google sign-out failed:', error);
        nativeGoogleSignOutFailed = true;
      }
    }

    localStorage.removeItem('emakhraj_user');
    localStorage.removeItem('emakhraj_session');
    localStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('emakhraj_session');
    setPreviousPath('/');
    setCurrentPath('/');

    if (nativeGoogleSignOutFailed) {
      setAuthError('Sesi Google pada peranti tidak dapat dibersihkan sepenuhnya.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#0d1b2a] flex items-center justify-center text-white">
        Memuatkan sesi...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthRoute onLoginSuccess={handleLoginSuccess} />
        {authError && (
          <div
            role="alert"
            className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-rose-100 px-4 py-3 text-sm text-rose-800 shadow-lg"
          >
            {authError}
          </div>
        )}
      </>
    );
  }

  const handleNavigate = (path: string) => {
    setPreviousPath(currentPath);
    setCurrentPath(path);
  };

  return (
    <div className="min-h-screen w-full bg-[#0d1b2a] flex justify-center items-center py-3">
      {/* Bingkai Skrin Telefon Bersaiz Standard Android */}
      <div className="flex flex-col h-[760px] w-full max-w-[390px] bg-[#edf4f9] relative overflow-hidden shadow-2xl rounded-[32px] border border-slate-700/40">
        {authError && (
          <div role="alert" className="absolute top-2 left-2 right-2 z-50 rounded-lg bg-rose-100 px-3 py-2 text-xs text-rose-800">
            {authError}
          </div>
        )}
        
        {/* Bahagian Kandungan */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {currentPath === '/' && (
            <IndexRoute
              onNavigate={handleNavigate}
              onLogout={handleLogout}
            />
          )}
          
          {currentPath === '/makhraj' && (
            <MakhrajRoute 
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
            />
          )}

          {currentPath === '/semak' && (
            <SemakRoute 
              userId={user.uid}
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
            />
          )}

          {currentPath === '/rekod' && (
            <RekodRoute 
              userId={user.uid}
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
              onNavigate={handleNavigate}
            />
          )}

          {currentPath === '/keliru' && (
            <KeliruRoute 
              userId={user.uid}
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
            />
          )}

          {currentPath === '/fatihah' && (
            <FatihahRoute 
              userId={user.uid}
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
            />
          )}

          {currentPath === '/tetapan' && (
            <TetapanRoute 
              onBack={() => handleNavigate(previousPath || '/')} 
            />
          )}
        </main>

        {/* Bar Navigasi Bawah */}
        <div className="flex-shrink-0 z-20">
          <BottomNav currentPath={currentPath} onNavigate={handleNavigate} />
        </div>
      </div>
    </div>
  );
}