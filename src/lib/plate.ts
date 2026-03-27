/** Placa como ID operativo: sin espacios, mayúsculas, sin guiones. */
export function normalizePlate(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}
