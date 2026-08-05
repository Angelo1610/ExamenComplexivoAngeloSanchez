import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BoletoService } from './boleto.service';
import { JwtAuthGuard, AuthUser } from '../auth/jwt.guard';

function esAdmin(user: AuthUser): boolean {
  return (user.roles ?? []).map((r) => r.toLowerCase()).includes('admin');
}

@ApiTags('boletos')
@ApiBearerAuth()
@Controller('boletos')
@UseGuards(JwtAuthGuard)
export class BoletoController {
  constructor(private readonly boletoService: BoletoService) {}

  @Get(':id')
  findOne(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.boletoService.findOne(id, req.user.id, esAdmin(req.user));
  }
}
