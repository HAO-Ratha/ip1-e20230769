import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { PageQuery } from '../common/query.dto.js';
import { CreateUserDto, UpdateUserDto } from './user.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@Headers('x-demo-user') actor: string | undefined, @Query() query: PageQuery) {
    return this.users.list(actor, query);
  }

  @Get(':id')
  get(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    return this.users.get(actor, id);
  }

  @Post()
  create(@Headers('x-demo-user') actor: string | undefined, @Body() dto: CreateUserDto) {
    return this.users.create(actor, dto);
  }

  @Patch(':id')
  update(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(actor, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Headers('x-demo-user') actor: string | undefined, @Param('id') id: string) {
    await this.users.remove(actor, id);
  }
}
