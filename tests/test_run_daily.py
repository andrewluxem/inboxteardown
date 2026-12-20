"""Exercise the daily runner with real gates and Chromium, but no network or live sends."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
DAY = "2026-12-17"
SLUG = f"{DAY}-fixture"

# Inject failures at the Playwright boundary while still printing a real PDF.
PROBE = r"""
import { chromium } from 'playwright';
import { appendFileSync } from 'node:fs';
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...args) => {
  const browser = await launch(...args);
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const page = await newPage(...args);
    await page.addInitScript(() => {
      window.decoded = 0;
      const decode = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = async function () {
        await decode.call(this);
        window.decoded++;
      };
    });
    const goto = page.goto.bind(page);
    let attempts = 0;
    page.goto = async (url, opts) => {
      if (url.endsWith('.carousel.tmp.html')) {
        appendFileSync('navigation', opts.waitUntil + '\n');
        if (++attempts <= Number(process.env.FAIL_NAV)) {
          throw new Error('navigation failure ' + attempts + '\none\ntwo\nthree\nfour\nfive');
        }
      }
      return goto(url, opts);
    };
    const pdf = page.pdf.bind(page);
    page.pdf = async (...args) => {
      const decoded = await page.evaluate(() => window.decoded);
      if (decoded !== 5) throw new Error('PDF before all slide images decoded');
      return pdf(...args);
    };
    return page;
  };
  return browser;
};
"""

RECORDER = """
import hashlib, json, os, sys
from pathlib import Path
args = sys.argv[1:]
msg = args[1] if args[0] == '--message' else Path(args[1]).read_text()
files = [Path(f) for f in args[3::2]]
attachments = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
with open('attempts', 'a') as f:
    print(json.dumps([msg, attachments]), file=f)
sys.exit(int(os.environ['FAIL_SEND']))
"""


class DailyRunnerTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        daily = self.root / "social/daily"
        daily.mkdir(parents=True)
        for name in ("run_daily.sh", "gate_daily.py"):
            shutil.copy2(ROOT / "social/daily" / name, daily)
        (daily / "send_signal.py").write_text(RECORDER)
        (self.root / "social/templates").symlink_to(ROOT / "social/templates")
        (self.root / "node_modules").symlink_to(ROOT / "node_modules")
        (self.root / "probe.mjs").write_text(PROBE)
        self.status = self.root / "state" / f"status-{DAY}"
        self.status.parent.mkdir()
        self.status.write_text("held")
        self.pending = self.root / "state/pending-signal-dry-run"
        self.staged = self.root / ".staging" / DAY
        self.episode = self.staged / "out" / SLUG
        self.episode.mkdir(parents=True)
        (self.staged / "run_meta.json").write_text(json.dumps({"date": DAY, "format": "One Send"}))
        (self.staged / "out/result.json").write_text(json.dumps({
            "status": "ok", "slug": SLUG, "brands": ["sample"],
        }))
        (self.episode / "episode.json").write_text(json.dumps({"slides": [{"type": "closing"}] * 5}))
        for name in ("slides.md", "sources.md", "images.md", "caption.txt"):
            (self.episode / name).write_text("Fixture")
        url = "https://sample.public.blob.vercel-storage.com/sample.png"
        (self.episode / "shots.md").write_text(f"PASS {url}")
        boards = self.root / "src/content/scoreboard"
        boards.mkdir(parents=True)
        (boards / f"{DAY}.md").write_text(f"---\nemails:\n  - screenshot: {url}\n---\n")

        # Only permit branch and integrity reads. No real git, timers, agent or cron checkout.
        self.bin = self.root / "bin"
        self.bin.mkdir()
        self.stub("git", """case "$*" in
  "rev-parse --abbrev-ref HEAD") echo social/daily ;;
  "-C $CRON_DIR rev-parse HEAD") echo fixture ;;
  "--no-optional-locks -C $CRON_DIR status --porcelain") exit 0 ;;
  *) touch "$FIXTURE/unexpected"; exit 1 ;;
esac""")
        self.stub("date", """case "$1" in
  +%H%M) echo 1420 ;;
  +%u) echo 4 ;;
  *) exec /usr/bin/date "$@" ;;
