import { useState } from 'react';
import { getCurrentUser } from './lib/auth';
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
  const [user, setUser] = useState<any>(() => getCurrentUser());
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [previousPath, setPreviousPath] = useState<string>('/');

  const handleLoginSuccess = () => {
    const saved = localStorage.getItem('emakhraj_user');
    const parsed = saved ? JSON.parse(saved) : null;
    setUser(getCurrentUser() || parsed || { name: 'Pengguna', email: 'penguji@emakhraj.com' });
    setCurrentPath('/');
  };

  const handleLogout = () => {
    localStorage.removeItem('emakhraj_user');
    localStorage.removeItem('emakhraj_session');
    localStorage.removeItem('isLoggedIn');
    sessionStorage.clear();
    setUser(null);
    setPreviousPath('/');
    setCurrentPath('/');
  };

  if (!user) {
    return <AuthRoute onLoginSuccess={handleLoginSuccess} />;
  }

  const handleNavigate = (path: string) => {
    setPreviousPath(currentPath);
    setCurrentPath(path);
  };

  return (
    <div className="min-h-screen w-full bg-[#0d1b2a] flex justify-center items-center py-3">
      {/* Bingkai Skrin Telefon Bersaiz Standard Android */}
      <div className="flex flex-col h-[760px] w-full max-w-[390px] bg-[#edf4f9] relative overflow-hidden shadow-2xl rounded-[32px] border border-slate-700/40">
        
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
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
            />
          )}

          {currentPath === '/rekod' && (
            <RekodRoute 
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
              onNavigate={handleNavigate}
            />
          )}

          {currentPath === '/keliru' && (
            <KeliruRoute 
              onBack={() => handleNavigate('/')} 
              onNavigateToSettings={() => handleNavigate('/tetapan')}
            />
          )}

          {currentPath === '/fatihah' && (
            <FatihahRoute 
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