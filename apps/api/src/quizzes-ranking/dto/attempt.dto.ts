import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  Min,
  ValidateNested,
} from 'class-validator';

export class QuizAnswerDto {
  @IsInt()
  @Min(1)
  questionId!: number;

  @IsInt()
  @Min(1)
  selectedOptionId!: number;
}

export class SubmitQuizAttemptDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({
    each: true,
  })
  @Type(() => QuizAnswerDto)
  answers!: QuizAnswerDto[];
}

export class CancelQuizAttemptDto {
  @IsIn(['LEFT_PAGE', 'TAB_HIDDEN', 'GAVE_UP'])
  reason!: 'LEFT_PAGE' | 'TAB_HIDDEN' | 'GAVE_UP';
}
