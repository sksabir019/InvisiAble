// apps/backend/src/agents/base-agent.ts

export abstract class BaseAgent<Input, Output> {
  abstract readonly name: string;
  abstract run(input: Input): Promise<Output>;
}
