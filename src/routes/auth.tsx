import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  type UserCredential,
} from "firebase/auth";
import { AlertCircle, Mail, Lock, Eye, EyeOff, LoaderCircle, UserRound } from "lucide-react";
import { auth } from "../firebase";
import {
  MissingGoogleWebClientIdError,
  signInWithNativeGoogle,
} from "../lib/nativeGoogleAuth";
import emakrajCalligraphy from "../assets/emakhraj-calligraphy.png";
import bgImage from "../assets/background.jpeg";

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
      let credential: UserCredential;
      if (Capacitor.getPlatform() === "android") {
        credential = await signInWithNativeGoogle();
      } else {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        credential = await signInWithPopup(auth, provider);
      }
      completeLogin(credential.user, "Google");
    } catch (error) {
      setErrorMessage(
        error instanceof MissingGoogleWebClientIdError
          ? error.message
          : getAuthErrorMessage(error),
      );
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
    <main className="relative isolate flex min-h-screen w-full items-center justify-center overflow-x-hidden overflow-y-auto bg-[#E9DEFA] px-4 py-8 font-nunito text-slate-800 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]">
          <img
            src={bgImage}
            alt=""
            className="h-full w-full object-cover object-top opacity-60 mix-blend-multiply"
          />
        </div>
        <div className="absolute inset-0 bg-purple-950/5" />
      </div>

      <section className="relative z-10 w-full max-w-md rounded-[32px] border border-white/80 bg-white/95 p-5 shadow-[0_24px_60px_-15px_rgba(88,28,135,0.28),0_8px_20px_-6px_rgba(124,58,237,0.14)] ring-1 ring-purple-900/5 backdrop-blur-md sm:p-6">
        <header className="mb-3 text-center sm:mb-4">
          <h1 lang="ar" dir="rtl" className="mx-auto w-fit">
            <img
              src={emakrajCalligraphy}
              alt="أَهْلاً وَسَهْلاً"
              className="mx-auto h-16 w-auto max-w-full object-contain sm:h-20"
            />
          </h1>
          <p className="mt-1 text-lg font-extrabold tracking-tight text-slate-800">e-Makhraj</p>
        </header>

        <div
          role="tablist"
          aria-label="Pilih tindakan akaun"
          className="mb-3 grid grid-cols-2 rounded-2xl border border-[#E5D8F7] bg-purple-50 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            disabled={isLoading}
            onClick={() => switchMode("login")}
            className={`rounded-xl border-0 px-3 py-2.5 text-sm font-bold outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-purple-400 disabled:cursor-not-allowed disabled:opacity-60 ${
              mode === "login"
                ? "bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-200"
                : "text-slate-500 hover:text-purple-700"
            }`}
          >
            Log Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            disabled={isLoading}
            onClick={() => switchMode("register")}
            className={`rounded-xl border-0 px-3 py-2.5 text-sm font-bold outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-purple-400 disabled:cursor-not-allowed disabled:opacity-60 ${
              mode === "register"
                ? "bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 text-white shadow-md shadow-purple-200"
                : "text-slate-500 hover:text-purple-700"
            }`}
          >
            Daftar Akaun
          </button>
        </div>

        {/* Borang Input */}
        <form id="auth-form" onSubmit={handleSubmit} className="space-y-3">
          {mode === "register" && (
            <div className="space-y-1.5">
              <label htmlFor="register-name" className="block text-xs font-semibold text-slate-600">
                Nama
              </label>
              <div className="relative">
                <UserRound
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-purple-400"
                />
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nama anda"
                  autoComplete="name"
                  required
                  className="w-full rounded-xl border border-[#E5D8F7] bg-[#fdfcff] py-2.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-purple-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-600">
              Emel
            </label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-purple-400"
              />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="cth. ahmad@gmail.com"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-[#E5D8F7] bg-[#fdfcff] py-2.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-purple-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-600">
              Kata Laluan
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-purple-400"
              />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Sekurang-kurangnya 6 aksara"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                minLength={6}
                required
                className="w-full rounded-xl border border-[#E5D8F7] bg-[#fdfcff] py-2.5 pl-11 pr-11 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-purple-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
              </button>
            </div>
          </div>

          {mode === "login" && (
            <div className="-mt-2 flex justify-end">
              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={isLoading}
                className="text-xs font-semibold text-purple-700 transition hover:text-purple-900 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
              >
                Lupa kata laluan?
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700"
            >
              {statusMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-fuchsia-200 transition hover:from-violet-700 hover:via-purple-700 hover:to-fuchsia-600 hover:shadow-fuchsia-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isLoading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {isLoading ? "Sila tunggu..." : mode === "register" ? "Daftar" : "Log Masuk"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-purple-100" />
          <span className="text-[10px] font-bold tracking-[0.16em] text-slate-400">ATAU</span>
          <div className="h-px flex-1 bg-purple-100" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#E5D8F7] bg-white py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-purple-300 hover:bg-purple-50/50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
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
          <span>Teruskan dengan Google</span>
        </button>

        <footer className="mt-4 text-center">
          <span className="block text-[10px] font-medium text-slate-500">
            Aplikasi Latihan & Penilaian Sebutan Makhraj Huruf
          </span>
        </footer>
      </section>
    </main>
  );
}