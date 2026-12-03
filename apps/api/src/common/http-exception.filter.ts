import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

const logger = new Logger('ExceptionFilter');

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exResponse = exception.getResponse();
      if (typeof exResponse === 'string') {
        message = exResponse;
      } else if (typeof exResponse === 'object' && exResponse !== null) {
        const obj = exResponse as Record<string, any>;
        message = obj.message || exception.message;
        if (Array.isArray(message)) {
          message = message[0] || 'Validation failed';
        }
      }
    } else if (exception instanceof Error) {
      logger.error(`Unhandled exception: ${exception.message}`, exception.stack);
      message = 'Internal server error';
    }

    if (status >= 500) {
      logger.error(`500 error on ${request.method} ${request.url}`, exception instanceof Error ? exception.stack : '');
    }

    response.status(status).json({
      statusCode: status,
      message: typeof message === 'string' ? message : 'Request failed',
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
