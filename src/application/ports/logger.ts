// Output port for cross-cutting logging in application decorators.
// Keeps application layer free of console or NestJS Logger dependencies.
export interface IUseCaseLogger {
  info(message: string, context?: Readonly<Record<string, unknown>>): void;
  error(message: string, context?: Readonly<Record<string, unknown>>): void;
}