esac""")
        for name in ("systemctl", "bwrap", "agy"):
            self.stub(name, 'touch "$FIXTURE/unexpected"; exit 1')

    def stub(self, name, body):
        script = self.bin / name
        script.write_text("#!/bin/bash\n" + body + "\n")
        script.chmod(0o755)

    def retry(self, rc=0, fail_send=False, fail_nav=0):
        env = dict(os.environ, DRY_RUN="1", DAILY_DATE=DAY, START_DATE=DAY,
                   PATH=f"{self.bin}:{os.environ['PATH']}", FIXTURE=str(self.root),
                   CRON_DIR=str(self.root / "unused"), BWRAP_BIN=str(self.bin / "bwrap"),
                   AGY_BIN=str(self.bin / "agy"), NODE_OPTIONS=f"--import={self.root}/probe.mjs",
                   FAIL_SEND=str(int(fail_send)), FAIL_NAV=str(fail_nav))
        result = subprocess.run(["bash", "social/daily/run_daily.sh", "--retry-if-no-board"],
                                cwd=self.root, env=env, text=True, capture_output=True, timeout=90)
        self.assertFalse((self.root / "unexpected").exists(), "unexpected git, agent or systemctl call")
        self.assertEqual(result.returncode, rc, result.stdout + result.stderr)
        return result.stdout

    def attempts(self):
        return [json.loads(line) for line in (self.root / "attempts").read_text().splitlines()]

    def test_held_retry_recovers_navigation_and_decodes_before_pdf(self):
        output = self.retry(fail_nav=1)
        self.assertIn("gates passed", output)
        self.assertIn("skipping git commit", output)
        self.assertEqual((self.root / "navigation").read_text().splitlines(), ["load", "load"])
        [(message, files)] = self.attempts()
        self.assertEqual(message.strip(), "DRY RUN\n\nFixture")
        self.assertEqual(list(files), [f"slide-{i:02}.png" for i in range(1, 6)] + ["carousel.pdf"])
        pdf = self.root / "out/rendered" / DAY / "carousel.pdf"
        self.assertTrue(pdf.read_bytes().startswith(b"%PDF"))

    def test_navigation_stops_after_two_attempts_and_logs_full_error(self):
        self.retry(rc=1, fail_nav=3)
        self.assertEqual((self.root / "navigation").read_text().splitlines(), ["load", "load"])
        log = (self.root / "out/social-daily.log").read_text()
        self.assertIn("navigation failure 2\none\ntwo\nthree\nfour\nfive", log)
        self.assertTrue(self.attempts()[0][0].startswith("DRY RUN: held: render-lint:"))

    def test_held_gate_failure_sends_reason_and_stops(self):
        (self.episode / "caption.txt").write_text("a" * 2201)
        self.retry(rc=1)
        self.assertEqual(self.attempts(), [["DRY RUN: held: caption-length: caption is 2201 chars (must be 1..2200)", {}]])
        self.assertFalse((self.root / "navigation").exists())

    def test_failed_text_replays_once_per_run_even_if_retry_skipped(self):
        (self.staged / "out/result.json").unlink()
        self.retry(rc=1, fail_send=True)
        first = ["DRY RUN: held: agent-output: missing out/result.json", {}]
        self.assertEqual(self.attempts(), [first])
        self.status.write_text("sent")
        self.retry(fail_send=True)
        self.assertEqual(self.attempts(), [first, first])
        self.retry()
        self.assertFalse(list(self.pending.iterdir()))
        self.retry()
        self.assertEqual(self.attempts(), [first] * 3)

    def test_failed_carousel_replays_original_files_without_regenerating(self):
        self.retry(rc=1, fail_send=True)
        [first] = self.attempts()
        self.assertEqual(len(first[1]), 6)
        shutil.rmtree(self.root / "out/rendered")
        shutil.rmtree(self.staged)
        self.assertIn("skipping git commit", self.retry())
        self.assertEqual(self.attempts(), [first, first])
        self.assertFalse(list(self.pending.iterdir()))
        self.assertEqual((self.root / "navigation").read_text(), "load\n")


if __name__ == "__main__":
    unittest.main()
