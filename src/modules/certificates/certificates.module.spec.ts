import { Test, TestingModule } from '@nestjs/testing';
import { getQueueToken } from '@nestjs/bull';
import { CertificatesModule } from './certificates.module';
import { CertificatesService } from './certificates.service';
import { CertificateTemplatesService } from './certificate-templates.service';
import { CertificatePdfService } from './certificate-pdf.service';
import { CertificatePdfProcessor } from './certificate-pdf.processor';
import { CertificateShareService } from './certificate-share.service';
import { CertificateTemplatesController } from './certificate-templates.controller';
import { CertificateShareController } from './certificate-share.controller';
import { CertificatesController } from './certificates.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { ExamsModule } from '../exams/exams.module';
import { QueueModule } from '../queue/queue.module';
import { PrismaService } from '../../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';

describe('CertificatesModule', () => {
  let moduleRef: TestingModule;

  const mockPrismaService = {
    certificate: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    certificateTemplate: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    certificateShare: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockStellarService = {
    issueCertificate: jest.fn(),
    verifyCertificate: jest.fn(),
    getCertificate: jest.fn(),
  };

  const mockQueue = {
    add: jest.fn(),
    process: jest.fn(),
    on: jest.fn(),
    close: jest.fn(),
  };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [CertificatesModule],
    })
      .overrideModule(NotificationsModule)
      .useModule(
        class MockNotificationsModule {},
      )
      .overrideModule(ExamsModule)
      .useModule(class MockExamsModule {})
      .overrideModule(QueueModule)
      .useModule(class MockQueueModule {})
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(StellarService)
      .useValue(mockStellarService)
      .overrideProvider(getQueueToken('certificates'))
      .useValue(mockQueue)
      .compile();
  });

  afterAll(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it('should compile the module', () => {
    expect(moduleRef).toBeDefined();
  });

  it('should resolve CertificatesService', () => {
    const service = moduleRef.get(CertificatesService);
    expect(service).toBeDefined();
    expect(service).toBeInstanceOf(CertificatesService);
  });

  it('should resolve CertificateTemplatesService', () => {
    const service = moduleRef.get(CertificateTemplatesService);
    expect(service).toBeDefined();
    expect(service).toBeInstanceOf(CertificateTemplatesService);
  });

  it('should resolve CertificatePdfService', () => {
    const service = moduleRef.get(CertificatePdfService);
    expect(service).toBeDefined();
    expect(service).toBeInstanceOf(CertificatePdfService);
  });

  it('should resolve CertificatePdfProcessor', () => {
    const processor = moduleRef.get(CertificatePdfProcessor);
    expect(processor).toBeDefined();
    expect(processor).toBeInstanceOf(CertificatePdfProcessor);
  });

  it('should resolve CertificateShareService', () => {
    const service = moduleRef.get(CertificateShareService);
    expect(service).toBeDefined();
    expect(service).toBeInstanceOf(CertificateShareService);
  });

  describe('module metadata', () => {
    const getMetadata = (key: string): any[] =>
      (Reflect.getMetadata(key, CertificatesModule) as any[]) ?? [];

    it('should declare expected imports', () => {
      const imports = getMetadata('imports');
      expect(imports).toEqual(
        expect.arrayContaining([
          NotificationsModule,
          ExamsModule,
          QueueModule,
        ]),
      );
    });

    it('should declare expected controllers', () => {
      const controllers = getMetadata('controllers');
      expect(controllers).toEqual(
        expect.arrayContaining([
          CertificateTemplatesController,
          CertificateShareController,
          CertificatesController,
        ]),
      );
    });

    it('should declare expected providers', () => {
      const providers = getMetadata('providers');
      expect(providers).toEqual(
        expect.arrayContaining([
          CertificatesService,
          CertificateTemplatesService,
          CertificatePdfService,
          CertificatePdfProcessor,
          CertificateShareService,
        ]),
      );
    });

    it('should declare expected exports', () => {
      const exports = getMetadata('exports');
      expect(exports).toEqual(
        expect.arrayContaining([
          CertificatesService,
          CertificateTemplatesService,
          CertificatePdfService,
          CertificateShareService,
        ]),
      );
    });
  });
});