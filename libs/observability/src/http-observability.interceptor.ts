import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { metrics } from '@opentelemetry/api';
import { Observable, tap } from 'rxjs';

@Injectable()
export class HttpObservabilityInterceptor implements NestInterceptor {
  private readonly requestDurationHistogram = metrics
    .getMeter('http-observability')
    .createHistogram('http_request_duration_ms', {
      description: 'Duration of HTTP requests in milliseconds',
      unit: 'ms',
    });

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const start = performance.now();
    const http = context.switchToHttp();
    const req = http.getRequest<{ method?: string; route?: { path?: string }; url?: string }>();
    const res = http.getResponse<{ statusCode?: number }>();

    const method = req.method ?? 'UNKNOWN';
    const route = req.route?.path ?? req.url ?? 'unknown';

    return next.handle().pipe(
      tap({
        next: () => {
          this.record(start, method, route, res.statusCode ?? 200);
        },
        error: () => {
          this.record(start, method, route, res.statusCode ?? 500);
        },
      }),
    );
  }

  private record(start: number, method: string, route: string, statusCode: number) {
    const duration = performance.now() - start;
    this.requestDurationHistogram.record(duration, {
      method,
      route,
      status_code: String(statusCode),
    });
  }
}
