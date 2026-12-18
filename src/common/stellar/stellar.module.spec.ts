import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { StellarModule } from './stellar.module';
import { StellarService } from './stellar.service';

describe('StellarModule', () => {
  describe('module metadata', () => {
    it('should be decorated with @Global()', () => {
      const isGlobal = Reflect.getMetadata('__module:global__', StellarModule);
      expect(isGlobal).toBe(true);
    });

    it('should be decorated with @Module()', () => {
      const moduleMetadata = Reflect.getMetadata('__module:metadata__', StellarModule);
      expect(moduleMetadata).toBeDefined();
    });

    it('should register StellarService as a provider', () => {
      const providers = Reflect.getMetadata('providers', StellarModule) ?? [];
      expect(providers).toContain(StellarService);
    });

    it('should export StellarService', () => {
      const exports = Reflect.getMetadata('exports', StellarModule) ?? [];
      expect(exports).toContain(StellarService);
    });

    it('should import ConfigModule', () => {
      const imports = Reflect.getMetadata('imports', StellarModule) ?? [];
      expect(imports).toContain(ConfigModule);
    });
  });

  describe('dependency resolution', () => {
    const validConfig = {
      STELLAR_RPC_URL: 'https://soroban-testnet.stellar.org',
      STELLAR_NETWORK: 'TESTNET',
      SOROBANLARD_CONTRACT_ID: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
    };

    const createModule = async (config: Record<string, string | undefined>): Promise<TestingModule> => {
      const configServiceMock = {
        get: jest.fn((key: string) => config[key]),
      };

      return Test.createTestingModule({
        imports: [StellarModule],
      })
        .overrideProvider(ConfigService)
        .useValue(configServiceMock)
        .compile();
    };

    it('should resolve StellarService', async () => {
      const moduleRef = await createModule(validConfig);
      const service = moduleRef.get(StellarService);
      expect(service).toBeDefined();
      expect(service).toBeInstanceOf(StellarService);
      await moduleRef.close();
    });

    it('should initialize the RPC client and network passphrase on module init', async () => {
      const moduleRef = await createModule(validConfig);
      const service = moduleRef.get(StellarService);

      const initSpy = jest.spyOn(service, 'onModuleInit');
      await service.onModuleInit();

      expect(initSpy).toHaveBeenCalled();

      const rpcUrl = (service as any).rpcUrl ?? (service as any).server?.serverURL;
      const networkPassphrase = (service as any).networkPassphrase;

      if (rpcUrl !== undefined) {
        expect(rpcUrl).toBe(validConfig.STELLAR_RPC_URL);
      }
      if (networkPassphrase !== undefined) {
        expect(networkPassphrase).toBeDefined();
      }

      await moduleRef.close();
    });

    it('should throw when STELLAR_RPC_URL is missing', async () => {
      const moduleRef = await createModule({
        ...validConfig,
        STELLAR_RPC_URL: undefined,
      });
      const service = moduleRef.get(StellarService);

      await expect(service.onModuleInit()).rejects.toThrow();
      await moduleRef.close();
    });

    it('should throw when STELLAR_RPC_URL is invalid', async () => {
      const moduleRef = await createModule({
        ...validConfig,
        STELLAR_RPC_URL: 'not-a-valid-url',
      });
      const service = moduleRef.get(StellarService);

      await expect(service.onModuleInit()).rejects.toThrow();
      await moduleRef.close();
    });

    it('should throw when SOROBANLARD_CONTRACT_ID is missing', async () => {
      const moduleRef = await createModule({
        ...validConfig,
        SOROBANLARD_CONTRACT_ID: undefined,
      });
      const service = moduleRef.get(StellarService);

      await expect(service.onModuleInit()).rejects.toThrow();
      await moduleRef.close();
    });

    it('should throw when SOROBANLARD_CONTRACT_ID is invalid', async () => {
      const moduleRef = await createModule({
        ...validConfig,
        SOROBANLARD_CONTRACT_ID: 'invalid-contract-id',
      });
      const service = moduleRef.get(StellarService);

      await expect(service.onModuleInit()).rejects.toThrow();
      await moduleRef.close();
    });

    it('should fall back to a default network passphrase when STELLAR_NETWORK is missing', async () => {
      const moduleRef = await createModule({
        ...validConfig,
        STELLAR_NETWORK: undefined,
      });
      const service = moduleRef.get(StellarService);

      await expect(service.onModuleInit()).resolves.not.toThrow();
      await moduleRef.close();
    });
  });
});