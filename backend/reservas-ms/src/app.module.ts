import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ReservaModule } from './reserva/reserva.module';
import { BoletoModule } from './boleto/boleto.module';
import { ReportesModule } from './reportes/reportes.module';
import { PeliculasClientModule } from './peliculas-client/peliculas-client.module';
import { UsuariosClientModule } from './usuarios-client/usuarios-client.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('DB_HOST'),
        port: +config.get('DB_PORT'),
        username: config.get('DB_USER'),
        password: config.get('DB_PASSWORD'),
        database: config.get('DB_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true, // solo desarrollo
        logging: true,
      }),
    }),
    PeliculasClientModule,
    UsuariosClientModule,
    ReservaModule,
    BoletoModule,
    ReportesModule,
    SeedModule,
  ],
})
export class AppModule {}
