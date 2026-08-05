import { BadGatewayException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { AxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import {
  EstadoAsientoRemoto,
  FuncionRemota,
  MapaAsientosResponse,
} from './peliculas-client.interfaces';

/**
 * Cliente HTTP hacia peliculas-ms. reservas-ms nunca accede a la base de
 * datos de peliculas-ms directamente: todo pasa por estos endpoints REST,
 * incluida la mutación de estado de asientos (protegida en el otro lado por
 * InternalKeyGuard, no por JWT).
 */
@Injectable()
export class PeliculasClientService {
  private readonly logger = new Logger(PeliculasClientService.name);
  private readonly baseUrl: string;
  private readonly internalApiKey: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('PELICULAS_MS_URL') ?? 'http://localhost:3000';
    this.internalApiKey = this.configService.get<string>('INTERNAL_API_KEY') ?? '';
  }

  async getMapaAsientos(funcionId: string): Promise<MapaAsientosResponse> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<MapaAsientosResponse>(
          `${this.baseUrl}/funciones/${funcionId}/mapa-asientos`,
        ),
      );
      return data;
    } catch (error) {
      throw this.mapError(error, `mapa de asientos de la función ${funcionId}`);
    }
  }

  async getFuncion(funcionId: string): Promise<FuncionRemota> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<FuncionRemota>(`${this.baseUrl}/funciones/${funcionId}`),
      );
      return data;
    } catch (error) {
      throw this.mapError(error, `función ${funcionId}`);
    }
  }

  async listFunciones(): Promise<FuncionRemota[]> {
    try {
      const { data } = await firstValueFrom(
        this.httpService.get<FuncionRemota[]>(`${this.baseUrl}/funciones`),
      );
      return data;
    } catch (error) {
      throw this.mapError(error, 'listado de funciones');
    }
  }

  /**
   * PATCH /asientos/:id/estado. No tiene rollback interno: quien la invoque
   * en un loop (crear/confirmar/cancelar reserva) es responsable de la
   * compensación best-effort si una llamada intermedia falla.
   */
  async patchAsientoEstado(asientoId: string, estado: EstadoAsientoRemoto): Promise<void> {
    try {
      await firstValueFrom(
        this.httpService.patch(
          `${this.baseUrl}/asientos/${asientoId}/estado`,
          { estado },
          { headers: { 'X-Internal-Key': this.internalApiKey } },
        ),
      );
    } catch (error) {
      this.logger.error(
        `Falló PATCH /asientos/${asientoId}/estado -> ${estado}: ${this.describeError(error)}`,
      );
      throw this.mapError(error, `actualización de estado del asiento ${asientoId}`);
    }
  }

  private mapError(error: unknown, contexto: string): Error {
    const axiosError = error as AxiosError;
    if (axiosError?.response?.status === 404) {
      return new NotFoundException(`No se encontró: ${contexto}`);
    }
    return new BadGatewayException(
      `No se pudo comunicar con peliculas-ms (${contexto}): ${this.describeError(error)}`,
    );
  }

  private describeError(error: unknown): string {
    const axiosError = error as AxiosError;
    if (axiosError?.response) {
      return `HTTP ${axiosError.response.status} - ${JSON.stringify(axiosError.response.data)}`;
    }
    if (axiosError?.message) {
      return axiosError.message;
    }
    return String(error);
  }
}
