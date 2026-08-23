import { describe, expect, it } from 'vitest';
import { getPostShareUrl } from './share';

describe('getPostShareUrl', () => {
  it('targets the exact post without adding credentials or query parameters', () => {
    const result = getPostShareUrl('9dc02f26-fdb9-404a-96e2-ffda95c28df3', 'https://sonesaye.com');
    expect(result).toBe('https://sonesaye.com/#post-9dc02f26-fdb9-404a-96e2-ffda95c28df3');
  });
});
