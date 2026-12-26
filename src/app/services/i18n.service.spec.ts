import { I18nService } from './i18n.service';

describe('I18nService', () => {
  it('switches cleanly between German and English copy and date formats', () => {
    const service = new I18nService();

    service.setLanguage('de');
    expect(service.lang()).toBe('de');
    expect(service.t().introTitle).toBe('Dein Jahr in Bewegung');
    expect(service.formatShortDate('2026-09-20')).toBe('20. Sep');
    expect(service.t().personas.evening).toBe('Abendsportler');

    service.setLanguage('en');
    expect(service.lang()).toBe('en');
    expect(service.t().introTitle).toBe('Your Year in Motion');
    expect(service.formatShortDate('2026-09-20')).toBe('Sep 20');
    expect(service.t().personas.evening).toBe('Evening Athlete');
  });
});
