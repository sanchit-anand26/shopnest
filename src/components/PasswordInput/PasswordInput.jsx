import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

// A password field with a show/hide button. Accepts normal input props.
export default function PasswordInput({ className = "", ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
      >
        {visible ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  );
}
