import { Global, Module } from '@nestjs/common';
import { InAppNotificationsService } from './in-app-notifications.service';
import { NotificationService } from './notification.service';

/**
 * Global: qualquer módulo injeta estes serviços sem importar nada.
 * - NotificationService: envio de códigos (e-mail).
 * - InAppNotificationsService: notificações do sininho.
 */
@Global()
@Module({
  providers: [NotificationService, InAppNotificationsService],
  exports: [NotificationService, InAppNotificationsService],
})
export class NotificationsModule {}
