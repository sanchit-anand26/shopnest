import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiEnabled, attempt } from "../../api/client.js";
import { authApi } from "../../api/services.js";
import { useToast } from "../../context/ToastContext.jsx";
import PasswordInput from "../../components/PasswordInput/PasswordInput.jsx";
import PasswordStrength from "../../components/PasswordStrength/PasswordStrength.jsx";
import useDocumentTitle from "../../hooks/useDocumentTitle.js";

const input = "w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500";

// Landing page for the link in the reset email: /reset-password?token=...&email=...
export default function ResetPassword() {
  useDocumentTitle("Choose a new password");
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const email = params.get("email") || "";
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    setBusy(true);
    const r = await attempt(() => authApi.reset(email, token, password));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    showToast("Password updated. Please log in.", "success");
    navigate("/login", { replace: true });
  };

  const unusable = !apiEnabled || !token || !email;
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      {unusable ? (
        <p className="mt-6 text-sm text-slate-600">
          This page needs the link from your reset email. <Link to="/forgot-password" className="font-medium text-indigo-600">Request a new link</Link>
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <p className="text-sm text-slate-500">Resetting the password for <b>{email}</b>.</p>
          <PasswordInput required placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          <PasswordStrength password={password} />
          <PasswordInput required placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? "Saving..." : "Update password"}</button>
        </form>
      )}
    </div>
  );
}
