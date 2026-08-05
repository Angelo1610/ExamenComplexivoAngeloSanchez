import { Controller, Get, Param, Query } from '@nestjs/common';
import { FilaService } from './fila.service';

@Controller('filas')
export class FilaController {
  constructor(private readonly filaService: FilaService) {}

  @Get()
  findAll(@Query('seccionId') seccionId?: string) {
    return this.filaService.findAll({ seccionId });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.filaService.findOne(id);
  }
}
