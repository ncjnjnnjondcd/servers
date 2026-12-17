import { LoggerService } from '@nestjs/common';
import { trace } from '@opentelemetry/api';

export interface StructuredLogEntry {
  timestamp: string;
  level: string;
  service: string;
  context: string;
  message: unknown;
  trace_id: string;
  span_id: string;
}

export function getActiveTraceContext(): { trace_id: string; span_id: string } {
  const span = trace.getActiveSpan();
  const ctx = span?.spanContext();
  if (ctx && ctx.traceId && ctx.spanId) {
    return {
      trace_id: ctx.traceId,
      span_id: ctx.spanId,
    };
  }
  return {
    trace_id: '0',
    span_id: '0',
  };
}

export class JsonOtelLogger implements LoggerService {
  constructor(private readonly serviceName: string) {}

  log(message: unknown, context = 'Application') {
    this.write('info', message, context);
  }

  error(message: unknown, traceStack?: string, context = 'Application') {
    this.write('error', traceStack ? { message, stack: traceStack } : message, context);
  }

  warn(message: unknown, context = 'Application') {
    this.write('warn', message, context);
  }

  debug(message: unknown, context = 'Application') {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context = 'Application') {
    this.write('verbose', message, context);
  }

  formatEntry(level: string, message: unknown, context: string): StructuredLogEntry {
    const { trace_id, span_id } = getActiveTraceContext();
    return {
      timestamp: new Date().toISOString(),
      level,
      service: this.serviceName,
      context,
      message,
      trace_id,
      span_id,
    };
  }

  private write(level: string, message: unknown, context: string) {
    const entry = this.formatEntry(level, message, context);
    process.stdout.write(`${JSON.stringify(entry)}\n`);
  }
}
