import {
  getSessionToggle,
  resetSessionToggles,
  setSessionToggle,
} from '../src/shared/ui/sessionToggle';

describe('show / hide sections remember their state while the app runs', () => {
  beforeEach(() => resetSessionToggles());

  it('uses the default the first time', () => {
    expect(getSessionToggle('stock.runningLow', false)).toBe(false);
    expect(getSessionToggle('revenue.breakdown', true)).toBe(true);
  });

  it('remembers what the user chose, whatever the default is', () => {
    setSessionToggle('stock.runningLow', true);
    expect(getSessionToggle('stock.runningLow', false)).toBe(true);
    setSessionToggle('stock.runningLow', false);
    expect(getSessionToggle('stock.runningLow', true)).toBe(false);
  });

  it('keeps every section separate', () => {
    setSessionToggle('stock.runningLow', true);
    expect(getSessionToggle('stock.expiringSoon', false)).toBe(false);
    expect(getSessionToggle('revenue.breakdown', false)).toBe(false);
  });
});
