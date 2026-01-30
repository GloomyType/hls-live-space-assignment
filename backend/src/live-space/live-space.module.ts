import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LiveSpace } from './entities/live-space.entity';
import { LiveSpaceService } from './live-space.service';
import { LiveSpaceController } from './live-space.controller';

@Module({
  imports: [TypeOrmModule.forFeature([LiveSpace])],
  controllers: [LiveSpaceController],
  providers: [LiveSpaceService],
})
export class LiveSpaceModule {}

