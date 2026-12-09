#!/usr/bin/env python3
"""Send one Signal message (with optional PNG/PDF attachments) via signal-cli JSON-RPC.

Uses the running `signal` Docker container's /api/v1/rpc endpoint without
editing ~/workspace/email-scoreboard/scripts/signal_alert.sh.
Never prints phone numbers, account IDs, or .env values.
"""
import argparse
import base64
import json
import mimetypes
import os
import pathlib
import re
import subprocess
import sys


def env_get(key: str, env_file: pathlib.Path) -> str:
    val = os.environ.get(key, "")
    if val:
        return val
    if env_file.is_file():
        for line in env_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            m = re.match(rf"^(?:export\s+)?{re.escape(key)}=(.*)$", line.strip())
            if m:
                val = m.group(1).strip().strip('"').strip("'")
    return val


def rpc(container: str, payload: dict, timeout_sec: int = 120) -> dict:
    raw = json.dumps(payload).encode("utf-8")
    cmd = [
        "docker", "exec", "-i", container,
        "curl", "-sS", "-m", str(max(20, timeout_sec - 10)),
        "-H", "Content-Type: application/json",
        "--data-binary", "@-",
        "http://127.0.0.1:8080/api/v1/rpc",
    ]
    proc = subprocess.run(cmd, input=raw, capture_output=True, timeout=timeout_sec)
    if proc.returncode != 0:
        err = re.sub(r"\+?\d{7,}", "<number>", proc.stderr.decode("utf-8", "ignore"))
        raise RuntimeError(f"signal container rpc failed (rc={proc.returncode}): {err.strip()[:200]}")
    try:
        return json.loads(proc.stdout.decode("utf-8"))
    except ValueError as e:
        raise RuntimeError(f"signal rpc returned unreadable JSON: {e}") from e


def encode_attachment(path: pathlib.Path) -> str:
    mime, _ = mimetypes.guess_type(path.name)
    if not mime:
        mime = "application/pdf" if path.suffix.lower() == ".pdf" else "image/png"
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};filename={path.name};base64,{b64}"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--message", default="")
    ap.add_argument("--message-file", default="")
    ap.add_argument("--attach", action="append", default=[])
    ap.add_argument("--env-file", default="/home/andrew/workspace/email-scoreboard/.env")
    ap.add_argument("--container", default=os.environ.get("SIGNAL_CONTAINER", "signal"))
    args = ap.parse_args()

    msg = args.message
    if args.message_file:
        msg = pathlib.Path(args.message_file).read_text(encoding="utf-8")
    if not msg.strip():
        sys.stderr.write("signal send: empty message\n")
        return 1

    to = env_get("SIGNAL_ALERT_TO", pathlib.Path(args.env_file))
    if not to:
        sys.stderr.write("signal send: SIGNAL_ALERT_TO not set\n")
        return 1

    accts_resp = rpc(args.container, {"jsonrpc": "2.0", "method": "listAccounts", "id": 1}, timeout_sec=30)
    accts = [a["number"] for a in (accts_resp.get("result") or []) if "number" in a]
    if len(accts) != 1:
        sys.stderr.write(f"signal send: expected 1 linked account, found {len(accts)}\n")
        return 1

    params = {"account": accts[0], "message": msg}
    if to.startswith("group:"):
        params["groupId"] = to[len("group:"):]
    else:
        params["recipient"] = [to]

    if args.attach:
        attachments = []
        for a in args.attach:
            p = pathlib.Path(a)
            if not p.is_file():
                sys.stderr.write(f"signal send: missing attachment {p}\n")
                return 1
            attachments.append(encode_attachment(p))
        params["attachments"] = attachments

    resp = rpc(args.container, {"jsonrpc": "2.0", "method": "send", "id": 2, "params": params}, timeout_sec=180)
    if "error" in resp:
        emsg = re.sub(r"\+?\d{7,}", "<number>", str(resp["error"].get("message", "error")))
        sys.stderr.write(f"signal send: {emsg[:200]}\n")
        return 1
    for r in (resp.get("result") or {}).get("results") or []:
        if r.get("type") not in (None, "SUCCESS"):
            sys.stderr.write(f"signal send: recipient result {r.get('type')}\n")
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
