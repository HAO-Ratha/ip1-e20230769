import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './common/errors.js';

const host = process.env.API_HOST ?? '127.0.0.1';
if (!['127.0.0.1', '::1'].includes(host)) {
  throw new Error('The Check 4 demo API requires a loopback API_HOST');
}
const app = await NestFactory.create(AppModule);
configureApp(app);
await app.listen(Number(process.env.PORT ?? 3000), host);
