import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { apiEnabled } from "../../api/client.js";
import PasswordInput from "../../components/PasswordInput/PasswordInput.jsx";
import PasswordStrength from "../../components/PasswordStrength/PasswordStrength.jsx";

const newCode = () => String(Math.floor(100000 + Math.random() * 900000));
const input = "w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500";

// Two steps: confirm the email (a code is "sent"), then choose a new password.
export default function ForgotPassword() {
  const { accountExists, resetPassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const sendCode = (e) => {
    e.preventDefault();
    if (!accountExists(email)) return setError("No account found with that email.");
    setSent(newCode());
    setError("");
    setStep(2);
  };

  const reset = (e) => {
    e.preventDefault();
    if (code.trim() !== sent) return setError("That code is not correct.");
    if (password.length < 6) return setError("Use at least 6 characters.");
    const res = resetPassword(email, password);
    if (!res.ok) return setError(res.error);
    showToast("Password updated. Please log in.", "success");
    navigate("/login", { replace: true });
  };

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8">
      <h1 className="text-2xl font-bold">Reset your password</h1>
      {apiEnabled ? (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
          Password reset by email is not available yet. Please contact support to reset your password.
        </p>
      ) : step === 1 ? (
        <form onSubmit={sendCode} className="mt-6 space-y-4">
          <p className="text-sm text-slate-500">Enter your account email and we will send a reset code.</p>
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <button className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700">Send reset code</button>
        </form>
      ) : (
        <form onSubmit={reset} className="mt-6 space-y-4">
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
            Demo store: no email is sent. Your code is <b>{sent}</b>.
          </p>
          <input inputMode="numeric" required placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} className={input} />
          <PasswordInput required placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          <PasswordStrength password={password} />
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <button className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700">Update password</button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-slate-500">
        <Link to="/login" className="font-medium text-indigo-600">Back to log in</Link>
      </p>
    </div>
  );
}
