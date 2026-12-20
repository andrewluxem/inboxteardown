#!/usr/bin/env python3
"""Independent post-agent verification gates and causal-wording warning scanner.

Exit codes:
  0  - all gates passed (outputs rendered to --render-out, warnings in warnings.txt)
  10 - agent returned status=no_post (reason printed to stdout)
  1  - one or more gates failed (exact gate & reason printed to stdout)
"""
import argparse
import datetime as dt
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request
import yaml

REQUIRED_TEXT_FILES = [
    "episode.json",
    "slides.md",
    "caption.txt",
    "sources.md",
    "shots.md",
    "images.md",
]

FORMAT_SLIDES = {
    "Panel Patterns": {8, 9},
    "Scored Brand File": {8},
    "One Send": {5},
    "Tracker Snapshot": {5},
}

SKIP_JSON_KEYS = {"src", "alt", "role", "type", "band", "tagSide", "tagVertical", "status", "counterText"}

RX_EXT = re.compile(r"\b[\w-]+\.(md|json|jsonl|py|mjs|js|ts|css|html|webp|png|jpg|jpeg|pdf|txt|sh|yaml|yml)\b", re.I)
RX_SNAKE = re.compile(r"\b[a-z][a-z0-9]*_[a-z0-9_]+\b")
RX_INTERNAL = re.compile(r"\b(jsonl|row|rows|judge|cap)\b", re.I)
RX_DASHES = re.compile(r"[\u2013\u2014]")
RX_FORBIDDEN = re.compile(r"\b(ai-powered|watchlist|playwright|claude|astro|supabase)\b", re.I)

RX_SCORE_OR_CHECK = re.compile(
    r"/(?:40|5)\b|\b(?:score|scored|scores|strong|solid|weak|capped|check|checks|hygiene|"
    r"design|hierarchy|clarity|trust|relevance|cta|call to action|subject|preheader|copy|voice|"
    r"html size|phone width|plain-text|live text|main button|single main button|body text|"
    r"unsubscribe|dmarc|alt text|postal address|merge fields|typos|tracking)\b",
    re.I,
)
RX_CAUSAL_OR_FIX = re.compile(
    r"\b(?:because|so|pulled|held|lifted|caused|drove|dropped|clears|fixes)\b",
    re.I,
)


def walk_strings(obj, path_prefix, out):
    if isinstance(obj, str):
        out.append((path_prefix, obj))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            walk_strings(v, f"{path_prefix}[{i}]", out)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            if k in SKIP_JSON_KEYS:
                continue
            walk_strings(v, f"{path_prefix}.{k}", out)


def collect_board_urls(daily_dir: pathlib.Path) -> tuple[set[str], dict[str, str]]:
    urls = set()
    url_to_brand = {}
    for b in sorted((daily_dir / "src" / "content" / "scoreboard").glob("*.md")):
        txt = b.read_text(encoding="utf-8")
        m = re.match(r"^---\n(.*?)\n---", txt, re.S)
        if not m:
            continue
        fm = yaml.safe_load(m.group(1)) or {}
        for e in fm.get("emails") or []:
            u = e.get("screenshot")
            if u:
                urls.add(u)
                url_to_brand[u] = str(e.get("brand_slug") or "")
    return urls, url_to_brand


def collect_specimen_urls(slides: list[dict]) -> set[str]:
    ep_urls = set()
    for sl in slides:
        if isinstance(sl.get("specimen"), dict) and sl["specimen"].get("src"):
            ep_urls.add(sl["specimen"]["src"])
        for col in sl.get("columns") or []:
            # Tracker tables use text headers. Comparison columns can carry specimens.
            if not isinstance(col, dict):
                continue
            if isinstance(col.get("specimen"), dict) and col["specimen"].get("src"):
                ep_urls.add(col["specimen"]["src"])
    return ep_urls


def load_suppressed(cron_dir: pathlib.Path) -> set[str]:
    p = cron_dir / "data" / "suppress.json"
    if not p.exists():
        return set()
    d = json.loads(p.read_text(encoding="utf-8"))
    return set((d.get("brands") or {}).keys())


