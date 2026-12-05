export const STRENGTH_LABELS = ["Very weak", "Weak", "Fair", "Good", "Strong"];

// Scores a password from 0 (very weak) to 4 (strong).
export function passwordScore(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  // Very short passwords can never rate above "Weak".
  return pw.length < 6 ? Math.min(score, 1) : score;
}
