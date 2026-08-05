import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PeliculasClientService } from './peliculas-client.service';

@Module({
  imports: [HttpModule],
  providers: [PeliculasClientService],
  exports: [PeliculasClientService],
})
export class PeliculasClientModule {}
