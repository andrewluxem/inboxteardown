#!/bin/bash
# Daily Inbox Teardown carousel generator (owned by ~/workspace/inboxteardown-daily).
# Drafts one carousel each morning from the latest published board on site main,
# validates via independent host gates, sends to Signal for manual review, and
# commits text files only on branch social/daily (never PRs, merges, or touches main).
#
# Usage:
#   social/daily/run_daily.sh [--retry-if-no-board]
# Env:
#   DRY_RUN=1          Prefix Signal text with "DRY RUN", skip git commit/push & history update
#   DAILY_DATE=YYYY-MM-DD  Override Denver date (for testing only)
#   DAILY_FORMAT=...   Override format rotation (for testing only)
set -u

retry_only=0
if [ "${1-}" = "--retry-if-no-board" ]; then
  retry_only=1
  shift
fi

DAILY_DIR=$(cd "$(dirname "$0")/../.." && pwd) || exit 1
CRON_DIR=${CRON_DIR:-$HOME/workspace/email-scoreboard}
NODE_DIR=${NODE_DIR:-$HOME/.nvm/versions/node/v22.23.3/bin}
NODE_BIN="$NODE_DIR/node"
NPM_BIN="$NODE_DIR/npm"
AGY_BIN=${AGY_BIN:-$HOME/.local/bin/agy}
BWRAP_BIN=${BWRAP_BIN:-/usr/bin/bwrap}
DRY_RUN=${DRY_RUN:-0}

mkdir -p "$DAILY_DIR/out" "$DAILY_DIR/state" "$DAILY_DIR/.staging"
LOG_FILE="$DAILY_DIR/out/social-daily.log"

log() {
  local line
  line="$(date -u +%FT%TZ) $*"
  echo "$line"
  echo "$line" >> "$LOG_FILE"
}

TODAY=${DAILY_DATE:-$(TZ=America/Denver date +%F)}
START_DATE=${START_DATE:-2026-12-13}
STATUS_FILE="$DAILY_DIR/state/status-$TODAY"

# Start-date guard: no-op before START_DATE (pilots cover Dec 10 to Dec 12).
if [[ "$TODAY" < "$START_DATE" ]]; then
  log "before start date ($TODAY < $START_DATE); exiting 0 with no Signal"
  exit 0
fi

# Single-instance lock (flock)
exec 9>"$DAILY_DIR/state/social-daily.lock"
if ! flock -n 9; then
  log "refused: another run_daily.sh instance holds the lock"
  exit 1
fi

