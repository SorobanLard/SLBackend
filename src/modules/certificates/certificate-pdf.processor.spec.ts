import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { CertificatePdfService } from './certificate-pdf.service';
import { CertificatePdfProcessor } from './certificate-pdf.processor';

jest.mock('node:fs/promises', () => ({
  writeFile: jest.fn(),
  rename: jest.fn(),
  unlink: jest.fn(),
  mkdir: jest.fn(),
}));

import * as fsPromises from 'node:fs/promises';

const mockedFs = fsPromises as jest.Mocked<typeof fsPromises>;

describe('CertificatePdfProcessor', () => {
  let processor: CertificatePdfProcessor;
  let prisma: {
    certificate: {
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let certificatePdfService: {
    renderForCategory: jest.Mock;
  };

  const certificateId = 'cert-123';
  const categoryId = 'cat-456';
  const pdfUrl = '/uploads/certificates/cert-123.pdf';
  const pdfBuffer = Buffer.from('%PDF-1.4 fake pdf content');

  const buildCertificate = (overrides: Record<string, any> = {}) => ({
    id: certificateId,
    categoryId,
    pdfUrl: null,
    ...overrides,
  });

  const buildJob = (overrides: Record<string, any> = {}) => ({
    name: 'generate-certificate-pdf',
    data: {
      certificateId,
    },
    ...overrides,
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma = {
      certificate: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    certificatePdfService = {
      renderForCategory: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CertificatePdfProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: CertificatePdfService, useValue: certificatePdfService },
      ],
    }).compile();

    processor = module.get<CertificatePdfProcessor>(CertificatePdfProcessor);

    mockedFs.writeFile.mockResolvedValue(undefined as any);
    mockedFs.rename.mockResolvedValue(undefined as any);
    mockedFs.unlink.mockResolvedValue(undefined as any);
    mockedFs.mkdir.mockResolvedValue(undefined as any);
  });

  describe('happy path', () => {
    it('renders the PDF, writes and renames it, updates the certificate and returns the pdfUrl', async () => {
      const certificate = buildCertificate();
      prisma.certificate.findUnique.mockResolvedValue(certificate);
      certificatePdfService.renderForCategory.mockResolvedValue(pdfBuffer);
      prisma.certificate.update.mockResolvedValue({
        ...certificate,
        pdfUrl,
      });

      const result = await processor.process(buildJob() as any);

      expect(prisma.certificate.findUnique).toHaveBeenCalledWith({
        where: { id: certificateId },
      });

      expect(certificatePdfService.renderForCategory).toHaveBeenCalledTimes(1);
      expect(certificatePdfService.renderForCategory).toHaveBeenCalledWith(
        expect.objectContaining({
          certificateId,
          categoryId,
        }),
      );

      expect(mockedFs.writeFile).toHaveBeenCalledTimes(1);
      expect(mockedFs.writeFile).toHaveBeenCalledWith(
        expect.any(String),
        pdfBuffer,
      );

      expect(mockedFs.rename).toHaveBeenCalledTimes(1);
      expect(mockedFs.rename).toHaveBeenCalledWith(
        expect.any(String),
        expect.stringContaining(`${certificateId}.pdf`),
      );

      expect(prisma.certificate.update).toHaveBeenCalledTimes(1);
      expect(prisma.certificate.update).toHaveBeenCalledWith({
        where: { id: certificateId },
        data: { pdfUrl: expect.any(String) },
      });

      expect(result).toEqual({ pdfUrl: expect.any(String) });
    });
  });

  describe('unknown job name', () => {
    it('throws UNKNOWN_CERTIFICATE_JOB for an unrecognized job name', async () => {
      const job = buildJob({ name: 'some-unknown-job' });

      await expect(processor.process(job as any)).rejects.toThrow(
        /UNKNOWN_CERTIFICATE_JOB/,
      );

      expect(prisma.certificate.findUnique).not.toHaveBeenCalled();
      expect(certificatePdfService.renderForCategory).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });
  });

  describe('missing certificate', () => {
    it('throws CERTIFICATE_NOT_FOUND when the certificate does not exist', async () => {
      prisma.certificate.findUnique.mockResolvedValue(null);

      await expect(processor.process(buildJob() as any)).rejects.toThrow(
        /CERTIFICATE_NOT_FOUND/,
      );

      expect(certificatePdfService.renderForCategory).not.toHaveBeenCalled();
      expect(mockedFs.writeFile).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });
  });

  describe('malformed or incomplete job payloads', () => {
    it('throws a deterministic error when certificateId is missing', async () => {
      const job = buildJob({ data: {} });

      await expect(processor.process(job as any)).rejects.toThrow();

      expect(prisma.certificate.findUnique).not.toHaveBeenCalled();
      expect(certificatePdfService.renderForCategory).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });

    it('throws a deterministic error when data is undefined', async () => {
      const job = buildJob({ data: undefined });

      await expect(processor.process(job as any)).rejects.toThrow();

      expect(prisma.certificate.findUnique).not.toHaveBeenCalled();
      expect(certificatePdfService.renderForCategory).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });

    it('throws a deterministic error when certificateId is an empty string', async () => {
      const job = buildJob({ data: { certificateId: '' } });

      await expect(processor.process(job as any)).rejects.toThrow();

      expect(prisma.certificate.findUnique).not.toHaveBeenCalled();
      expect(certificatePdfService.renderForCategory).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });
  });

  describe('dependency failures', () => {
    it('propagates renderForCategory failures and does not write or update', async () => {
      const certificate = buildCertificate();
      prisma.certificate.findUnique.mockResolvedValue(certificate);
      certificatePdfService.renderForCategory.mockRejectedValue(
        new Error('render failed'),
      );

      await expect(processor.process(buildJob() as any)).rejects.toThrow(
        'render failed',
      );

      expect(mockedFs.writeFile).not.toHaveBeenCalled();
      expect(mockedFs.rename).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });

    it('propagates writeFile failures and cleans up the temp file', async () => {
      const certificate = buildCertificate();
      prisma.certificate.findUnique.mockResolvedValue(certificate);
      certificatePdfService.renderForCategory.mockResolvedValue(pdfBuffer);
      mockedFs.writeFile.mockRejectedValue(new Error('disk full'));

      await expect(processor.process(buildJob() as any)).rejects.toThrow(
        'disk full',
      );

      expect(mockedFs.rename).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
      expect(mockedFs.unlink).toHaveBeenCalled();
    });

    it('propagates rename failures and cleans up the temp file', async () => {
      const certificate = buildCertificate();
      prisma.certificate.findUnique.mockResolvedValue(certificate);
      certificatePdfService.renderForCategory.mockResolvedValue(pdfBuffer);
      mockedFs.rename.mockRejectedValue(new Error('rename failed'));

      await expect(processor.process(buildJob() as any)).rejects.toThrow(
        'rename failed',
      );

      expect(prisma.certificate.update).not.toHaveBeenCalled();
      expect(mockedFs.unlink).toHaveBeenCalled();
    });

    it('propagates prisma update failures', async () => {
      const certificate = buildCertificate();
      prisma.certificate.findUnique.mockResolvedValue(certificate);
      certificatePdfService.renderForCategory.mockResolvedValue(pdfBuffer);
      prisma.certificate.update.mockRejectedValue(new Error('db error'));

      await expect(processor.process(buildJob() as any)).rejects.toThrow(
        'db error',
      );

      expect(mockedFs.writeFile).toHaveBeenCalled();
      expect(mockedFs.rename).toHaveBeenCalled();
    });
  });

  describe('idempotency', () => {
    it('returns the existing pdfUrl without re-rendering or updating when pdfUrl already exists', async () => {
      const existingPdfUrl = '/uploads/certificates/existing-cert-123.pdf';
      const certificate = buildCertificate({ pdfUrl: existingPdfUrl });
      prisma.certificate.findUnique.mockResolvedValue(certificate);

      const result = await processor.process(buildJob() as any);

      expect(result).toEqual({ pdfUrl: existingPdfUrl });
      expect(certificatePdfService.renderForCategory).not.toHaveBeenCalled();
      expect(mockedFs.writeFile).not.toHaveBeenCalled();
      expect(mockedFs.rename).not.toHaveBeenCalled();
      expect(prisma.certificate.update).not.toHaveBeenCalled();
    });
  });
});