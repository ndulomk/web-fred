import { Log } from '@/shared/decorators/log.decorator';
import { Trace, LogAndTrace } from '@/shared/decorators/trace.decorator';
import { LogCategory } from '@/shared/logger/types';

export class ExampleService {
  // Apenas logging
  @Log({ 
    category: LogCategory.APP, 
    logArgs: true, 
    logResult: true, 
    logDuration: true 
  })
  async simpleMethod(userId: string, data: unknown): Promise<{ success: boolean }> {
    // Simula processamento
    await new Promise((resolve) => setTimeout(resolve, 100));
    return { success: true };
  }

  // Apenas tracing
  @Trace({ 
    spanName: 'ExampleService.tracedMethod',
    attributes: { component: 'example-service' }
  })
  async tracedMethod(id: string): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return `Processed: ${id}`;
  }

  // Log + Trace combinados (recomendado para produção)
  @LogAndTrace(
    { logArgs: true, logResult: false },
    { attributes: { operation: 'business-logic' } }
  )
  async complexMethod(input: { id: string; value: number }): Promise<number> {
    // Simula operação complexa
    await new Promise((resolve) => setTimeout(resolve, 200));
    
    if (input.value < 0) {
      throw new Error('Value must be positive');
    }
    
    return input.value * 2;
  }

  // Exemplo com database
  @LogAndTrace(
    { logArgs: false, logResult: false },
    { spanName: 'database.findUser' }
  )
  async findUser(userId: string): Promise<{ id: string; name: string }> {
    // Simula query no banco
    await new Promise((resolve) => setTimeout(resolve, 150));
    return { id: userId, name: 'John Doe' };
  }
}