/** Iniciais (1a letra do primeiro + do último nome) para avatares sem foto — usado no rodapé do sidenav e em `Profile`. */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}
