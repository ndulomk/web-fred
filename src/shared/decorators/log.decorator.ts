import { logger } from '@/shared/logger/logger';
import { LogCategory } from '@/shared/logger/types';

interface LogOptions {
  category?: LogCategory;
  logArgs?: boolean;
  logResult?: boolean;
  logDuration?: boolean;
}

export function Log(options: LogOptions = {}): MethodDecorator {
  const {
    category = LogCategory.APP,
    logArgs = true,
    logResult = false,
    logDuration = true,
  } = options;

  return function (
    target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const originalMethod = descriptor.value as (...args: unknown[]) => unknown;

    descriptor.value = async function (...args: unknown[]): Promise<unknown> {
      const className = target.constructor.name;
      const methodName = String(propertyKey);
      const startTime = Date.now();

      const logContext = {
        category,
        class: className,
        method: methodName,
      };

      if (logArgs) {
        logger.info({ ...logContext, args }, 'Method called');
      } else {
        logger.info(logContext, 'Method called');
      }

      try {
        const result = await originalMethod.apply(this, args);

        const duration = Date.now() - startTime;
        const resultLog = {
          ...logContext,
          ...(logDuration && { duration: `${duration}ms` }),
          ...(logResult && { result }),
        };

        logger.info(resultLog, 'Method completed');
        return result;
      } catch (error) {
        const duration = Date.now() - startTime;
        logger.error(
          {
            ...logContext,
            duration: `${duration}ms`,
            error: error instanceof Error ? error.message : String(error),
          },
          'Method failed'
        );
        throw error;
      }
    };

    return descriptor;
  };
}