import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MeController } from './me.controller';
import { MeService } from './me.service';
import { SessionsService } from './sessions.service';

@Module({
  imports: [AuthModule],
  controllers: [MeController],
  providers: [MeService, SessionsService],
})
export class MeModule {}
