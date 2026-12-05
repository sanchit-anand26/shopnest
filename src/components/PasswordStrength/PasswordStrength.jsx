import { STRENGTH_LABELS, passwordScore } from "../../utils/password.js";

const colors = ["bg-rose-500", "bg-rose-500", "bg-amber-500", "bg-lime-500", "bg-emerald-500"];

export default function PasswordStrength({ password }) {
  if (!password) return null;
  const score = passwordScore(password);

  return (
    <div aria-live="polite">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= score ? colors[score] : "bg-slate-200"}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">Strength: {STRENGTH_LABELS[score]}</p>
    </div>
  );
}
