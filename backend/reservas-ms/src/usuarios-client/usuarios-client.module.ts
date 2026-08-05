import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { UsuariosClientService } from './usuarios-client.service';

@Module({
  imports: [HttpModule],
  providers: [UsuariosClientService],
  exports: [UsuariosClientService],
})
export class UsuariosClientModule {}
