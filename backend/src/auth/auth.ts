import { randomUUID } from 'node:crypto';
import {
  Body, ConflictException, Controller, HttpCode, Injectable, Post, Res, SetMetadata, UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';
import type { Request, Response } from 'express';
import { Clock } from '../common/clock.js';
import { fieldError } from '../common/errors.js';
import { Store } from '../data/store.js';
import type { User } from '../generated/prisma/client.js';

const publicRoute = Symbol('publicRoute');
const tokenLifetime = 30 * 60;
type ActorRequest = Request & { actorId?: string };
export const ActorId = createParamDecorator((_: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<ActorRequest>().actorId,
);

export function publicUser(user: User) {
  const { id, name, email, role, isActive, createdAt } = user;
  return { id, name, email, role, isActive, createdAt };
}

class LoginDto {
  @IsEmail() @MaxLength(254)
  email!: string;

  @IsString()
  password!: string;
}

class RegisterDto extends LoginDto {
  @IsString() @Matches(/\S/) @MaxLength(100)
  name!: string;
}

export async function hashPassword(password: string) {
  if (Buffer.byteLength(password, 'utf8') > 72 || password.length < 8) {
    throw fieldError('password', 'Use at least 8 characters and at most 72 UTF-8 bytes');
  }
  return bcrypt.hash(password, 12);
}

@Injectable()
class Tokens {
  private readonly secret: string;

  constructor() {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) throw new Error('Set JWT_SECRET to a random secret of at least 32 bytes');
    this.secret = secret;
  }

  issue(user: User) {
    return {
      accessToken: jwt.sign({}, this.secret, { algorithm: 'HS256', subject: user.id, expiresIn: tokenLifetime }),
      expiresIn: tokenLifetime,
      user: publicUser(user),
    };
  }

  subject(token: string) {
    const claims = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
    if (typeof claims === 'string' || !claims.sub || typeof claims.exp !== 'number') throw new UnauthorizedException();
    return claims.sub;
  }
}

@Injectable()
export class BearerGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly tokens: Tokens) {}

  canActivate(context: ExecutionContext) {
    if (this.reflector.get(publicRoute, context.getHandler())) return true;
    const request = context.switchToHttp().getRequest<ActorRequest>();
    const token = /^Bearer ([^\s]+)$/i.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException('Sign in required');
    try {
      request.actorId = this.tokens.subject(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return true;
  }
}

@Controller('auth')
export class AuthController {
  // Used when an account has no hash, so failed logins still run bcrypt.
  private readonly fallbackHash = bcrypt.hash(randomUUID(), 12);

  constructor(private readonly store: Store, private readonly clock: Clock, private readonly tokens: Tokens) {}

  @Post('register')
  @SetMetadata(publicRoute, true)
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) response: Response) {
    response.setHeader('Cache-Control', 'no-store');
    const email = dto.email.toLowerCase();
    const passwordHash = await hashPassword(dto.password);
    const user = await this.store.write(async ({ users }) => {
      if (await users.findByEmail(email)) throw new ConflictException('Email is already registered');
      return users.create({
        id: randomUUID(), name: dto.name.trim(), email, passwordHash, role: 'USER', isActive: true,
        createdAt: this.clock.now(),
      });
    });
    return this.tokens.issue(user);
  }

  @Post('login')
  @HttpCode(200)
  @SetMetadata(publicRoute, true)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response) {
    response.setHeader('Cache-Control', 'no-store');
    if (Buffer.byteLength(dto.password, 'utf8') > 72) throw new UnauthorizedException('Invalid email or password');
    const email = dto.email.toLowerCase();
    const user = await this.store.tables.users.findByEmail(email);
    const valid = await bcrypt.compare(dto.password, user?.passwordHash ?? await this.fallbackHash);
    if (!user?.isActive || !user.passwordHash || !valid) throw new UnauthorizedException('Invalid email or password');
    return this.tokens.issue(user);
  }
}

export { Tokens };
