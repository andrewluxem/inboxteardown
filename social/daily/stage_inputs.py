#!/usr/bin/env python3
"""Prepare a self-contained staging directory for the daily social agent.

Reads only published site content in the daily clone and read-only metadata
from the cron checkout (suppress.json, and filtered non-suppressed records).
Never copies .env, tokens, raw mail, or unrelated workspaces.
"""
import argparse
import datetime as dt
import json
import os
import pathlib
import re
import shutil
import sys
import yaml

FORMAT_BY_DOW = {
    0: ("Panel Patterns", [8, 9]),
    1: ("Scored Brand File", [8]),
    2: ("One Send", [5]),
    3: ("Scored Brand File", [8]),
    4: ("One Send", [5]),
    5: ("Scored Brand File", [8]),
    6: ("Tracker Snapshot", [5]),
}

FORMAT_SLIDES = {
    "Panel Patterns": [8, 9],
    "Scored Brand File": [8],
    "One Send": [5],
    "Tracker Snapshot": [5],
}


def load_frontmatter(path: pathlib.Path) -> dict:
    txt = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---", txt, re.S)
    if not m:
        return {}
    return yaml.safe_load(m.group(1)) or {}


def load_suppressed(cron_dir: pathlib.Path) -> tuple[set[str], set[str]]:
    sup_path = cron_dir / "data" / "suppress.json"
    if not sup_path.exists():
        return set(), set()
    data = json.loads(sup_path.read_text(encoding="utf-8"))
    slugs = set((data.get("brands") or {}).keys())
    domains = set((data.get("platforms") or {}).keys())
    for info in (data.get("brands") or {}).values():
        if isinstance(info, dict) and info.get("domain"):
            domains.add(info["domain"].lower())
    return slugs, domains


