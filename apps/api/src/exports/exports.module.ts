import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PeopleUsersModule } from '../people-users/people-users.module';
import { QuizzesRankingModule } from '../quizzes-ranking/quizzes-ranking.module';
import { ExportsController } from './exports.controller';
import { ExportsService } from './exports.service';

@Module({
  imports: [AuthModule, PeopleUsersModule, QuizzesRankingModule],
  controllers: [ExportsController],
  providers: [ExportsService],
})
export class ExportsModule {}
