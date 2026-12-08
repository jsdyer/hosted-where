"""Collect only explicitly listed public domains. Retain dated DNS observations."""
import concurrent.futures
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
TYPES = {"A": 1, "AAAA": 28, "CNAME": 5, "MX": 15, "NS": 2}
LIMIT = 36

def query(domain, kind):
    try:
        url = "https://dns.google/resolve?" + urlencode({"name": domain, "type": kind})
        with urlopen(Request(url, headers={"User-Agent": "CoolCode Hosted Where monthly DNS observations"}), timeout=12) as response:
            data = json.load(response)
        code = data.get("Status")
        if code == 3:
            return {"status": "NXDOMAIN", "answers": []}
        if code != 0:
            raise ValueError("DNS response status")
        answers = sorted({r["data"].strip().lower() for r in data.get("Answer", []) if r["type"] == TYPES[kind] and isinstance(r.get("data"), str)})
        return {"status": "ok" if answers else "NODATA", "answers": answers}
    except Exception:
        return {"status": "unavailable", "answers": []}

def record(entry, today, records):
    failed = [kind for kind, r in records.items() if r["status"] == "unavailable"]
    entry["last_attempt"] = today
    entry["failed_types"] = failed
    good = {kind: r for kind, r in records.items() if r["status"] != "unavailable"}
    if good:
        history = {o["date"]: o for o in entry.get("observations", [])}
        # A same-day retry must not discard record types collected successfully earlier.
        merged = {**history.get(today, {}).get("records", {}), **good}
        history[today] = {"date": today, "records": merged}
        entry["observations"] = sorted(history.values(), key=lambda o: o["date"])[-LIMIT:]
    return entry

def main():
    path = ROOT / "web/network-history.json"
    data = json.loads(path.read_text())
    if "--initial-only" in sys.argv and data.get("last_attempt"):
        print("Initial DNS observation already attempted; monthly schedule handles later observations")
        return
    today = datetime.now(timezone.utc).date().isoformat()
    domains = sorted({r["network_domain"] for r in json.loads((ROOT / "sources/services.json").read_text()) if r.get("network_domain")})
    results = {d: {} for d in domains}
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(query, d, k): (d, k) for d in domains for k in TYPES}
        for f in concurrent.futures.as_completed(futures):
            d, k = futures[f]
            results[d][k] = f.result()
    for d, records in results.items():
        entry = data["domains"].setdefault(d, {"observations": []})
        record(entry, today, {k: records[k] for k in TYPES})
    data["last_attempt"] = today
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    temp.replace(path)
    failed = sum(len(data["domains"][d]["failed_types"]) for d in domains)
    print(f"Observed {len(domains)} public domains; {failed} failed type queries (previous observations retained)")

if __name__ == "__main__":
    main()
