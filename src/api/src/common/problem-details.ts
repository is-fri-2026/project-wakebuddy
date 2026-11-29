import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger, UnprocessableEntityException, ValidationError } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';

export class FieldErrorDto {
  @ApiProperty({ example: 'alarmTime' }) field!: string;
  @ApiProperty({ type: [String] }) messages!: string[];
}

/** Every API error uses this format (RFC 9457, application/problem+json). */
export class ProblemDetailsDto {
  @ApiProperty({ example: 'about:blank' }) type!: string;
  @ApiProperty({ example: 'Unprocessable Entity' }) title!: string;
  @ApiProperty({ example: 422 }) status!: number;
  @ApiProperty({ example: 'Validation failed' }) detail!: string;
  @ApiProperty({ example: '/api/alarms' }) instance!: string;
  @ApiPropertyOptional({ type: [FieldErrorDto], description: 'Only on 422: what is wrong with each field' })
  errors?: FieldErrorDto[];
}

/** 422 for a rule that is checked in a service, in the same shape as DTO validation errors. */
export function fieldError(field: string, message: string): UnprocessableEntityException {
  return new UnprocessableEntityException({ message: 'Validation failed', errors: [{ field, messages: [message] }] });
}

/** Turns class-validator errors into a 422 that lists the failing fields. */
export function validationException(errors: ValidationError[]): UnprocessableEntityException {
  return new UnprocessableEntityException({
    message: 'Validation failed',
    errors: errors.map((e) => ({ field: e.property, messages: Object.values(e.constraints ?? { invalid: 'is invalid' }) })),
  });
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const status = statusOf(exception);
    const title = STATUS_CODES[status] ?? 'Error';
    const problem: ProblemDetailsDto = {
      type: 'about:blank',
      title,
      status,
      detail: title,
      instance: req.originalUrl.split('?')[0], // a query string could contain private data
    };

    if (status >= 500) {
      // Log the cause for us, but never send internal details to the client.
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
      problem.detail = 'An unexpected error occurred';
    } else if (exception instanceof HttpException) {
      problem.detail = exception.message;
      const body = exception.getResponse();
      if (typeof body === 'object' && 'errors' in body) problem.errors = body.errors as FieldErrorDto[];
    }

    res.status(status).type('application/problem+json').send(JSON.stringify(problem));
  }
}

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  // Errors from Express middleware, such as a request body that is too large (413).
  const { statusCode, expose } = (exception ?? {}) as { statusCode?: unknown; expose?: unknown };
  return expose === true && typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500 ? statusCode : 500;
}
