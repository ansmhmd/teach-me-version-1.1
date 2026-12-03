import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { TutorsModule } from './modules/tutors/tutors.module';
import { CoursesModule } from './modules/courses/courses.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { ResourcesModule } from './modules/resources/resources.module';
import { WishlistsModule } from './modules/wishlists/wishlists.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { ChatModule } from './modules/chat/chat.module';
import { ReferralsModule } from './modules/referrals/referrals.module';
import { CartModule } from './modules/cart/cart.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 60 }]),
    AuthModule,
    UsersModule,
    TutorsModule,
    CoursesModule,
    BookingsModule,
    PaymentsModule,
    QuestionsModule,
    NotificationsModule,
    AdminModule,
    ResourcesModule,
    WishlistsModule,
    CertificatesModule,
    ChatModule,
    ReferralsModule,
    CartModule,
  ],
  providers: [
    // Route @Throttle() decorators are inert without a global guard.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
