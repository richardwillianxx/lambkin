import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminAuditModule } from './admin-audit/admin-audit.module';
import { AuthModule } from './auth/auth.module';
import { BirthdaysModule } from './birthdays/birthdays.module';
import { validateEnv } from './common/env.validation';
import { apiRateLimit, RATE_LIMIT_TTL_MS } from './common/throttle';
import { CongregationsModule } from './congregations/congregations.module';
import { EventsModule } from './events/events.module';
import { ExportsModule } from './exports/exports.module';
import { HealthController } from './health.controller';
import { InvitesModule } from './invites/invites.module';
import { MeModule } from './me/me.module';
import { ModerationModule } from './moderation/moderation.module';
import { NotificationsApiModule } from './notifications/notifications-api.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PeopleUsersModule } from './people-users/people-users.module';
import { PollsModule } from './polls/polls.module';
import { PostsMediaModule } from './posts-media/posts-media.module';
import { PrismaModule } from './prisma/prisma.module';
import { QuizzesRankingModule } from './quizzes-ranking/quizzes-ranking.module';
import { RecitativesModule } from './recitatives/recitatives.module';
import { SheetDesignsModule } from './sheet-designs/sheet-designs.module';
import { VideosModule } from './videos/videos.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'default', ttl: RATE_LIMIT_TTL_MS, limit: apiRateLimit },
      ],
    }),
    PrismaModule,
    NotificationsModule,
    AdminAuditModule,
    AuthModule,
    BirthdaysModule,
    CongregationsModule,
    EventsModule,
    ExportsModule,
    InvitesModule,
    MeModule,
    ModerationModule,
    NotificationsApiModule,
    PeopleUsersModule,
    PollsModule,
    PostsMediaModule,
    QuizzesRankingModule,
    RecitativesModule,
    SheetDesignsModule,
    VideosModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
