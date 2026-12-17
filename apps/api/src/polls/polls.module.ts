import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PollsController, PublicPollsController } from './polls.controller';
import { PollsService } from './polls.service';

@Module({
  imports: [AuthModule],
  controllers: [PollsController, PublicPollsController],
  providers: [PollsService],
})
export class PollsModule {}
