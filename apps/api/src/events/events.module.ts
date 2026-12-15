import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EventRemindersService } from './event-reminders.service';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

@Module({
  imports: [AuthModule],
  controllers: [EventsController],
  providers: [EventsService, EventRemindersService],
})
export class EventsModule {}
