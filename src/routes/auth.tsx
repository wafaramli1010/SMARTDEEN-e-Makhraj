import { useState } from "react";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { AlertCircle, Mail, Lock, Eye, EyeOff, LoaderCircle, UserRound } from "lucide-react";
import { auth } from "../firebase";

interface AuthProps {
  onLoginSuccess: () => void;
}

type AuthMode = "login" | "register";
type LoginType = "Email" | "Google";

const firebaseErrorMessages: Record<string, string> = {
  "auth/email-already-in-use": "Emel ini sudah berdaftar. Sila log masuk.",
  "auth/invalid-credential": "Emel atau kata laluan tidak sah.",
  "auth/invalid-email": "Sila masukkan alamat emel yang sah.",
  "auth/operation-not-allowed": "Kaedah log masuk ini belum diaktifkan dalam Firebase.",
  "auth/weak-password": "Kata laluan mesti sekurang-kurangnya 6 aksara.",
  "auth/popup-blocked": "Pop timbul disekat oleh pelayar. Benarkan pop timbul dan cuba lagi.",
  "auth/popup-closed-by-user": "Log masuk Google dibatalkan.",
  "auth/unauthorized-domain": "Domain ini belum dibenarkan dalam tetapan Firebase Authentication.",
  "auth/network-request-failed": "Sambungan rangkaian gagal. Sila cuba lagi.",
  "auth/invalid-api-key": "Konfigurasi Firebase tiada atau tidak sah.",
  "auth/api-key-not-valid": "Konfigurasi Firebase tiada atau tidak sah.",
  "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
    "Konfigurasi API key Firebase tidak diterima. Semak Web app dan sekatan API yang digunakan.",
  "auth/api-key-not-valid-please-pass-a-valid-api-key":
    "Kunci API Firebase tidak sah. Semak konfigurasi Web app dalam Firebase Console.",
};

function getAuthErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    return firebaseErrorMessages[error.code] ?? `Pengesahan gagal (${error.code}). Sila cuba lagi.`;
  }
  return "Pengesahan gagal. Sila cuba lagi.";
}

export default function AuthRoute({ onLoginSuccess }: AuthProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const completeLogin = (user: { uid: string; email: string | null; displayName: string | null }, loginType: LoginType) => {
    const userEmail = user.email ?? email.trim();
    localStorage.setItem(
      "emakhraj_user",
      JSON.stringify({
        uid: user.uid,
        email: userEmail,
        name: user.displayName || name.trim() || userEmail.split("@")[0] || "Pengguna",
        loginType,
      }),
    );
    onLoginSuccess();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setIsLoading(true);

    try {
      const cleanEmail = email.trim();
      const credential = mode === "register"
        ? await createUserWithEmailAndPassword(auth, cleanEmail, password)
        : await signInWithEmailAndPassword(auth, cleanEmail, password);

      if (mode === "register" && name.trim()) {
        await updateProfile(credential.user, { displayName: name.trim() });
      }

      completeLogin(credential.user, "Email");
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage("");
    setStatusMessage("");
    setIsLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(auth, provider);
      completeLogin(credential.user, "Google");
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMessage("");
    setStatusMessage("");
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setErrorMessage("Masukkan alamat emel untuk menerima pautan tetapan semula.");
      return;
    }

    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setStatusMessage("Jika alamat emel itu berdaftar, pautan tetapan semula akan dihantar.");
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage("");
    setStatusMessage("");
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
          {mode === "register" && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 block" htmlFor="register-name">
                Nama
              </label>
              <div className="relative">
                <UserRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nama anda"
                  autoComplete="name"
                  required
                  className="w-full bg-[#071318] border border-slate-700 rounded-xl px-4 py-3 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-300 block" htmlFor="auth-email">
              Emel
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="cth. ahmad@gmail.com"
                autoComplete="email"
                required
                className="w-full bg-[#071318] border border-slate-700 rounded-xl px-4 py-3 pl-10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-300 block" htmlFor="auth-password">
              Kata Laluan
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Sekurang-kurangnya 6 aksara"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                minLength={6}
                required
                className="w-full bg-[#071318] border border-slate-700 rounded-xl px-4 py-3 pl-10 pr-10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === "login" && (
            <div className="-mt-2 text-right">
              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={isLoading}
                className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 disabled:opacity-60"
              >
                Lupa kata laluan?
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-2.5 text-[11px] text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-2.5 text-[11px] text-emerald-200">
              {statusMessage}
            </p>
          )}

          {/* Butang Log Masuk */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-950/50 transition active:scale-95 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Sila tunggu...
              </span>
            ) : mode === "register" ? (
              "Daftar Akaun"
            ) : (
              "Masuk ke Sistem"
            )}
          </button>
        </form>

        <p className="text-center text-[11px] text-slate-400">
          {mode === "login" ? "Belum mempunyai akaun?" : "Sudah mempunyai akaun?"}{" "}
          <button
            type="button"
            disabled={isLoading}
            onClick={() => switchMode(mode === "login" ? "register" : "login")}
            className="font-bold text-emerald-400 hover:text-emerald-300 disabled:opacity-60"
          >
            {mode === "login" ? "Daftar" : "Log masuk"}
          </button>
        </p>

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
          disabled={isLoading}
          className="w-full py-3 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2.5 active:scale-95 border border-slate-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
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
          <span>{isLoading ? "Mengesahkan..." : "Log Masuk dengan Google"}</span>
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