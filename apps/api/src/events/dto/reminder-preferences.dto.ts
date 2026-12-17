import { ArrayUnique, IsArray, IsBoolean, IsIn } from 'class-validator';
import { EVENT_CATEGORIES } from '../reminder-rules';

export class UpdateReminderPreferencesDto {
  @IsBoolean()
  week!: boolean;

  @IsBoolean()
  day!: boolean;

  @IsBoolean()
  hour!: boolean;

  /** Tipos de evento com lembrete (lista vazia = nenhum). */
  @IsArray()
  @ArrayUnique()
  @IsIn(EVENT_CATEGORIES, { each: true })
  categories!: string[];
}
