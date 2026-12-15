import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  AdminInvitesController,
  PublicInvitesController,
} from './invites.controller';
import { InvitesService } from './invites.service';

@Module({
  imports: [AuthModule],
  controllers: [PublicInvitesController, AdminInvitesController],
  providers: [InvitesService],
})
export class InvitesModule {}
