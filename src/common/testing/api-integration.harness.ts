import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  Provider,
  Type,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';

/**
 * Reusable harness for HTTP integration suites.
 *
 * It boots only the controllers and providers a suite passes in, so no live
 * database, Redis, Stellar or other external service is required. Guards that
 * need real credentials are swapped for deterministic doubles via `guards`.
 */

export interface IntegrationAppOptions {
  controllers: Type<any>[];
  providers?: Provider[];
  imports?: any[];
  guards?: Array<{ guard: Type<CanActivate>; double: CanActivate }>;
}

export interface IntegrationApp {
  app: INestApplication;
  moduleRef: TestingModule;
  api: ApiClient;
  close: () => Promise<void>;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  query?: Record<string, unknown>;
  body?: unknown;
}

export interface ApiClient {
  get: (path: string, options?: RequestOptions) => request.Test;
  post: (path: string, options?: RequestOptions) => request.Test;
  patch: (path: string, options?: RequestOptions) => request.Test;
  put: (path: string, options?: RequestOptions) => request.Test;
  delete: (path: string, options?: RequestOptions) => request.Test;
}

/**
 * Boots a Nest app with the same global validation convention used across the
 * specs (whitelisted, transformed DTOs) and the provided guard doubles.
 */
export async function createIntegrationApp(options: IntegrationAppOptions): Promise<IntegrationApp> {
  let builder = Test.createTestingModule({
    imports: options.imports ?? [],
    controllers: options.controllers,
    providers: options.providers ?? [],
  });

  for (const { guard, double } of options.guards ?? []) {
    builder = builder.overrideGuard(guard).useValue(double);
  }

  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();

  return {
    app,
    moduleRef,
    api: apiClient(app),
    close: () => app.close(),
  };
}

/** Supertest wrapper that applies headers, query and body in one call. */
export function apiClient(app: INestApplication): ApiClient {
  const send = (
    method: 'get' | 'post' | 'patch' | 'put' | 'delete',
    path: string,
    options: RequestOptions = {},
  ): request.Test => {
    let req = request(app.getHttpServer())[method](path);
    if (options.query) {
      req = req.query(options.query);
    }
    for (const [name, value] of Object.entries(options.headers ?? {})) {
      req = req.set(name, value);
    }
    if (options.body !== undefined) {
      req = req.send(options.body as object);
    }
    return req;
  };

  return {
    get: (path, options) => send('get', path, options),
    post: (path, options) => send('post', path, options),
    patch: (path, options) => send('patch', path, options),
    put: (path, options) => send('put', path, options),
    delete: (path, options) => send('delete', path, options),
  };
}

/** Bearer-token guard double: maps known tokens to a fixed user, rejects the rest with 401. */
export function bearerAuthGuardDouble(usersByToken: Record<string, object>): CanActivate {
  return {
    canActivate: (context: ExecutionContext) => {
      const req = context.switchToHttp().getRequest();
      const header: string | undefined = req.headers?.authorization;
      const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
      if (!token || !Object.prototype.hasOwnProperty.call(usersByToken, token)) {
        throw new UnauthorizedException('Missing or invalid bearer token');
      }
      req.user = usersByToken[token];
      return true;
    },
  };
}

/** Provider double: a plain object whose named methods are Jest mocks. */
export function serviceDouble<K extends string>(...methods: K[]): { [P in K]: jest.Mock } {
  return Object.fromEntries(methods.map((method) => [method, jest.fn()])) as {
    [P in K]: jest.Mock;
  };
}
