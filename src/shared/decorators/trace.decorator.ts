import { trace, SpanStatusCode } from '@opentelemetry/api';
import { logger } from '@/shared/logger/logger';

interface TraceOptions {
  spanName?: string;
  attributes?: Record<string, string | number | boolean>;
}

export function Trace(options: TraceOptions = {}): MethodDecorator {
  return function (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const originalMethod = descriptor.value as (...args: unknown[]) => unknown;

    descriptor.value = async function (...args: unknown[]): Promise<unknown> {
      const className = target.constructor.name;
      const methodName = String(propertyKey);
      const spanName = options.spanName || `${className}.${methodName}`;

      const tracer = trace.getTracer('elysia-api');
      
      return tracer.startActiveSpan(spanName, async (span) => {
        try {
          span.setAttribute('class', className);
          span.setAttribute('method', methodName);
          
          if (options.attributes) {
            Object.entries(options.attributes).forEach(([key, value]) => {
              span.setAttribute(key, value);
            });
          }

          const result = await originalMethod.apply(this, args);
          
          span.setStatus({ code: SpanStatusCode.OK });
          return result;
        } catch (error) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: error instanceof Error ? error.message : String(error),
          });
          
          span.recordException(error as Error);
          
          logger.error(
            {
              class: className,
              method: methodName,
              error: error instanceof Error ? error.message : String(error),
            },
            'Traced method failed'
          );
          
          throw error;
        } finally {
          span.end();
        }
      });
    };

    return descriptor;
  };
}

export function LogAndTrace(
  logOptions: { logArgs?: boolean; logResult?: boolean } = {},
  traceOptions: TraceOptions = {}
): MethodDecorator {
  return function (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const className = target.constructor.name;
    const methodName = String(propertyKey);
    const originalMethod = descriptor.value as (...args: unknown[]) => unknown;

    descriptor.value = async function (...args: unknown[]): Promise<unknown> {
      const startTime = Date.now();
      const spanName = traceOptions.spanName || `${className}.${methodName}`;
      const tracer = trace.getTracer('elysia-api');

      return tracer.startActiveSpan(spanName, async (span) => {
        try {
          span.setAttribute('class', className);
          span.setAttribute('method', methodName);

          if (logOptions.logArgs) {
            logger.info({ class: className, method: methodName, args }, 'Method called');
          } else {
            logger.info({ class: className, method: methodName }, 'Method called');
          }

          const result = await originalMethod.apply(this, args);
          const duration = Date.now() - startTime;

          span.setStatus({ code: SpanStatusCode.OK });
          
          const logData = {
            class: className,
            method: methodName,
            duration: `${duration}ms`,
            ...(logOptions.logResult && { result }),
          };
          
          logger.info(logData, 'Method completed');
          return result;
        } catch (error) {
          const duration = Date.now() - startTime;
          
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: error instanceof Error ? error.message : String(error),
          });
          span.recordException(error as Error);

          logger.error(
            {
              class: className,
              method: methodName,
              duration: `${duration}ms`,
              error: error instanceof Error ? error.message : String(error),
            },
            'Method failed'
          );
          
          throw error;
        } finally {
          span.end();
        }
      });
    };

    return descriptor;
  };
}