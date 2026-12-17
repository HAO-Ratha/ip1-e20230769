import { ActorId } from '../auth/auth.js';
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { PageQuery } from '../common/query.dto.js';
import { CreateUserDto, UpdateUserDto } from './user.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@ActorId() actor: string | undefined, @Query() query: PageQuery) {
    return this.users.list(actor, query);
  }

  @Get(':id')
  get(@ActorId() actor: string | undefined, @Param('id') id: string) {
    return this.users.get(actor, id);
  }

  @Post()
  create(@ActorId() actor: string | undefined, @Body() dto: CreateUserDto) {
    return this.users.create(actor, dto);
  }

  @Patch(':id')
  update(@ActorId() actor: string | undefined, @Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(actor, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@ActorId() actor: string | undefined, @Param('id') id: string) {
    await this.users.remove(actor, id);
  }
}
