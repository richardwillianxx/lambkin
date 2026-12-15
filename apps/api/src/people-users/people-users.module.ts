import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PeopleController, UsersController } from './people.controller';
import { PeopleService } from './people.service';

@Module({
  imports: [AuthModule],
  controllers: [PeopleController, UsersController],
  providers: [PeopleService],
  exports: [PeopleService],
})
export class PeopleUsersModule {}
