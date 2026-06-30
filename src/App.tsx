import { FormEvent, useEffect, useState } from 'react';
import { loginUser } from './lib/auth';

type FieldErrors = Partial<Record<'email' | 'password', string>>;

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 11V8a5 5 0 0 1 10 0v3" />
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
    </svg>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="3" />
      {hidden ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}

function IdCardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M8 11h5" />
      <path d="M8 15h8" />
      <circle cx="8" cy="9" r="1.5" />
    </svg>
  );
}

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    document.title = 'User Login';
  }, []);

  const validate = () => {
    const nextErrors: FieldErrors = {};

    if (!email.trim()) {
      nextErrors.email = 'Email is required.';
    }
    if (!password.trim()) {
      nextErrors.password = 'Password is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');

    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
 console.log("Login clicked");

const response = await loginUser({
  email: email.trim(),
  password,
});

localStorage.setItem("userEmail", response.email ?? "");
localStorage.setItem("role", response.role ?? "");
localStorage.setItem("userId", response.id?.toString() ?? "");
localStorage.setItem("userName", response.name ?? "");
localStorage.setItem("department", response.department ?? "");

      const authToken = response.token ?? response.Token ?? (response.id ? String(response.id) : undefined);

      if (authToken) {
        localStorage.setItem('authToken', authToken);
      } else if (response.message?.toLowerCase().includes('success')) {
        localStorage.setItem('authToken', 'login-success');
      }

      if (response.redirectUrl) {
        window.location.href = response.redirectUrl;
        return;
      }

      if (response.role === "Admin") {
  window.location.href = "/admin";
}
else if (response.role === "Student") {
  window.location.href = "/student";
}
else if (response.role === "Teacher") {
  window.location.href = "/teacher";
}
else if (response.role === "DepartmentUser") {
  window.location.href = "/department";
}
else {
  setMessage("Role not assigned.");
}
return;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed. Please try again.';
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const focusRing = 'outline-none ring-0 transition duration-300 focus:border-sky-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(56,189,248,0.18)]';

  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.22),_transparent_30%),linear-gradient(180deg,#eff6ff_0%,#f8fbff_38%,#eef4ff_100%)] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
        <section className="relative w-full overflow-hidden rounded-[2rem] border border-white/70 bg-white/65 p-6 shadow-[0_30px_100px_-40px_rgba(15,23,42,0.4)] backdrop-blur-xl sm:p-8 lg:p-10">
          <div className="absolute left-0 top-0 h-1.5 w-full bg-gradient-to-r from-sky-400 via-blue-500 to-cyan-400" />
          <div className="absolute -right-16 top-16 h-44 w-44 rounded-full bg-sky-300/20 blur-3xl" />
          <div className="absolute -left-12 bottom-0 h-44 w-44 rounded-full bg-blue-300/20 blur-3xl" />

          <div className="relative mx-auto flex max-w-xl animate-fadeUp flex-col items-center text-center">
            <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">User Login</h1>

            <p className="mt-4 max-w-lg text-sm leading-6 text-slate-600 sm:text-base">
              Sign in securely to access your workspace dashboard.
            </p>

            <div className="mt-8 w-full rounded-[1.75rem] border border-white/70 bg-white/75 p-5 text-left shadow-sm sm:p-6">
              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                  <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                      Email
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center text-slate-400">
                        <IdCardIcon />
                      </span>
                      <input
                        id="email"
                        name="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`h-14 w-full rounded-2xl border border-slate-200/80 bg-slate-50/80 pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-400 ${focusRing}`}
                        placeholder="Enter your email"
                        autoComplete="email"
                      />
                    </div>
                    {errors.email ? <p className="mt-2 text-sm font-medium text-rose-600">{errors.email}</p> : null}
                  </div>

                  <div>
                    <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                      Password
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center text-slate-400">
                        <LockIcon />
                      </span>
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
        onChange={(e) => setPassword(e.target.value)}
                        className={`h-14 w-full rounded-2xl border border-slate-200/80 bg-slate-50/80 pl-12 pr-12 text-base text-slate-900 placeholder:text-slate-400 ${focusRing}`}
                        placeholder="Enter password"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
onClick={() => setShowPassword(!showPassword)}        
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 transition hover:text-sky-700"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <EyeIcon hidden={showPassword} />
                      </button>
                    </div>
                    <p className="mt-2 text-xs font-medium text-slate-500">Enter the password for your account.</p>
                    {errors.password ? <p className="mt-2 text-sm font-medium text-rose-600">{errors.password}</p> : null}
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2">
                    <label htmlFor="rememberMe" className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
                      <input
                        id="rememberMe"
                        name="rememberMe"
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(event) => setRememberMe(event.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                      />
                      Remember me
                    </label>

                    <button
                      type="button"
                      className="text-sm font-semibold text-sky-700 transition hover:text-sky-800"
                      onClick={() => setMessage('Redirect to the existing forgot-password flow.')}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-lg bg-sky-600 px-6 text-base font-semibold text-white shadow-lg shadow-sky-500/25 transition duration-300 hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? 'Signing In...' : 'Sign In to Dashboard'}
                    {!loading ? <span aria-hidden="true" className="text-2xl leading-none">{'->'}</span> : null}
                  </button>

                  {message ? (
                    <div className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-800">
                      {message}
                    </div>
                  ) : null}

                  <div className="pt-2 text-center text-sm text-slate-500">
                    Don&apos;t have an account?{' '}
                    <a
                      href="/signup"
                      className="font-semibold text-sky-700 transition hover:text-sky-800"
                    >
                      Sign Up
                    </a>
                  </div>
                </form>
              </div>
            </div>
        </section>
      </div>
    </main>
  );
}
