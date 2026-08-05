import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { LoginUsuarioResponse } from './usuarios-client.interfaces';

/**
 * Cliente HTTP hacia usuarios-ms. Usado ÚNICAMENTE por SeedService para
 * autenticarse como usuarios demo ya sembrados en usuarios-ms y así obtener
 * un usuarioId real para usar como clienteId de las reservas demo. reservas-ms
 * en producción normal nunca llama a usuarios-ms: el JWT ya trae todo lo
 * necesario (sub/username/roles) y lo valida localmente con JwtAuthGuard.
 */
@Injectable()
export class UsuariosClientService {
  private readonly logger = new Logger(UsuariosClientService.name);
  private readonly baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('USUARIOS_MS_URL') ?? 'http://localhost:8080';
  }

  async login(username: string, password: string): Promise<LoginUsuarioResponse> {
    const { data } = await firstValueFrom(
      this.httpService.post<LoginUsuarioResponse>(`${this.baseUrl}/api/auth/login`, {
        username,
        password,
      }),
    );
    return data;
  }
}
