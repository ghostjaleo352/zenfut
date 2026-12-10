import { describe, expect, it } from 'vitest';
import { FEEDBACK_URL, isFeedbackUrl } from './feedbackLink';

describe('feedback link', () => {
  it('points to a new issue of the GitHub repository', () => {
    expect(FEEDBACK_URL).toBe('https://github.com/ghostjaleo352/zenfut/issues/new');
  });

  it('accepts only that address (with or without a query)', () => {
    expect(isFeedbackUrl(FEEDBACK_URL)).toBe(true);
    expect(isFeedbackUrl(`${FEEDBACK_URL}?title=x`)).toBe(true);
    expect(isFeedbackUrl('https://github.com/ghostjaleo352/zenfut/issues/new.evil.com')).toBe(false);
    expect(isFeedbackUrl('https://github.com/other/repo/issues/new')).toBe(false);
  });
});
