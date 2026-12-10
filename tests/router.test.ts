import { describe, expect, it } from 'vitest';
import { parseRoute } from '../src/ui/router';

describe('parseRoute', () => {
  it('parses empty hash', () => {
    expect(parseRoute('').parts).toEqual([]);
    expect(parseRoute('#/').parts).toEqual([]);
  });
  it('parses parts and query', () => {
    const r = parseRoute('#/c/abc%20d?x=1');
    expect(r.parts).toEqual(['c', 'abc d']);
    expect(r.params.get('x')).toBe('1');
  });
});
