import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EventRemindersService } from './event-reminders.service';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { ReminderPreferencesController } from './reminder-preferences.controller';
import { ReminderPreferencesService } from './reminder-preferences.service';

@Module({
  imports: [AuthModule],
  controllers: [EventsController, ReminderPreferencesController],
  providers: [EventsService, EventRemindersService, ReminderPreferencesService],
})
export class EventsModule {}
