import { Module } from '@nestjs/common';
import { DataModule } from './data/data.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { UsersModule } from './users/users.module.js';
import { BookingsModule } from './bookings/bookings.module.js';

@Module({ imports: [DataModule, RoomsModule, UsersModule, BookingsModule] })
export class AppModule {}
