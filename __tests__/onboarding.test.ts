jest.mock('../src/core/api', () => ({
  Api: { upload: jest.fn() },
  apiGet: jest.fn(),
  apiPut: jest.fn(),
  apiPost: jest.fn(),
  apiDelete: jest.fn(),
  rolePath: (p: string) => p,
  camelizeKeys: jest.requireActual('../src/core/api/caseMap').camelizeKeys,
  ENDPOINTS: jest.requireActual('../src/core/api/config').ENDPOINTS,
}));

import { apiGet, apiPut } from '../src/core/api';
import { EMP_STEPS } from '../src/features/hr/model/employeeForm';
import { bankBody, bankErrors, kycBody, kycErrors, numberError, stepsOf, uploadErrors } from '../src/features/onboarding/model/onboarding';
import { OnboardingService } from '../src/features/onboarding/service/onboardingService';
import { deadlineText } from '../src/shared/ui/deadline';

const file = (type: string) => ({ id: type, type, typeLabel: type, number: `n-${type}`, name: 'a.jpg', size: '1 KB', url: '' });
const kyc = (documentType: string, documentNumber: string, ...types: string[]) => ({ documentType, documentNumber, documents: types.map(file) });
const kycTypes = [{ value: 'aadhaar', label: 'Aadhaar' }, { value: 'pan', label: 'PAN' }];

test('HR fills in three steps, the employee the other two', () => {
  expect(EMP_STEPS.map(s => s.key)).toEqual(['personal', 'job', 'salary']);
  expect(stepsOf(undefined).map(s => s.key)).toEqual(['kyc', 'statutory']);
  expect(stepsOf(['statutory']).map(s => s.key)).toEqual(['statutory']);
  expect(stepsOf(['salary']).map(s => s.key)).toEqual(['kyc', 'statutory']);
});

test('document numbers', () => {
  expect(numberError('aadhaar', '12345678901')).toBe('Aadhaar is 12 digits');
  expect(numberError('aadhaar', '123456789012')).toBeNull();
  expect(numberError('pan', 'abcde1234f')).toBeNull();
  expect(numberError('pan', '1234')).toMatch(/PAN/);
  expect(uploadErrors(kyc('', ''))).toHaveProperty('documentType');
  expect(uploadErrors(kyc('voter_id', ' '))).toHaveProperty('documentNumber');
});

test('KYC step: every required document needs a file', () => {
  const o = (requiredDocuments: string[], k: ReturnType<typeof kyc>) => kycErrors({ requiredDocuments, kycTypes, kyc: k }).file;
  expect(o([], kyc('', ''))).toBe('Upload at least one document');
  expect(o(['aadhaar', 'pan'], kyc('', '', 'aadhaar'))).toBe('Still needed: PAN');
  expect(o(['aadhaar', 'pan'], kyc('', '', 'aadhaar', 'pan'))).toBeUndefined();
  expect(o([], kyc('pan', 'ABCDE1234F', 'aadhaar'))).toBe('Choose the file of this document');
  expect(kycBody(kyc('', '', 'aadhaar', 'pan'))).toEqual({ documentType: 'aadhaar', documentNumber: 'n-aadhaar' });
});

test('bank step', () => {
  const bank = { pan: '', aadhaar: '', uan: '', bankName: 'HDFC', accountNo: '123456789', ifsc: 'hdfc0001234' };
  expect(bankErrors(bank)).toEqual({});
  expect(Object.keys(bankErrors({ ...bank, bankName: ' ', accountNo: '12', ifsc: 'X', uan: '1' }))).toEqual(['bankName', 'accountNo', 'ifsc', 'uan']);
  expect(bankBody(bank)).toEqual({ uan: null, bankName: 'HDFC', accountNo: '123456789', ifsc: 'HDFC0001234' });
});

test('service: reads the server answer, empty fields do not break it', async () => {
  (apiGet as jest.Mock).mockResolvedValue({
    completed: false, deadline: '2026-12-31T12:30:00Z', message: null, steps: null, requiredDocuments: ['aadhaar'],
    lookups: { kycTypes: [{ value: 'aadhaar', label: 'Aadhaar' }] },
    kyc: { documentType: null, documentNumber: null, documents: [{ id: 8, type: 'aadhaar', typeLabel: 'Aadhaar' }] }, statutory: null,
  });
  const o = await OnboardingService.load();
  expect(o).toMatchObject({ completed: false, message: '', requiredDocuments: ['aadhaar'], statutory: { bankName: '', ifsc: '' } });
  expect(o.kyc.documents[0].id).toBe('8');
  (apiPut as jest.Mock).mockResolvedValue({ completed: true });
  expect((await OnboardingService.saveStep('statutory', {})).completed).toBe(true);
  expect(apiPut).toHaveBeenCalledWith('profile/onboarding/steps/statutory', {});
});

test('time limit text', () => {
  const end = new Date(2026, 11, 31, 18, 0);
  const at = (...a: [number, number, number, number, number]) => deadlineText(end.toISOString(), new Date(...a).getTime());
  expect(at(2026, 11, 29, 13, 0)).toEqual({ left: '2 days 5 h left', until: '31 Dec, 6:00 PM', urgent: false });
  expect(at(2026, 11, 31, 15, 30)).toMatchObject({ left: '2 h 30 min left', urgent: true });
  expect(at(2026, 11, 31, 17, 59)).toMatchObject({ left: '1 min left' });
  expect(at(2027, 0, 1, 0, 0)).toMatchObject({ left: 'Time is over', urgent: true });
  expect(deadlineText('soon')).toBeNull();
  expect(deadlineText(undefined)).toBeNull();
});
