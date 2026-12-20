import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ApproveRefundDto } from './approve-refund.dto';

const validateDto = (payload: unknown) =>
  validate(plainToInstance(ApproveRefundDto, payload));

describe('ApproveRefundDto', () => {
  it('accepts an empty payload (all fields optional)', async () => {
    const errors = await validateDto({});
    expect(errors).toHaveLength(0);
  });

  it('accepts a valid approvedAmount and adminNote', async () => {
    const errors = await validateDto({ approvedAmount: 25.5, adminNote: 'partial refund' });
    expect(errors).toHaveLength(0);
  });

  it('accepts the documented minimum boundary of 0.01', async () => {
    const errors = await validateDto({ approvedAmount: 0.01 });
    expect(errors).toHaveLength(0);
  });

  it('rejects approvedAmount below the minimum', async () => {
    const errors = await validateDto({ approvedAmount: 0 });
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('approvedAmount');
    expect(errors[0].constraints).toHaveProperty('min');
  });

  it('rejects a negative approvedAmount', async () => {
    const errors = await validateDto({ approvedAmount: -5 });
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('approvedAmount');
  });

  it('rejects a non-numeric approvedAmount', async () => {
    const errors = await validateDto({ approvedAmount: '25.5' });
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('approvedAmount');
    expect(errors[0].constraints).toHaveProperty('isNumber');
  });

  it('rejects a non-string adminNote', async () => {
    const errors = await validateDto({ adminNote: 123 });
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('adminNote');
    expect(errors[0].constraints).toHaveProperty('isString');
  });

  it('keeps provided values stable after transformation', () => {
    const dto = plainToInstance(ApproveRefundDto, {
      approvedAmount: 12.34,
      adminNote: 'note',
    });
    expect(dto.approvedAmount).toBe(12.34);
    expect(dto.adminNote).toBe('note');
  });
});
