import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SheetDesignsController } from './sheet-designs.controller';
import { SheetDesignsService } from './sheet-designs.service';

@Module({
  imports: [AuthModule],
  controllers: [SheetDesignsController],
  providers: [SheetDesignsService],
})
export class SheetDesignsModule {}