# Quiet window check (America/Denver):
#   00:20-01:45, 06:35-07:15, 13:35-14:15 MT, and Sundays 18:30-20:00 MT
now_dow=$(TZ=America/Denver date +%u)  # 7 = Sunday
now_hm=$((10#$(TZ=America/Denver date +%H%M)))
in_quiet=0
if [ "$now_hm" -ge 20 ] && [ "$now_hm" -le 145 ]; then in_quiet=1; fi
if [ "$now_hm" -ge 635 ] && [ "$now_hm" -le 715 ]; then in_quiet=1; fi
if [ "$now_hm" -ge 1335 ] && [ "$now_hm" -le 1415 ]; then in_quiet=1; fi
if [ "$now_dow" = 7 ] && [ "$now_hm" -ge 1830 ] && [ "$now_hm" -le 2000 ]; then in_quiet=1; fi
if [ "$in_quiet" = 1 ]; then
  log "refused: inside quiet window (America/Denver dow=$now_dow time=$now_hm)"
  exit 1
fi

PENDING="$DAILY_DIR/state/pending-signal"
[ "$DRY_RUN" = 1 ] && PENDING="$PENDING-dry-run"
mkdir -p -m 700 "$PENDING" || exit 1

signal_text() {
  local text=$1 tmp
  if [ "$DRY_RUN" = 1 ]; then
    text="DRY RUN: $text"
  fi
  if ! python3 "$DAILY_DIR/social/daily/send_signal.py" --message "$text"; then
    tmp=$(mktemp -d "$PENDING/.tmp.XXXXXXXX") || return 1
    printf '%s' "$text" > "$tmp/signal-message.txt" &&
      mv "$tmp" "$PENDING/text-${TODAY}-${tmp##*.}" || return 1
    log "warning: Signal text queued for next run"
  fi
}

send_carousel() {
  local dir=$1 png
  local args=()
  for png in "$dir"/slide-*.png; do
    args+=(--attach "$png")
  done
  python3 "$DAILY_DIR/social/daily/send_signal.py" --message-file "$dir/signal-message.txt" \
    "${args[@]}" --attach "$dir/carousel.pdf"
}

# Pre-run cron checkout snapshot + post-run integrity trap
CRON_HEAD_BEFORE=$(git -C "$CRON_DIR" rev-parse HEAD 2>/dev/null || echo "UNKNOWN")
CRON_STATUS_BEFORE=$(git --no-optional-locks -C "$CRON_DIR" status --porcelain 2>/dev/null || echo "UNKNOWN")

verify_cron_integrity() {
  local head_after status_after
  head_after=$(git -C "$CRON_DIR" rev-parse HEAD 2>/dev/null || echo "UNKNOWN")
  status_after=$(git --no-optional-locks -C "$CRON_DIR" status --porcelain 2>/dev/null || echo "UNKNOWN")
  if [ "$head_after" != "$CRON_HEAD_BEFORE" ] || [ "$status_after" != "$CRON_STATUS_BEFORE" ] || [ -n "$status_after" ]; then
    log "ALERT: cron checkout changed or dirty (head: $CRON_HEAD_BEFORE -> $head_after)"
    signal_text "ALERT: email-scoreboard checkout changed or became dirty during inbox-teardown-social-daily run. Disabling daily timers." \
      || true
    systemctl --user disable --now inbox-teardown-social-daily.timer inbox-teardown-social-daily-retry.timer 2>/dev/null || true
  fi
}
trap verify_cron_integrity EXIT

log "start daily run for $TODAY (DRY_RUN=$DRY_RUN, retry=$retry_only)"

cd "$DAILY_DIR" || exit 1

# Ensure branch is social/daily (never main)
cur_branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$cur_branch" != "social/daily" ]; then
  log "held: wrong branch '$cur_branch' (expected social/daily)"
  signal_text "held: daily clone is on branch '$cur_branch', expected social/daily"
  exit 1
fi

# Complete the same text-only publication after either initial or deferred delivery.
finish_delivery() {
  local RENDER_OUT=$1 draft_date=$2
  if [ "$DRY_RUN" = 1 ]; then
    log "DRY_RUN=1: skipping git commit, history.json update, and git push"
    return 0
  fi

  # Commit text files only under social/episodes/daily/<slug>/ + update history.json + push social/daily
  local slug ep_dest
  slug=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["slug"])' "$RENDER_OUT/verified.json")
  ep_dest="$DAILY_DIR/social/episodes/daily/$slug"
  mkdir -p "$ep_dest"
  for fn in episode.json slides.md caption.txt sources.md shots.md images.md; do
    cp "$RENDER_OUT/$fn" "$ep_dest/$fn"
  done

  python3 - "$DAILY_DIR/social/daily/history.json" "$RENDER_OUT/verified.json" <<'PY'
import json, pathlib, sys
hpath = pathlib.Path(sys.argv[1])
v = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8"))
hist = json.loads(hpath.read_text(encoding="utf-8")) if hpath.exists() else {"schema_version": 1, "posts": []}
hist["posts"].append({
    "date": v["date"],
    "format": v["format"],
    "slug": v["slug"],
    "brands": v["brands"],
    "slides": v["slides"],
    "episode_dir": f"social/episodes/daily/{v['slug']}",
})
hpath.write_text(json.dumps(hist, indent=2) + "\n", encoding="utf-8")
PY

  git add -- "$ep_dest/episode.json" "$ep_dest/slides.md" "$ep_dest/caption.txt" \
    "$ep_dest/sources.md" "$ep_dest/shots.md" "$ep_dest/images.md" \
    "$DAILY_DIR/social/daily/history.json"
  git -c user.name="Inbox Teardown Social Bot" \
      -c user.email="bot@inboxteardown.com" \
      commit -q -m "Daily social draft: $slug"
  if ! git push -q origin social/daily:social/daily; then
    log "warning: git push origin social/daily failed (Signal already delivered)"
    signal_text "warning: carousel sent, but git push to social/daily failed"
    return 1
  fi

  echo "sent" > "$DAILY_DIR/state/status-$draft_date"
  log "done: committed and pushed $slug to social/daily"
}

# Drain each pending message once under the lock, even on a skipped retry.
# A queued carousel has passed all gates. Never regenerate or resend it as a held draft.
set -e
for item in "$PENDING"/text-* "$PENDING"/carousel-*; do
  [ -d "$item" ] || continue
  if [[ ${item##*/} == text-* ]]; then
    if python3 "$DAILY_DIR/social/daily/send_signal.py" --message-file "$item/signal-message.txt"; then
      rm -r -- "$item"
      log "pending Signal text sent"
    else
      log "warning: pending Signal text still unsent"
    fi
    continue
  fi

  draft_date=${item##*carousel-}
  if send_carousel "$item"; then
    # Remove from the send queue before git work so a push error cannot resend it.
    delivered="$PENDING/.delivered-$draft_date"
    mv "$item" "$delivered"
    log "pending Signal carousel sent for $draft_date"
    finish_delivery "$delivered" "$draft_date"
    rm -r -- "$delivered"
    if [ "$draft_date" = "$TODAY" ]; then exit 0; fi
  else
    log "warning: pending Signal carousel still unsent for $draft_date"
    if [ "$draft_date" = "$TODAY" ]; then exit 1; fi
  fi
done
set +e

retry_held=0
if [ "$retry_only" = 1 ]; then
  prev=$(cat "$STATUS_FILE" 2>/dev/null || true)
  case "$prev" in
    held) retry_held=1 ;;
    no-board) ;;
    *) log "retry skipped for $TODAY (previous status: ${prev:-none})"; exit 0 ;;
  esac
  log "retry triggered for $TODAY (previous status: $prev)"
fi

STAGING_DIR="$DAILY_DIR/.staging/$TODAY"
RENDER_OUT="$DAILY_DIR/out/rendered/$TODAY"
if [ "$retry_held" = 1 ]; then
  log "rechecking staged draft without running agent"
  if [ ! -f "$STAGING_DIR/run_meta.json" ]; then
    signal_text "held: agent-output: missing run_meta.json"
    log "held: agent-output: missing run_meta.json"
    exit 1
  fi
else
  # Fetch origin/main and origin/social/carousel-series
  if ! git fetch -q origin main social/carousel-series; then
    log "held: git fetch failed"
    signal_text "held: git fetch origin failed"
    exit 1
  fi

  # Hold if today's board is not on site main yet
  if ! git cat-file -e "origin/main:src/content/scoreboard/$TODAY.md" 2>/dev/null; then
    log "no post today: board $TODAY is not on origin/main"
    [ "$DRY_RUN" = 1 ] || echo "no-board" > "$STATUS_FILE"
    signal_text "no post today: $TODAY board is not on site main yet"
    exit 0
  fi

  # Merge origin/main into social/daily and refresh social/templates from origin/social/carousel-series
  old_lock=$(git rev-parse -q --verify HEAD:package-lock.json 2>/dev/null || true)
  if ! git merge -q --no-edit origin/main; then
    git merge --abort 2>/dev/null || true
    log "held: git merge origin/main failed"
    signal_text "held: git merge origin/main failed in daily clone"
    exit 1
  fi
  # Keep the daily renderer fix when syncing the shared template assets.
  if ! git checkout origin/social/carousel-series -- social/templates ':(exclude)social/templates/render.mjs'; then
    log "held: could not refresh social/templates"
    signal_text "held: could not refresh social/templates from social/carousel-series"
    exit 1
  fi
  if ! git diff --cached --quiet -- social/templates; then
    if [ "$DRY_RUN" = 0 ]; then
      git commit -q -m "Sync social/templates from social/carousel-series ($TODAY)" || true
    else
      git reset -q HEAD -- social/templates || true
    fi
  fi

  new_lock=$(git rev-parse -q --verify HEAD:package-lock.json 2>/dev/null || true)
  if [ ! -d "$DAILY_DIR/node_modules" ] || [ "$old_lock" != "$new_lock" ]; then
    log "installing node dependencies"
    PATH="$NODE_DIR:$PATH" "$NPM_BIN" ci --no-audit --no-fund >> "$LOG_FILE" 2>&1 || {
      log "held: npm ci failed"
      signal_text "held: npm ci failed in daily clone"
      exit 1
    }
  fi

  # Stage only today's required inputs into an isolated folder
  stage_args=(--daily-dir "$DAILY_DIR" --cron-dir "$CRON_DIR" --staging-dir "$STAGING_DIR" --date "$TODAY")
  [ -n "${DAILY_FORMAT-}" ] && stage_args+=(--format-override "$DAILY_FORMAT")

  stage_msg=$(python3 "$DAILY_DIR/social/daily/stage_inputs.py" "${stage_args[@]}" 2>&1) || {
    log "held: stage_inputs failed: $stage_msg"
    signal_text "held: stage_inputs failed: $stage_msg"
    exit 1
  }
  log "$stage_msg"
  mkdir -p "$STAGING_DIR/node_modules"

  # Build the agent prompt (referencing only files inside staging ".")
  AGENT_PROMPT="Read PROMPT.md and run_meta.json in this working directory and follow every instruction strictly. Today is $TODAY. Work exclusively inside this directory, visually inspect every candidate screenshot strip and every rendered slide PNG, and write your outputs to ./out/<YYYY-MM-DD>-<slug>/ and ./out/result.json (or status no_post if nothing qualifies)."

  AGENT_LOG="$DAILY_DIR/out/agent-$TODAY.log"
  log "launching contained agy engine (bwrap + env -i, hard limit 60m agent / 75m total)"

  # Run agy inside bwrap with cron checkout, ~/.ssh, and .git unmounted, and cleared env
  # Hard limit: 3600s for engine (unit RuntimeMaxSec=4500 = 75m total)
  set +e
  timeout 3600 "$BWRAP_BIN" \
    --ro-bind /usr /usr \
    --ro-bind /lib /lib \
    --ro-bind /lib64 /lib64 \
    --ro-bind /bin /bin \
    --ro-bind /sbin /sbin \
    --ro-bind /etc /etc \
    --ro-bind-try /run/systemd/resolve /run/systemd/resolve \
    --proc /proc \
    --dev /dev \
    --tmpfs /dev/shm \
    --tmpfs /tmp \
    --tmpfs "$HOME" \
    --ro-bind "$HOME/.local/bin" "$HOME/.local/bin" \
    --ro-bind "$HOME/.nvm/versions/node/v22.23.3" "$HOME/.nvm/versions/node/v22.23.3" \
    --ro-bind "$HOME/.cache/ms-playwright" "$HOME/.cache/ms-playwright" \
    --bind "$HOME/.gemini" "$HOME/.gemini" \
    --bind "$STAGING_DIR" "$STAGING_DIR" \
    --ro-bind "$DAILY_DIR/node_modules" "$STAGING_DIR/node_modules" \
    --chdir "$STAGING_DIR" \
    --die-with-parent \
    env -i \
      HOME="$HOME" \
      PATH="$HOME/.local/bin:$NODE_DIR:/usr/local/bin:/usr/bin:/bin" \
      NODE_PATH="$STAGING_DIR/node_modules" \
      PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/ms-playwright" \
      TZ="America/Denver" \
      "$AGY_BIN" --output-format text --dangerously-skip-permissions --print-timeout 55m -p "$AGENT_PROMPT" \
      > "$AGENT_LOG" 2>&1
  agent_rc=$?
  set -e

  log "agy finished with rc=$agent_rc (log: $AGENT_LOG)"
  if [ "$agent_rc" != 0 ] && [ ! -f "$STAGING_DIR/out/result.json" ]; then
    [ "$DRY_RUN" = 1 ] || echo "held" > "$STATUS_FILE"
    log "held: engine exited rc=$agent_rc without result.json"
    signal_text "held: agent engine exited with code $agent_rc (no result.json)"
    exit 1
  fi
fi

# Run independent post-agent gates + trusted re-render + warning pass
set +e
gate_out=$(python3 "$DAILY_DIR/social/daily/gate_daily.py" \
  --daily-dir "$DAILY_DIR" \
  --cron-dir "$CRON_DIR" \
  --staging-dir "$STAGING_DIR" \
  --render-out "$RENDER_OUT" \
  --node-bin "$NODE_BIN" 2>&1)
gate_rc=$?
set -e

if [ "$gate_rc" = 10 ] && [ "$retry_held" = 1 ]; then
  gate_out="agent-output: $gate_out"
elif [ "$gate_rc" = 10 ]; then
  log "no post today: $gate_out"
  [ "$DRY_RUN" = 1 ] || echo "no-candidate" > "$STATUS_FILE"
  signal_text "no post today: $gate_out"
  exit 0
fi

if [ "$gate_rc" != 0 ]; then
  log "held: $gate_out"
  [ "$DRY_RUN" = 1 ] || echo "held" > "$STATUS_FILE"
  signal_text "held: $gate_out"
  exit 1
fi

log "gates passed: $gate_out"

# Build Signal message: optional DRY RUN prefix + optional causal/fix warnings + caption.txt
MSG_FILE="$RENDER_OUT/signal-message.txt"
python3 - "$RENDER_OUT" "$DRY_RUN" "$MSG_FILE" <<'PY'
import pathlib, sys
render_out = pathlib.Path(sys.argv[1])
dry = sys.argv[2] == "1"
out_file = pathlib.Path(sys.argv[3])
warnings = [l.strip() for l in (render_out / "warnings.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
caption = (render_out / "caption.txt").read_text(encoding="utf-8").strip()

parts = []
if dry:
    parts.append("DRY RUN")
if warnings:
    wblock = "WARNINGS (check causal/fix wording before posting):\n" + "\n".join(f"- {w}" for w in warnings)
    parts.append(wblock)
parts.append(caption)
out_file.write_text("\n\n".join(parts) + "\n", encoding="utf-8")
PY

if ! send_carousel "$RENDER_OUT"; then
  # Snapshot the verified files before a later render can replace them.
  tmp=$(mktemp -d "$PENDING/.tmp.XXXXXXXX")
  cp "$RENDER_OUT"/{signal-message.txt,slide-*.png,carousel.pdf,verified.json,episode.json,slides.md,caption.txt,sources.md,shots.md,images.md} "$tmp/"
  mv "$tmp" "$PENDING/carousel-$TODAY"
  [ "$DRY_RUN" = 1 ] || echo "pending-signal" > "$STATUS_FILE"
  log "warning: Signal carousel queued for next run"
  exit 1
fi
log "Signal carousel sent successfully"
finish_delivery "$RENDER_OUT" "$TODAY"
