import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateBookingDto, ListAdminBookingsQuery, ListBookingsQuery, UpdateBookingDto } from './booking.dto.js';
import { BookingsService } from './bookings.service.js';

@Controller()
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('bookings/me')
  list(@Headers('x-demo-user') actor: string | undefined, @Query() query: ListBookingsQuery) {
    return this.bookings.listMine(actor, query);
  }

  @Get('admin/bookings')
  listAdmin(@Headers('x-demo-user') actor: string | undefined, @Query() query: ListAdminBookingsQuery) {
    return this.bookings.listForAdmin(actor, query);
  }

  @Get('bookings/:id')
  get(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    return this.bookings.get(actor, id);
  }

  @Post('bookings')
  create(@Headers('x-demo-user') actor: string | undefined, @Body() dto: CreateBookingDto) {
    return this.bookings.create(actor, dto);
  }

  @Patch('bookings/:id')
  update(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string, @Body() dto: UpdateBookingDto) {
    return this.bookings.update(actor, id, dto);
  }

  @Patch('bookings/:id/cancel')
  cancel(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    return this.bookings.change(actor, id, 'cancel');
  }

  @Delete('bookings/:id')
  @HttpCode(204)
  async remove(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    await this.bookings.change(actor, id, 'cancel');
  }

  @Patch('bookings/:id/issue-key')
  issue(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    return this.bookings.change(actor, id, 'issue-key');
  }

  @Patch('bookings/:id/return-key')
  returnKey(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    return this.bookings.change(actor, id, 'return-key');
  }
}
