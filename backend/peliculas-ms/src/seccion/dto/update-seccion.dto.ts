import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateSeccionDto } from './create-seccion.dto';

// Tras la creación, únicamente `nombre` y `descripcion` son mutables.
// `salaId`, `tipo`, `filas` y `asientosPorFila` se omiten por completo para
// que nunca puedan cambiarse (y por lo tanto `precio`, derivado de `tipo`,
// tampoco puede cambiar) vía PATCH.
export class UpdateSeccionDto extends PartialType(
  OmitType(CreateSeccionDto, ['salaId', 'tipo', 'filas', 'asientosPorFila'] as const),
) {}
