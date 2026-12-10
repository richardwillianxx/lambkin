import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CongregationsController } from './congregations.controller';
import { CongregationsService } from './congregations.service';

@Module({
  imports: [AuthModule],
  controllers: [CongregationsController],
  providers: [CongregationsService],
})
export class CongregationsModule {}
