import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReportesService } from './reportes.service';
import { FiltrosMisReservasDto } from './dto/filtros-mis-reservas.dto';
import { FiltrosConsolidadoDto } from './dto/filtros-consolidado.dto';
import { JwtAuthGuard, AuthUser } from '../auth/jwt.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('reportes')
@ApiBearerAuth()
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Get('mis-reservas')
  @UseGuards(JwtAuthGuard)
  misReservas(@Req() req: { user: AuthUser }, @Query() filtros: FiltrosMisReservasDto) {
    return this.reportesService.misReservas(req.user.id, filtros);
  }

  @Get('consolidado')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  consolidado(@Query() filtros: FiltrosConsolidadoDto) {
    return this.reportesService.consolidado(filtros);
  }
}
