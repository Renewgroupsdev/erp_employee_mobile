import { camelizeKeys, snakeizeKeys } from '../src/core/api/caseMap';
import { isoToDisplay, showDates } from '../src/core/api/resourceApi';

describe('caseMap', () => {
  it('converts server keys to camelCase (deep, arrays too)', () => {
    expect(camelizeKeys({ total_pages: 2, items: [{ monthly_gross: 1, branch: { branch_name: 'A' } }] })).toEqual({
      totalPages: 2,
      items: [{ monthlyGross: 1, branch: { branchName: 'A' } }],
    });
  });

  it('converts app keys to snake_case and keeps values', () => {
    expect(snakeizeKeys({ serviceCategory: 'Hair', nextFollowUp: null, list: [{ pinCode: '1' }] })).toEqual({
      service_category: 'Hair',
      next_follow_up: null,
      list: [{ pin_code: '1' }],
    });
  });
});

describe('dates', () => {
  it('shows ISO dates the way the HR screens do', () => {
    expect(isoToDisplay('2026-12-07')).toBe('07 Dec 2026');
    expect(isoToDisplay('2026-12-07T09:41:10+05:30')).toBe('07 Dec 2026');
    expect(showDates({ joined: '2026-11-26', name: 'A' }, ['joined'])).toEqual({ joined: '26 Nov 2026', name: 'A' });
  });
});
