import * as crypto from 'crypto';
import * as QRCode from 'qrcode';

/**
 * Payload opaco codificado en el QR de un boleto: solo ids técnicos + una
 * firma HMAC-SHA256 truncada. Nunca se codifica nombre, correo, DNI ni
 * ningún otro dato personal del cliente.
 */
export interface QrPayload {
  c: string; // codigoBoleto
  f: string; // funcionId
  a: string; // asientoId
  s: string; // firma
}

export function firmarBoleto(
  secret: string,
  codigoBoleto: string,
  funcionId: string,
  asientoId: string,
): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${codigoBoleto}|${funcionId}|${asientoId}`)
    .digest('hex')
    .slice(0, 12);
}

export async function generarQrDataUri(
  secret: string,
  codigoBoleto: string,
  funcionId: string,
  asientoId: string,
): Promise<string> {
  const firma = firmarBoleto(secret, codigoBoleto, funcionId, asientoId);
  const payload: QrPayload = { c: codigoBoleto, f: funcionId, a: asientoId, s: firma };
  return QRCode.toDataURL(JSON.stringify(payload));
}

export function verificarFirmaBoleto(secret: string, payload: QrPayload): boolean {
  const esperada = firmarBoleto(secret, payload.c, payload.f, payload.a);
  return esperada === payload.s;
}
