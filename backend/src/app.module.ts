import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController, BearerGuard, Tokens } from './auth/auth.js';
import { DataModule } from './data/data.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { UsersModule } from './users/users.module.js';
import { BookingsModule } from './bookings/bookings.module.js';

@Module({
  imports: [DataModule, RoomsModule, UsersModule, BookingsModule],
  controllers: [AuthController],
  providers: [Tokens, { provide: APP_GUARD, useClass: BearerGuard }],
})
export class AppModule {}
