// Read-only stars when `onChange` is omitted, a clickable picker otherwise.
export default function StarRating({ value, onChange, size = "text-lg" }) {
  return (
    <span className={`inline-flex ${size}`} role={onChange ? "radiogroup" : "img"} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <span className={n <= value ? "text-amber-500" : "text-slate-300"}>★</span>
        );
        return onChange ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            role="radio"
            aria-checked={n === value}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className="px-0.5 transition hover:scale-110"
          >
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </span>
  );
}
