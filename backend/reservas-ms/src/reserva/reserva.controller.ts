import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReservaService } from './reserva.service';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { FiltrosReservaDto } from './dto/filtros-reserva.dto';
import { JwtAuthGuard, AuthUser } from '../auth/jwt.guard';

function esAdmin(user: AuthUser): boolean {
  return (user.roles ?? []).map((r) => r.toLowerCase()).includes('admin');
}

@ApiTags('reservas')
@ApiBearerAuth()
@Controller('reservas')
@UseGuards(JwtAuthGuard)
export class ReservaController {
  constructor(private readonly reservaService: ReservaService) {}

  @Post()
  crear(@Req() req: { user: AuthUser }, @Body() dto: CreateReservaDto) {
    return this.reservaService.crear(req.user.id, dto);
  }

  @Get()
  findAll(@Req() req: { user: AuthUser }, @Query() filtros: FiltrosReservaDto) {
    return this.reservaService.findAll(filtros, req.user.id, esAdmin(req.user));
  }

  @Get(':id')
  findOne(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.reservaService.findOne(id, req.user.id, esAdmin(req.user));
  }

  @Get(':id/boletos')
  findBoletos(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.reservaService.findBoletos(id, req.user.id, esAdmin(req.user));
  }

  // Solo el titular puede confirmar su propia reserva (los admins no
  // confirman en nombre de un cliente, por especificación del examen).
  @Patch(':id/confirmar')
  confirmar(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.reservaService.confirmar(id, req.user.id);
  }

  @Patch(':id/cancelar')
  cancelar(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.reservaService.cancelar(id, req.user.id, esAdmin(req.user));
  }
}