def load_cooldown(history_path: pathlib.Path, today: dt.date) -> set[str]:
    if not history_path.exists():
        return set()
    d = json.loads(history_path.read_text(encoding="utf-8"))
    blocked = set()
    for post in d.get("posts") or []:
        try:
            pd = dt.date.fromisoformat(post["date"])
        except (KeyError, ValueError):
            continue
        if 0 <= (today - pd).days < 7:
            for b in post.get("brands") or []:
                blocked.add(str(b).lower())
    return blocked


def extract_numbers(text: str) -> list[str]:
    # Strip URLs and board/email IDs like 2026-12-09-walmart-1 before number scan
    cleaned = re.sub(r"https?://\S+", " ", text)
    cleaned = re.sub(r"\b20\d\d-\d\d-\d\d(?:-[a-z0-9-]+)?\b", " ", cleaned, flags=re.I)
    cleaned = re.sub(r"\b(?:rubric\s+)?v?1\.0\b", " ", cleaned, flags=re.I)
    cleaned = re.sub(r"\by=0\b", " ", cleaned, flags=re.I)
    # Remove single-digit zero-padded indices like 01, 02 at start of tags
    cleaned = re.sub(r"\b0[1-9]\b", " ", cleaned)
    nums = re.findall(r"\b\d[\d,]*(?:\.\d+)?\b", cleaned)
    return nums


def normalize_num(n: str) -> str:
    return n.replace(",", "")


def number_traced(num: str, sources_norm: str, sources_raw: str) -> bool:
    raw = num.strip()
    norm = normalize_num(raw)
    # Ignore trivial 1-digit indices (1..9) unless paired with units, except check presence cleanly:
    if re.search(rf"(?<!\d){re.escape(raw)}(?!\d)", sources_raw):
        return True
    if re.search(rf"(?<!\d){re.escape(norm)}(?!\d)", sources_norm):
        return True
    # Also allow rounded decimal e.g. 16.1 matching 16.06 or 16.1%
    if "." in norm:
        base = norm.split(".")[0]
        if re.search(rf"(?<!\d){re.escape(base)}\.\d", sources_norm):
            return True
    return False


def scan_warnings(ep: dict, caption: str) -> list[str]:
    flagged = []
    pairs = []
    for idx, sl in enumerate(ep.get("slides") or [], 1):
        walk_strings(sl, f"slide-{idx:02d}", pairs)
    for line_no, line in enumerate(caption.splitlines(), 1):
        if line.strip():
            pairs.append((f"caption:{line_no}", line))

    for where, text in pairs:
        for sent in re.split(r"(?<=[.!?])\s+", text.strip()):
            if not sent:
                continue
            m_sc = RX_SCORE_OR_CHECK.search(sent)
            m_cf = RX_CAUSAL_OR_FIX.search(sent)
            if m_sc and m_cf:
                flagged.append(f"[{where}] ({m_cf.group(0)}): {sent}")
    return flagged


