import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { AsientoService } from './asiento.service';
import { UpdateAsientoEstadoDto } from './dto/update-asiento-estado.dto';
import { InternalKeyGuard } from '../auth/internal-key.guard';

@Controller('asientos')
export class AsientoController {
  constructor(private readonly asientoService: AsientoService) {}

  @Get()
  findAll(@Query('filaId') filaId?: string) {
    return this.asientoService.findAll({ filaId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.asientoService.findOne(id);
  }

  // Únicamente reservas-ms puede llamar este endpoint (no un usuario final),
  // por eso usa InternalKeyGuard (clave compartida) en lugar de JwtAuthGuard.
  @Patch(':id/estado')
  @UseGuards(InternalKeyGuard)
  updateEstado(@Param('id') id: string, @Body() dto: UpdateAsientoEstadoDto) {
    return this.asientoService.updateEstado(id, dto);
  }
}
