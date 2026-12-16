import { ArgumentsHost, BadRequestException, Catch, HttpException, ValidationPipe } from '@nestjs/common';
import type { ExceptionFilter, INestApplication } from '@nestjs/common';
import type { Response } from 'express';

@Catch()
class JsonErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (!(error instanceof HttpException)) {
      console.error(error);
      response.status(500).json({ statusCode: 500, message: 'Internal server error', fieldErrors: [] });
      return;
    }

    const statusCode = error.getStatus();
    const body = error.getResponse();
    const message = typeof body === 'string' ? body : 'message' in body ? body.message : error.message;
    const fieldErrors = typeof body === 'object' && 'fieldErrors' in body ? body.fieldErrors : [];
    response.status(statusCode).json({ statusCode, message, fieldErrors });
  }
}

export function configureApp(app: INestApplication): void {
  const origins = (process.env.CORS_ORIGINS ?? '').split(',').map(origin => origin.trim()).filter(Boolean);
  app.enableCors({ origin: origins });
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    exceptionFactory: errors => new BadRequestException({
      message: 'Validation failed',
      fieldErrors: errors.flatMap(error => Object.values(error.constraints ?? {}).map(message => ({
        field: error.property,
        message,
      }))),
    }),
  }));
  app.useGlobalFilters(new JsonErrorFilter());
}

export function fieldError(field: string, message: string): BadRequestException {
  return new BadRequestException({ message, fieldErrors: [{ field, message }] });
}