def fail(gate: str, reason: str) -> int:
    print(f"{gate}: {reason}")
    return 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--daily-dir", required=True)
    ap.add_argument("--cron-dir", required=True)
    ap.add_argument("--staging-dir", required=True)
    ap.add_argument("--render-out", required=True)
    ap.add_argument("--node-bin", required=True)
    args = ap.parse_args()

    daily_dir = pathlib.Path(args.daily_dir).resolve()
    cron_dir = pathlib.Path(args.cron_dir).resolve()
    staging = pathlib.Path(args.staging_dir).resolve()
    render_out = pathlib.Path(args.render_out).resolve()

    run_meta = json.loads((staging / "run_meta.json").read_text(encoding="utf-8"))
    today = dt.date.fromisoformat(run_meta["date"])
    fmt = run_meta["format"]

    res_path = staging / "out" / "result.json"
    if not res_path.exists():
        return fail("agent-output", "missing out/result.json")
    try:
        result = json.loads(res_path.read_text(encoding="utf-8"))
    except ValueError as e:
        return fail("agent-output", f"invalid result.json: {e}")

    if result.get("status") == "no_post":
        print(result.get("reason") or "no qualifying candidate today")
        return 10
    if result.get("status") != "ok":
        return fail("agent-output", f"unexpected status {result.get('status')!r}")

    slug = str(result.get("slug") or "").strip()
    if not slug or not re.match(r"^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$", slug):
        return fail("agent-output", f"invalid slug {slug!r} (expected YYYY-MM-DD-<slug>)")

    ep_src_dir = staging / "out" / slug
    if not ep_src_dir.is_dir():
        return fail("agent-output", f"missing episode directory out/{slug}")

    for fn in REQUIRED_TEXT_FILES:
        p = ep_src_dir / fn
        if not p.exists() or p.stat().st_size == 0:
            return fail("files", f"missing or empty {fn}")

    ep = json.loads((ep_src_dir / "episode.json").read_text(encoding="utf-8"))
    caption = (ep_src_dir / "caption.txt").read_text(encoding="utf-8").strip()
    sources = (ep_src_dir / "sources.md").read_text(encoding="utf-8")
    shots_md = (ep_src_dir / "shots.md").read_text(encoding="utf-8")

    # Gate 1: Slide count matches format
    slides = ep.get("slides") or []
    allowed_counts = FORMAT_SLIDES.get(fmt)
    if len(slides) not in allowed_counts:
        return fail("slide-count", f"{fmt} requires {sorted(allowed_counts)} slides, got {len(slides)}")

    # Gate 2: Caption length <= 2200
    if len(caption) == 0 or len(caption) > 2200:
        return fail("caption-length", f"caption is {len(caption)} chars (must be 1..2200)")

    # Gate 3: Public copy & dashes lint
    strings = []
    for idx, sl in enumerate(slides, 1):
        walk_strings(sl, f"slide-{idx:02d}", strings)
    for line_no, line in enumerate(caption.splitlines(), 1):
        strings.append((f"caption:{line_no}", line))

    lint_hits = []
    for where, text in strings:
        for kind, rx in (
            ("file extension", RX_EXT),
            ("snake_case", RX_SNAKE),
            ("internal term", RX_INTERNAL),
            ("em/en dash", RX_DASHES),
            ("forbidden term", RX_FORBIDDEN),
        ):
            for m in rx.finditer(text):
                lint_hits.append(f"{where} [{kind}]: {m.group(0)!r}")
    if lint_hits:
        return fail("public-copy-lint", "; ".join(lint_hits[:6]))

    # Gate 4: Rubric v1.0, pre-calibration on every scored slide
    missing_precal = []
    for idx, sl in enumerate(slides, 1):
        s_pairs = []
        walk_strings(sl, f"slide-{idx:02d}", s_pairs)
        joined = " ".join(t for _, t in s_pairs)
        has_score = bool(re.search(r"\b\d+(?:\.\d+)?/(?:40|5)\b|\b(?:SOLID|STRONG|WEAK|CAPPED)\b", joined))
        if has_score and "pre-calibration" not in joined.lower():
            missing_precal.append(f"slide-{idx:02d}")
    if missing_precal:
        return fail("rubric-disclosure", f"missing 'Rubric v1.0, pre-calibration' on {', '.join(missing_precal)}")

    # Gate 5: Numbers traced in sources.md
    sources_norm = re.sub(r"(?<=\d),(?=\d)", "", sources)
    untraced = []
    for idx, sl in enumerate(slides, 1):
        s_pairs = []
        walk_strings(sl, f"slide-{idx:02d}", s_pairs)
        for where, text in s_pairs:
            # Skip specimen coordinate barRight like "Y 0-685PX" (tracked in shots.md)
            if where.endswith(".barRight") or where.endswith(".barLeft"):
                continue
            for num in extract_numbers(text):
                # Allow 4-digit years like 2026 or trivial single-digit slide numbers if in sources
                if not number_traced(num, sources_norm, sources):
                    untraced.append(f"{where}:{num}")
    if untraced:
        # Deduplicate preserving order
        seen = []
        for u in untraced:
            if u not in seen:
                seen.append(u)
        return fail("numbers-traced", f"untraced numbers not in sources.md: {', '.join(seen[:10])}")

    # Gate 6: Every screenshot URL in shots.md and episode.json exists on site main & not suppressed
    board_urls, url_to_brand = collect_board_urls(daily_dir)
    suppressed = load_suppressed(cron_dir)

    shot_md_urls = set(re.findall(r"https://[^\s\)\"`>]+", shots_md))
    ep_urls = collect_specimen_urls(slides)

    all_urls = shot_md_urls | ep_urls
    if not all_urls:
        return fail("screenshots", "no published screenshot URLs found in shots.md or episode.json")
    if not ep_urls.issubset(shot_md_urls):
        return fail("screenshots", f"episode.json uses URL(s) missing from shots.md: {sorted(ep_urls - shot_md_urls)}")

    for u in sorted(all_urls):
        parsed = urllib.parse.urlparse(u)
        if parsed.scheme != "https" or not parsed.hostname or not parsed.hostname.endswith(".public.blob.vercel-storage.com"):
            return fail("screenshots", f"non-Vercel-Blob screenshot URL: {u}")
        if u not in board_urls:
            return fail("screenshots", f"screenshot URL not in any published board on origin/main: {u}")
        if url_to_brand.get(u) in suppressed:
            return fail("screenshots", f"screenshot belongs to suppressed brand: {url_to_brand.get(u)}")

    if not re.search(r"\b(pass|passed|verified|clean)\b", shots_md, re.I):
        return fail("screenshots", "shots.md does not record a redaction audit PASS/verified/clean verdict")

    # Gate 7: 7-day brand cooldown
    cooldown = load_cooldown(daily_dir / "social" / "daily" / "history.json", today)
    featured_brands = [str(b).lower() for b in (result.get("brands") or [])]
    for u in ep_urls:
        b = url_to_brand.get(u, "").lower()
        if b and b not in featured_brands:
            featured_brands.append(b)
    if not featured_brands:
        return fail("cooldown", "result.json lists no featured brands")
    overlap = sorted(set(featured_brands) & cooldown)
    if overlap:
        return fail("cooldown", f"brand(s) used within last 7 days: {', '.join(overlap)}")

    # Trusted host re-render from verified Vercel Blob URLs
    if render_out.exists():
        shutil.rmtree(render_out)
    render_out.mkdir(parents=True, exist_ok=True)
    for fn in REQUIRED_TEXT_FILES:
        shutil.copy2(ep_src_dir / fn, render_out / fn)

    trusted_shots = render_out / ".verified-shots"
    trusted_shots.mkdir(exist_ok=True)
    for u in sorted(ep_urls):
        fname = pathlib.Path(urllib.parse.urlparse(u).path).name
        dest = trusted_shots / fname
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "inbox-teardown-social-daily/1.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                dest.write_bytes(resp.read())
        except Exception as e:
            return fail("screenshots-download", f"failed downloading verified shot {u}: {e}")

    render_cmd = [
        args.node_bin,
        str(daily_dir / "social" / "templates" / "render.mjs"),
        str(render_out / "episode.json"),
        "--shot-cache",
        str(trusted_shots),
    ]
    try:
        proc = subprocess.run(render_cmd, cwd=str(daily_dir), capture_output=True, text=True, timeout=180)
    except subprocess.TimeoutExpired as exc:
        details = (exc.stderr or exc.stdout or b"").decode(errors="replace").strip()
        return fail("render-lint", f"{exc}\n{details}".strip())
    finally:
        shutil.rmtree(trusted_shots, ignore_errors=True)
    if proc.returncode != 0:
        return fail("render-lint", (proc.stderr or proc.stdout or "render failed").strip())

    for i in range(1, len(slides) + 1):
        png = render_out / f"slide-{i:02d}.png"
        if not png.exists() or png.stat().st_size == 0:
            return fail("render-output", f"missing rendered {png.name}")
    pdf = render_out / "carousel.pdf"
    if not pdf.exists() or pdf.stat().st_size == 0:
        return fail("render-output", "missing rendered carousel.pdf")

    # Non-blocking causal/fix warning pass
    warnings = scan_warnings(ep, caption)
    (render_out / "warnings.txt").write_text("\n".join(warnings) + ("\n" if warnings else ""), encoding="utf-8")

    # Save verified metadata for run_daily.sh
    verified = {
        "slug": slug,
        "format": fmt,
        "date": run_meta["date"],
        "slides": len(slides),
        "brands": sorted(set(featured_brands)),
        "warnings_count": len(warnings),
    }
    (render_out / "verified.json").write_text(json.dumps(verified, indent=2), encoding="utf-8")
    print(f"PASS: {slug} ({len(slides)} slides, {len(caption)} caption chars, {len(warnings)} warning(s))")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
