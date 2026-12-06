import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { I18n } from './i18n.service';
import { ar } from './ar';
import { en } from './en';

function keys(o: object, prefix = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' ? keys(v, prefix + k + '.') : [prefix + k],
  );
}

describe('I18n', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] }),
  );

  it('has every English key translated to Arabic', () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });

  it('switches direction and formats numbers per language', () => {
    const i18n = TestBed.inject(I18n);
    i18n.lang.set('en');
    expect(i18n.dir()).toBe('ltr');
    expect(i18n.t('stages.won')).toBe('Won');
    expect(i18n.compact(12_400_000)).toBe('12.4M');
    i18n.lang.set('ar');
    expect(i18n.dir()).toBe('rtl');
    expect(i18n.t('stages.won')).toBe('تم البيع');
    expect(i18n.t('leads.sub', { count: '٧' })).toContain('٧');
  });
});
