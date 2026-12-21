export function passwordHints(password: string): string[] {
  const hints: string[] = [];
  if (password.length > 0 && password.length < 12)
    hints.push("Mindestens zwölf Zeichen verwenden");
  if (
    password &&
    (password === password.toLowerCase() || password === password.toUpperCase())
  ) {
    hints.push("Groß- und Kleinbuchstaben kombinieren");
  }
  if (password && !/\d/.test(password)) hints.push("Eine Ziffer ergänzen");
  return hints;
}
