import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LiveSpaceModule } from './live-space/live-space.module';
import { LiveSpace } from './live-space/entities/live-space.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'db',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USER || 'hls',
      password: process.env.DB_PASSWORD || 'hls',
      database: process.env.DB_NAME || 'hls',
      entities: [LiveSpace],
      synchronize: false,
    }),
    LiveSpaceModule,
  ],
})
export class AppModule {}

