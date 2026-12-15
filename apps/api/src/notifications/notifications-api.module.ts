import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { InAppNotificationsController } from './in-app-notifications.controller';

/**
 * Rotas /notifications. Separado do NotificationsModule (global) porque
 * precisa do AuthModule, que por sua vez usa o envio de códigos.
 */
@Module({
  imports: [AuthModule],
  controllers: [InAppNotificationsController],
})
export class NotificationsApiModule {}
