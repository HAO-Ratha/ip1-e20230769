import { ActorId } from '../auth/auth.js';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateBookingDto, ListAdminBookingsQuery, ListPersonalBookingsQuery, UpdateBookingDto } from './booking.dto.js';
import { BookingsService } from './bookings.service.js';

@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('bookings/me')
  list(@ActorId() actor: string | undefined, @Query() query: ListPersonalBookingsQuery) {
    return this.bookings.listMine(actor, query);
  }

  @Get('admin/bookings')
  listAdmin(@ActorId() actor: string | undefined, @Query() query: ListAdminBookingsQuery) {
    return this.bookings.listForAdmin(actor, query);
  }

  @Get('admin/stats')
  stats(@ActorId() actor: string | undefined) {
    return this.bookings.stats(actor);
  }

  @Get('bookings/:id')
  get(@ActorId() actor: string | undefined, @Param('id') id: string) {
    return this.bookings.get(actor, id);
  }

  @Post('bookings')
  create(@ActorId() actor: string | undefined, @Body() dto: CreateBookingDto) {
    return this.bookings.create(actor, dto);
  }

  @Patch('bookings/:id')
  update(@ActorId() actor: string | undefined, @Param('id') id: string, @Body() dto: UpdateBookingDto) {
    return this.bookings.update(actor, id, dto);
  }

  @Patch('bookings/:id/cancel')
  cancel(@ActorId() actor: string | undefined, @Param('id') id: string) {
    return this.bookings.change(actor, id, 'cancel');
  }

  @Delete('bookings/:id')
  @HttpCode(204)
  async remove(@ActorId() actor: string | undefined, @Param('id') id: string) {
    await this.bookings.change(actor, id, 'cancel');
  }

  @Patch('bookings/:id/issue-key')
  issue(@ActorId() actor: string | undefined, @Param('id') id: string) {
    return this.bookings.change(actor, id, 'issue-key');
  }

  @Patch('bookings/:id/return-key')
  returnKey(@ActorId() actor: string | undefined, @Param('id') id: string) {
    return this.bookings.change(actor, id, 'return-key');
  }
}
