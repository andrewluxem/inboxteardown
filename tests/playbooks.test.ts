import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLAYBOOKS, playbookFor, playbookUrl } from '../src/config/playbooks';
import { teardownSchema } from '../src/lib/schemas';
import { frontmatter } from './helpers';

describe('playbook links', () => {
  it('tags the listing URL with the page it sits on', () => {
    expect(playbookUrl('crm-offer-cost-stack-test', 'teardown-week-of-2026-12-13')).toBe(
      'https://someluckproductions.gumroad.com/l/crm-offer-cost-stack-test?utm_source=inboxteardown&utm_medium=website&utm_campaign=playbooks&utm_content=teardown-week-of-2026-12-13',
    );
  });

  it('shows no price, which only the listing owns', () => {
    for (const p of PLAYBOOKS) expect(`${p.name} ${p.useWhen} ${p.summary}`).not.toMatch(/\$\s?\d/);
  });
});

describe('playbookFor', () => {
  const pick = (title: string, dek: string) => playbookFor({ title, dek }).slug;

  it('gives a discount headline the offer test', () => {
    expect(pick('Week of Dec 6', "Brooklinen's deepest offer on our panel this week was 40% off gifts.")).toBe('crm-offer-cost-stack-test');
    expect(pick('Week of Nov 29: discount depth shifts on our panel', 'A quiet week.')).toBe('crm-offer-cost-stack-test');
  });

  it('gives any other headline the QA gate', () => {
    expect(pick('Week of Dec 13', '22 of 46 brands had named a Christmas order-by date by Dec 19.')).toBe('ai-campaign-qa-approval-gate');
  });

  it('lets the post choose, and refuses a playbook the site does not list', () => {
    const post = { title: 'Week of Dec 6', number: 7, date: '2026-12-13', dek: '40% off gifts.', read_minutes: 1 };
    const chosen = teardownSchema.parse({ ...post, playbook: 'brand-voice-context-system' });
    expect(playbookFor(chosen).slug).toBe('brand-voice-context-system');
    expect(teardownSchema.safeParse({ ...post, playbook: 'failed-payment-recovery-ledger' }).success).toBe(false);
  });

  it('finds one for every published teardown', () => {
    const dir = join(import.meta.dirname, '../src/content/teardowns');
    const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const data = teardownSchema.parse(frontmatter(join(dir, f)));
      expect(PLAYBOOKS, f).toContain(playbookFor(data));
    }
  });
});
