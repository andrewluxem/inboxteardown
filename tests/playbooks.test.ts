import { describe, expect, it } from 'vitest';
import { PLAYBOOKS, playbookUrl } from '../src/config/playbooks';

describe('playbook links', () => {
  it('point at the Some Luck Productions store, tagged with their placement', () => {
    for (const p of PLAYBOOKS) {
      const url = new URL(playbookUrl(p.slug, 'teardown-post'));
      expect(url.origin).toBe('https://someluckproductions.gumroad.com');
      expect(url.pathname).toBe(`/l/${p.slug}`);
      expect(url.searchParams.get('utm_source')).toBe('inboxteardown');
      expect(url.searchParams.get('utm_content')).toBe('teardown-post');
    }
  });
});
