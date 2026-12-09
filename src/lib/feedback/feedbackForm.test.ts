import { describe, expect, it } from 'vitest';
import { FEEDBACK_FORM_ID, feedbackEmbedUrl } from './feedbackForm';

describe('feedbackEmbedUrl', () => {
  it('points at the private form and carries app, version and platform as hidden fields', () => {
    const url = new URL(feedbackEmbedUrl({ app: 'ZENFUT', version: '1.34.0', platform: 'desktop' }));
    expect(url.origin + url.pathname).toBe(`https://tally.so/embed/${FEEDBACK_FORM_ID}`);
    expect(url.searchParams.get('app')).toBe('ZENFUT');
    expect(url.searchParams.get('version')).toBe('1.34.0');
    expect(url.searchParams.get('platform')).toBe('desktop');
    expect(url.searchParams.get('hideTitle')).toBe('1');
  });

  it('leaves the version out when it is unknown (web build)', () => {
    const url = new URL(feedbackEmbedUrl({ app: 'ZENFUT', version: null, platform: 'web' }));
    expect(url.searchParams.has('version')).toBe(false);
    expect(url.searchParams.get('platform')).toBe('web');
  });
});
