import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Interceptor para converter timestamps UTC para timezone local
 */
@Injectable()
export class TimezoneInterceptor implements NestInterceptor {
  private readonly timezone: string;

  constructor() {
    this.timezone = process.env.TZ || 'America/Sao_Paulo';
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => this.transformTimestamps(data)),
    );
  }

  private transformTimestamps(data: any): any {
    if (!data) return data;

    if (Array.isArray(data)) {
      return data.map((item) => this.transformTimestamps(item));
    }

    if (typeof data === 'object' && data !== null) {
      const transformed = Array.isArray(data) ? [...data] : { ...data };

      const timestampFields = ['createdAt', 'updatedAt', 'date', 'timestamp'];

      for (const field of timestampFields) {
        if (transformed[field] instanceof Date) {
          transformed[field] = this.convertToTimezone(transformed[field]);
        } else if (transformed[field] && typeof transformed[field] === 'string') {
          const date = new Date(transformed[field]);
          if (!isNaN(date.getTime())) {
            transformed[field] = this.convertToTimezone(date);
          }
        }
      }

      for (const key in transformed) {
        if (transformed[key] && typeof transformed[key] === 'object' && !(transformed[key] instanceof Date)) {
          transformed[key] = this.transformTimestamps(transformed[key]);
        }
      }

      return transformed;
    }

    return data;
  }

  private convertToTimezone(date: Date): string {
    if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
      return date as any;
    }

    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: this.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value || '';
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const day = parts.find((p) => p.type === 'day')?.value || '';
    const hour = parts.find((p) => p.type === 'hour')?.value || '';
    const minute = parts.find((p) => p.type === 'minute')?.value || '';
    const second = parts.find((p) => p.type === 'second')?.value || '';
    const fractionalSecond = parts.find((p) => p.type === 'fractionalSecond')?.value || '000';

    return `${year}-${month}-${day}T${hour}:${minute}:${second}.${fractionalSecond}Z`;
  }
}
