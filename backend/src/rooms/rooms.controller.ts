import { ActorId } from '../auth/auth.js';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { AvailabilityQuery, CreateRoomDto, ListRoomsQuery, UpdateRoomDto } from './room.dto.js';
import { RoomsService } from './rooms.service.js';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Get()
  list(@ActorId() actor: string | undefined, @Query() query: ListRoomsQuery) {
    return this.rooms.list(actor, query);
  }

  @Get('schedule')
  schedule(@ActorId() actor: string | undefined, @Query() query: AvailabilityQuery) {
    return this.rooms.schedule(actor, query);
  }

  @Get(':id')
  get(@ActorId() actor: string | undefined, @Param('id') id: string) {
    return this.rooms.get(actor, id);
  }

  @Get(':id/availability')
  availability(@ActorId() actor: string | undefined, @Param('id') id: string, @Query() query: AvailabilityQuery) {
    return this.rooms.availability(actor, id, query);
  }

  @Post()
  create(@ActorId() actor: string | undefined, @Body() dto: CreateRoomDto) {
    return this.rooms.create(actor, dto);
  }

  @Patch(':id')
  update(@ActorId() actor: string | undefined, @Param('id') id: string, @Body() dto: UpdateRoomDto) {
    return this.rooms.update(actor, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@ActorId() actor: string | undefined, @Param('id') id: string) {
    await this.rooms.update(actor, id, { isActive: false });
  }
}
