import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { VideoCategoriesService } from './video-categories.service';
import {
  VideoCategoriesController,
  VideosController,
} from './videos.controller';
import { VideosService } from './videos.service';
import { YoutubeOembedService } from './youtube-oembed.service';

@Module({
  imports: [AuthModule],
  controllers: [VideosController, VideoCategoriesController],
  providers: [VideosService, VideoCategoriesService, YoutubeOembedService],
})
export class VideosModule {}
