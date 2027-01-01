// .github/workflows/auto-pr-scope.yml: its step script, run with bash and a
// stub gh that lists the PR's changed files (no network).
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const workflow = parse(readFileSync(new URL('../.github/workflows/auto-pr-scope.yml', import.meta.url), 'utf8'));
const step = workflow.jobs['auto-pr-scope'].steps[0];

function check(headRef: string, files: string[]): { code: number; out: string } {
  const dir = mkdtempSync(join(tmpdir(), 'scope-'));
  // gh api ... --jq '.[] | .filename, (.previous_filename // empty)': one path per line
  writeFileSync(join(dir, 'gh'), `#!/bin/sh\necho "$*" >> "${dir}/calls"\ncat "${dir}/files"\n`);
  chmodSync(join(dir, 'gh'), 0o755);
  writeFileSync(join(dir, 'files'), files.map((f) => `${f}\n`).join(''));
  try {
    const out = execFileSync('bash', ['-c', step.run], {
      env: { PATH: `${dir}:${process.env.PATH}`, HEAD_REF: headRef, PR_NUMBER: '7', REPO: 'andrewluxem/inboxteardown', GH_TOKEN: 'x' },
      encoding: 'utf8',
    });
    return { code: 0, out };
  } catch (e) {
    const err = e as { status: number; stdout: string };
    return { code: err.status, out: err.stdout };
  }
}

describe('auto-pr-scope workflow', () => {
  it('runs on pull_request', () => {
    expect(Object.keys(workflow.on)).toEqual(['pull_request']);
  });
  it('skips the job, not the workflow, on other branches, so the required check still reports', () => {
    expect(workflow.on.pull_request).toBeNull();
    expect(workflow.jobs['auto-pr-scope'].if).toBe("startsWith(github.head_ref, 'auto/')");
  });
  it('passes an auto/ PR that changes only boards', () => {
    expect(check('auto/2026-10-16', ['src/content/scoreboard/2026-10-16.md']).code).toBe(0);
  });
  it('fails an auto/ PR that changes anything else, naming each file', () => {
    const r = check('auto/2026-10-16', ['src/content/scoreboard/2026-10-16.md', 'vercel.json', 'src/pages/index.astro']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('::error file=vercel.json::');
    expect(r.out).toContain('::error file=src/pages/index.astro::');
    expect(r.out).not.toContain('file=src/content/scoreboard/');
  });
  it('fails on a rename out of another folder (its old path)', () => {
    expect(check('auto/x', ['src/content/scoreboard/a.md', 'src/content/teardowns/a.md']).code).toBe(1);
  });
  it('fails on a lookalike path', () => {
    expect(check('auto/x', ['src/content/scoreboard-old/a.md']).code).toBe(1);
    expect(check('auto/x', ['src/content/scoreboardx.md']).code).toBe(1);
  });
  it('passes an auto/ PR that changes the winter clearance tracker file, alone or with boards', () => {
    expect(check('auto/2026-12-04', ['src/content/tracker/eoy-winter-clearance-2026-27.md']).code).toBe(0);
    const r = check('auto/2026-12-04', ['src/content/scoreboard/2026-12-04.md', 'src/content/tracker/eoy-winter-clearance-2026-27.md']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('all 2 changed files are boards or the winter clearance tracker file');
  });
  it('fails the finished Black Friday 2026 tracker file: it is the record, no bot writes it', () => {
    const r = check('auto/2026-12-04', ['src/content/scoreboard/2026-12-04.md', 'src/content/tracker/black-friday-2026.md']);
    expect(r.code).toBe(1);
    expect(r.out).toContain('::error file=src/content/tracker/black-friday-2026.md::');
  });
  it('fails any other tracker path', () => {
    for (const f of [
      'src/content/tracker/christmas-delivery-2026.md',
      'src/content/tracker/black-friday-2026.md',
      'src/content/tracker/eoy-winter-clearance-2027-28.md',
      'src/content/tracker/.gitkeep',
      'src/content/tracker/eoy-winter-clearance-2026-27.md.bak',
      'src/content/tracker/eoy-winter-clearance-2026-27xmd',
      'src/content/tracker/sub/eoy-winter-clearance-2026-27.md',
      'xsrc/content/tracker/eoy-winter-clearance-2026-27.md',
    ]) {
      const r = check('auto/2026-12-04', ['src/content/tracker/eoy-winter-clearance-2026-27.md', f]);
      expect(r.code, f).toBe(1);
      expect(r.out).toContain(`::error file=${f}::`);
    }
  });
  it('fails any other src path next to the tracker file', () => {
    for (const f of ['src/lib/tracker.ts', 'src/components/TrackerDelivery.astro', 'src/content/pages/privacy.md', 'src/content/teardowns/a.md']) {
      expect(check('auto/x', ['src/content/tracker/eoy-winter-clearance-2026-27.md', f]).code, f).toBe(1);
    }
  });
  it('fails a rename into the tracker file from elsewhere (its old path)', () => {
    expect(check('auto/x', ['src/content/tracker/eoy-winter-clearance-2026-27.md', 'src/content/tracker/draft.md']).code).toBe(1);
  });
  it('passes an auto/teardown- PR that changes only one weekly teardown post', () => {
    const r = check('auto/teardown-2026-11-01', ['src/content/teardowns/2026-11-01-week-of-2026-10-25.md']);
    expect(r.code).toBe(0);
    expect(r.out).toContain('all 1 changed files are weekly teardown posts');
  });
  it('fails an auto/teardown- PR that also changes a board, naming it', () => {
    const r = check('auto/teardown-2026-11-01', [
      'src/content/teardowns/2026-11-01-week-of-2026-10-25.md',
      'src/content/scoreboard/2026-11-01.md',
    ]);
    expect(r.code).toBe(1);
    expect(r.out).toContain('::error file=src/content/scoreboard/2026-11-01.md::auto/teardown-2026-11-01 may change only src/content/teardowns/');
    expect(r.out).not.toContain('file=src/content/teardowns/');
  });
  it('fails other teardown paths on an auto/teardown- PR', () => {
    for (const f of [
      'src/content/teardowns/a.md',
      'src/content/teardowns/2026-11-01-week-of-2026-10-25.mdx',
      'src/content/teardowns/2026-11-01-week-of-2026-10-25.md.bak',
      'src/content/teardowns/sub/2026-11-01-week-of-2026-10-25.md',
      'src/content/teardowns/2026-11-1-week-of-2026-10-25.md',
      'src/content/tracker/black-friday-2026.md',
      'src/content/tracker/eoy-winter-clearance-2026-27.md',
    ]) {
      expect(check('auto/teardown-2026-11-01', [f]).code, f).toBe(1);
    }
  });
  it('fails a teardown post on any other auto/ PR', () => {
    expect(check('auto/2026-11-02', ['src/content/teardowns/2026-11-01-week-of-2026-10-25.md']).code).toBe(1);
  });
  it('fails when no files are listed', () => {
    expect(check('auto/x', []).code).toBe(1);
  });
  it('passes every other PR without listing files', () => {
    expect(check('hardening', ['vercel.json']).code).toBe(0);
    expect(check('autopublish/x', ['vercel.json']).code).toBe(0);
  });
});
