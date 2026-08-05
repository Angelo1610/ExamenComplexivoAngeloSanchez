import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { FuncionService } from './funcion.service';
import { CreateFuncionDto } from './dto/create-funcion.dto';
import { UpdateFuncionDto } from './dto/update-funcion.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('funciones')
export class FuncionController {
  constructor(private readonly funcionService: FuncionService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  create(@Body() createFuncionDto: CreateFuncionDto) {
    return this.funcionService.create(createFuncionDto);
  }

  @Get()
  findAll(
    @Query('peliculaId') peliculaId?: string,
    @Query('fecha') fecha?: string,
    @Query('salaId') salaId?: string,
  ) {
    return this.funcionService.findAll({ peliculaId, fecha, salaId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.funcionService.findOne(id);
  }

  @Get(':id/mapa-asientos')
  findMapaAsientos(@Param('id') id: string) {
    return this.funcionService.findMapaAsientos(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  update(@Param('id') id: string, @Body() updateFuncionDto: UpdateFuncionDto) {
    return this.funcionService.update(id, updateFuncionDto);
  }
}