def load_cooldown(history_path: pathlib.Path, today: dt.date) -> list[str]:
    if not history_path.exists():
        return []
    data = json.loads(history_path.read_text(encoding="utf-8"))
    blocked = set()
    for post in data.get("posts") or []:
        pdate_s = post.get("date")
        if not pdate_s:
            continue
        try:
            pdate = dt.date.fromisoformat(pdate_s)
        except ValueError:
            continue
        delta = (today - pdate).days
        if 0 <= delta < 7:
            for b in post.get("brands") or []:
                blocked.add(str(b).lower())
    return sorted(blocked)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--daily-dir", required=True)
    ap.add_argument("--cron-dir", required=True)
    ap.add_argument("--staging-dir", required=True)
    ap.add_argument("--date", required=True, help="YYYY-MM-DD in America/Denver")
    ap.add_argument("--format-override", default="")
    args = ap.parse_args()

    daily_dir = pathlib.Path(args.daily_dir).resolve()
    cron_dir = pathlib.Path(args.cron_dir).resolve()
    staging = pathlib.Path(args.staging_dir).resolve()
    today = dt.date.fromisoformat(args.date)

    if args.format_override:
        fmt = args.format_override
        if fmt not in FORMAT_SLIDES:
            sys.exit(f"Unknown DAILY_FORMAT override: {fmt}")
        expected_slides = FORMAT_SLIDES[fmt]
    else:
        fmt, expected_slides = FORMAT_BY_DOW[today.weekday()]

    if staging.exists():
        shutil.rmtree(staging)
    for sub in ("boards", "tracker", "teardowns", "weekly", "records", "out", "shots_tmp"):
        (staging / sub).mkdir(parents=True, exist_ok=True)

    suppressed_slugs, _ = load_suppressed(cron_dir)
    cooldown_brands = load_cooldown(daily_dir / "social" / "daily" / "history.json", today)
    cooldown_set = set(cooldown_brands)

    # Copy templates, methodology, history, PROMPT
    shutil.copytree(daily_dir / "social" / "templates", staging / "templates")
    shutil.copy2(daily_dir / "src" / "content" / "pages" / "methodology.md", staging / "methodology.md")
    shutil.copy2(daily_dir / "social" / "daily" / "history.json", staging / "history.json")
    shutil.copy2(daily_dir / "social" / "daily" / "PROMPT.md", staging / "PROMPT.md")

    # Copy last 8 published boards up to today
    all_boards = sorted((daily_dir / "src" / "content" / "scoreboard").glob("*.md"))
    recent_boards = [b for b in all_boards if b.stem <= args.date][-8:]
    for b in recent_boards:
        shutil.copy2(b, staging / "boards" / b.name)

    today_board_path = daily_dir / "src" / "content" / "scoreboard" / f"{args.date}.md"
    if not today_board_path.exists():
        sys.exit(f"Board {args.date}.md missing in daily clone")

    # Tracker input: Christmas delivery through Dec 24, else 7-day board totals
    christmas_tracker = daily_dir / "src" / "content" / "tracker" / "christmas-delivery-2026.md"
    tracker_active = None
    if today <= dt.date(2026, 12, 24) and christmas_tracker.exists():
        shutil.copy2(christmas_tracker, staging / "tracker" / christmas_tracker.name)
        tracker_active = "christmas-delivery-2026"
    else:
        # Build weekly board totals JSON from last 7 boards
        days_summary = []
        for b in recent_boards[-7:]:
            fm = load_frontmatter(b)
            ems = fm.get("emails") or []
            totals = [sum(v["score"] for v in e["dimensions"].values()) for e in ems]
            days_summary.append({
                "board_date": str(fm.get("date", b.stem)),
                "sends": len(ems),
                "avg_score": round(sum(totals) / len(totals), 1) if totals else 0,
                "with_screenshot": sum(1 for e in ems if e.get("screenshot")),
            })
        (staging / "tracker" / "weekly-board-totals.json").write_text(
            json.dumps({"window_boards": len(days_summary), "days": days_summary}, indent=2),
            encoding="utf-8",
        )
        tracker_active = "weekly-board-totals"

    # Monday Panel Patterns: copy latest weekly teardown post + weekly JSON
    if fmt == "Panel Patterns":
        teardowns = sorted((daily_dir / "src" / "content" / "teardowns").glob("*.md"))
        if teardowns:
            shutil.copy2(teardowns[-1], staging / "teardowns" / teardowns[-1].name)
        weekly_jsons = sorted((cron_dir / "out" / "weekly").glob("????-??-??.json"))
        if weekly_jsons:
            shutil.copy2(weekly_jsons[-1], staging / "weekly" / weekly_jsons[-1].name)

    # Compute eligible candidates for today's format
    eligible = []
    if fmt == "One Send":
        fm = load_frontmatter(today_board_path)
        for e in fm.get("emails") or []:
            slug = e.get("brand_slug", "")
            if slug in suppressed_slugs or slug in cooldown_set:
                continue
            if not e.get("screenshot"):
                continue
            dims = e.get("dimensions") or {}
            total = sum(v.get("score", 0) for v in dims.values())
            fails = [c["name"] for c in (e.get("checks") or []) if c.get("result") == "fail"]
            passes = [c["name"] for c in (e.get("checks") or []) if c.get("result") == "pass"]
            eligible.append({
                "id": e["id"],
                "brand": e["brand"],
                "brand_slug": slug,
                "total": total,
                "subject": e.get("subject", ""),
                "fail_count": len(fails),
                "failed_checks": fails,
                "pass_count": len(passes),
                "screenshot": e["screenshot"],
            })
        # Sort by teaching signal (clear fails alongside passes, not just top score)
        eligible.sort(key=lambda x: (-(1 <= x["fail_count"] <= 4), -x["fail_count"], -x["total"], x["id"]))
        eligible = eligible[:20]
    elif fmt == "Scored Brand File":
        by_brand = {}
        for b in recent_boards[-7:]:
            fm = load_frontmatter(b)
            for e in fm.get("emails") or []:
                slug = e.get("brand_slug", "")
                if slug in suppressed_slugs or slug in cooldown_set:
                    continue
                by_brand.setdefault(slug, {"brand": e["brand"], "brand_slug": slug, "sends": [], "shots": 0})
                by_brand[slug]["sends"].append(e["id"])
                if e.get("screenshot"):
                    by_brand[slug]["shots"] += 1
        for info in by_brand.values():
            if len(info["sends"]) >= 3 and info["shots"] >= 3:
                eligible.append({
                    "brand": info["brand"],
                    "brand_slug": info["brand_slug"],
                    "send_count_7d": len(info["sends"]),
                    "shot_count_7d": info["shots"],
                    "sample_ids": info["sends"][-5:],
                })
        eligible.sort(key=lambda x: (-x["shot_count_7d"], -x["send_count_7d"], x["brand_slug"]))

    # Copy filtered non-suppressed delivery records for recent 8 send days (if present)
    delivery_src = cron_dir / "out" / "records" / "delivery.jsonl"
    sends_src = cron_dir / "out" / "records" / "sends.jsonl"
    if delivery_src.exists() and sends_src.exists():
        board_dates = {b.stem for b in recent_boards}
        msg_to_send = {}
        with sends_src.open(encoding="utf-8") as fh:
            for line in fh:
                try:
                    rec = json.loads(line)
                except ValueError:
                    continue
                sid = str(rec.get("site_id") or "")
                bdate = sid[:10]
                slug = str(rec.get("brand_slug") or "")
                if bdate in board_dates and slug not in suppressed_slugs:
                    msg_to_send[rec["message_id"]] = {
                        "site_id": sid,
                        "brand": rec.get("brand"),
                        "brand_slug": slug,
                        "sent_at": rec.get("sent_at"),
                    }
        out_deliv = []
        with delivery_src.open(encoding="utf-8") as fh:
            for line in fh:
                try:
                    rec = json.loads(line)
                except ValueError:
                    continue
                meta = msg_to_send.get(rec.get("message_id"))
                if meta:
                    out_deliv.append({
                        **meta,
                        "send_day": rec.get("send_day"),
                        "result": rec.get("result"),
                    })
        (staging / "records" / "delivery_recent.json").write_text(
            json.dumps(out_deliv, indent=2),
            encoding="utf-8",
        )

    run_meta = {
        "date": args.date,
        "day_of_week": today.strftime("%A"),
        "format": fmt,
        "expected_slides": expected_slides,
        "board_date": args.date,
        "tracker_active": tracker_active,
        "cooldown_brands": cooldown_brands,
        "recent_boards": [b.name for b in recent_boards],
        "eligible_candidates": eligible,
    }
    (staging / "run_meta.json").write_text(json.dumps(run_meta, indent=2), encoding="utf-8")
    print(f"staged {staging} for {args.date} ({run_meta['day_of_week']} -> {fmt}, slides={expected_slides})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
