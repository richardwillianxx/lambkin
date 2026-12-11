import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizStructureService } from './quiz-structure.service';
import { QuizzesController, RankingController } from './quizzes.controller';
import { QuizzesService } from './quizzes.service';

@Module({
  imports: [AuthModule],
  controllers: [QuizzesController, RankingController],
  providers: [QuizzesService, QuizStructureService, QuizAttemptsService],
  exports: [QuizAttemptsService],
})
export class QuizzesRankingModule {}
