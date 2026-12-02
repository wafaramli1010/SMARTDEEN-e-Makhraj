import { useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";

interface AuthProps {
  onLoginSuccess: () => void;
}

export default function AuthRoute({ onLoginSuccess }: AuthProps) {
  const [email, setEmail] = useState("penguji@emakhraj.com");
  const [password, setPassword] = useState("12345678");
  const [showPassword, setShowPassword] = useState(false);

  const completeLogin = (userData: { email: string; name: string; loginType: "Email" | "Google" }) => {
    localStorage.setItem("emakhraj_user", JSON.stringify(userData));
    onLoginSuccess();
  };

  // Fungsi apabila pengguna tekan butang Log Masuk
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanEmail = email.trim() || "pengguna@emakhraj.com";
    const derivedName = cleanEmail.includes("@") ? cleanEmail.split("@")[0] : cleanEmail;

    completeLogin({
      email: cleanEmail,
      name: derivedName || "Pengguna",
      loginType: "Email",
    });
  };

  // Fungsi apabila pengguna tekan butang Google Sign-In
  const handleGoogleLogin = () => {
    completeLogin({
      email: "pengguna.google@gmail.com",
      name: "Akaun Google",
      loginType: "Google",
    });
  };

  return (
    <div className="min-h-screen w-full bg-[#0d1b2a] flex items-center justify-center p-4 font-sans select-none">
      <div className="w-full max-w-[390px] bg-[#0d1b2a]/90 border border-emerald-500/30 rounded-[32px] p-6 shadow-2xl space-y-6 backdrop-blur-md">
        {/* Logo & Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-emerald-950/80 border border-emerald-500/40 rounded-2xl mx-auto flex items-center justify-center shadow-inner">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-6 bg-emerald-400 rounded-full animate-pulse"></span>
              <span className="w-1.5 h-8 bg-emerald-500 rounded-full"></span>
              <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
            </div>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white">e-Makhraj</h1>
            <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-widest pt-0.5">
              Sistem Kendiri
            </p>
          </div>
        </div>

        {/* Borang Input */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-300 block">Emel</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cth. ahmad@gmail.com"
                className="w-full bg-[#071318] border border-slate-700 rounded-xl px-4 py-3 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-300 block">Kata Laluan</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#071318] border border-slate-700 rounded-xl px-4 py-3 pl-10 pr-10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Butang Log Masuk */}
          <button
            type="submit"
            className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-950/50 transition active:scale-95 cursor-pointer"
          >
            Masuk ke Sistem
          </button>
        </form>

        {/* Pemisah */}
        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-700"></div>
          <span className="flex-shrink mx-3 text-[10px] text-slate-400 uppercase font-semibold">Atau</span>
          <div className="flex-grow border-t border-slate-700"></div>
        </div>

        {/* Butang Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full py-3 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2.5 active:scale-95 border border-slate-300 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Log Masuk dengan Google</span>
        </button>

        {/* Nota kaki */}
        <div className="text-center">
          <span className="text-[10px] text-slate-500 font-medium block">
            Aplikasi Latihan & Penilaian Sebutan Makhraj Huruf
          </span>
        </div>
      </div>
    </div>
  );
}