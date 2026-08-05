import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Guard de propósito interno (machine-to-machine), NO usa JWT.
 *
 * Protege endpoints que solo deben ser invocados por otros microservicios de
 * confianza (en particular reservas-ms al bloquear/liberar/vender asientos),
 * nunca directamente por un usuario final. Se valida comparando el header
 * `X-Internal-Key` contra la variable de entorno INTERNAL_API_KEY, que debe
 * coincidir exactamente con la configurada en reservas-ms.
 */
@Injectable()
export class InternalKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const headerKey: string | undefined = request.headers['x-internal-key'];
    const expectedKey = this.configService.get<string>('INTERNAL_API_KEY');

    if (!expectedKey) {
      throw new UnauthorizedException('INTERNAL_API_KEY no configurado en peliculas-ms');
    }
    if (!headerKey || headerKey !== expectedKey) {
      throw new UnauthorizedException('Clave interna inválida o no proporcionada');
    }
    return true;
  }
}
