/** Genera un código legible del tipo `PREFIJO-######` (6 dígitos aleatorios). */
export function generarCodigo(prefijo: string): string {
  const digitos = Math.floor(100000 + Math.random() * 900000);
  return `${prefijo}-${digitos}`;
}
