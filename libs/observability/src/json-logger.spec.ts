import { trace } from '@opentelemetry/api';
import { JsonOtelLogger } from './json-logger.js';

describe('JsonOtelLogger', () => {
  it('formats log entry as JSON with trace_id="0" when no active span exists', () => {
    const logger = new JsonOtelLogger('expense-service');
    const entry = logger.formatEntry('info', 'Server started', 'Bootstrap');

    expect(entry.service).toBe('expense-service');
    expect(entry.level).toBe('info');
    expect(entry.context).toBe('Bootstrap');
    expect(entry.message).toBe('Server started');
    expect(entry.trace_id).toBe('0');
    expect(entry.span_id).toBe('0');
    expect(Number.isNaN(Date.parse(entry.timestamp))).toBe(false);
  });

  it('correlates active OpenTelemetry trace_id and span_id into structured JSON logs', () => {
    const logger = new JsonOtelLogger('user-service');
    const spanContext = {
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      spanId: '00f067aa0ba902b7',
      traceFlags: 1,
    };
    const fakeSpan = trace.wrapSpanContext(spanContext);
    const spy = vi.spyOn(trace, 'getActiveSpan').mockReturnValueOnce(fakeSpan);

    const entry = logger.formatEntry('info', 'gRPC ValidateUser', 'AuthGrpcController');

    expect(entry.trace_id).toBe('4bf92f3577b34da6a3ce929d0e0e4736');
    expect(entry.span_id).toBe('00f067aa0ba902b7');
    spy.mockRestore();
  });
});
