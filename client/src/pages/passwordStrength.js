// Rates a password as "strong" or "weak" for the hint under the field.
// Strong = at least 8 characters with 3 of: lowercase, uppercase, number, symbol,
// or at least 14 characters (a long passphrase). Anything else is weak.
// This is only advice: the server still accepts any password of 8+ characters.
const COMMON = new Set([
  "password", "password1", "password123", "12345678", "123456789", "1234567890",
  "qwerty123", "qwertyuiop", "11111111", "iloveyou", "abc12345", "letmein1",
]);

export function passwordStrength(password) {
  if (!password) return null;
  if (COMMON.has(password.toLowerCase())) return "weak";

  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (password.length >= 14 || (password.length >= 8 && kinds >= 3)) return "strong";
  return "weak";
}

export const STRENGTH_TEXT = {
  strong: "Strong password",
  weak: "Weak password: add capitals, numbers or symbols",
};
