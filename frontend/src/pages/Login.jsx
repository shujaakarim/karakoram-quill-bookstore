import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { User, ShieldCheck, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode = searchParams.get("role") === "admin" ? "admin" : "customer";
  const [loginMode, setLoginMode] = useState(initialMode);
  const redirectTo = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (mode) => {
    setLoginMode(mode);
    setSearchParams({ role: mode });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.full_name}!`, "success");
      navigate(user.role === "admin" && redirectTo === "/" ? "/admin" : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-[#C8821E]">
            {loginMode === "admin" ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <User className="h-5 w-5" />
            )}
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1E293B]">
            {loginMode === "admin" ? "Administrator Sign In" : "Reader Sign In"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your Karakoram &amp; Quill account
          </p>
        </div>

        {/* User / Admin Mode Switcher */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[#FAF8F5] p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => switchMode("customer")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              loginMode === "customer"
                ? "bg-[#1E293B] text-white shadow-xs"
                : "text-slate-600 hover:text-[#1E293B]"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            Login as User
          </button>
          <button
            type="button"
            onClick={() => switchMode("admin")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
              loginMode === "admin"
                ? "bg-[#C8821E] text-white shadow-xs"
                : "text-slate-600 hover:text-[#1E293B]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Login as Admin
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C8821E] focus:outline-none"
              placeholder={loginMode === "admin" ? "admin@shujabooks.com" : "you@example.com"}
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#C8821E] focus:outline-none"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full rounded-full py-2.5 text-sm font-semibold text-white disabled:opacity-60 transition-colors ${
              loginMode === "admin"
                ? "bg-[#C8821E] hover:bg-[#B47318]"
                : "bg-[#1E293B] hover:bg-slate-800"
            }`}
          >
            {submitting
              ? "Signing in..."
              : loginMode === "admin"
              ? "Sign In as Admin"
              : "Sign In as User"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to Karakoram &amp; Quill?{" "}
          <Link to="/signup" className="font-semibold text-[#C8821E] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
