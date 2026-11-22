"""
LabourConnect cache benchmark: PostgreSQL (cache miss) vs Redis (cache hit)

Run:  python bench.py
Opt:  python bench.py --n 100 --url "http://localhost:8000/workers?skill=plumber"
"""
import argparse
import statistics
import subprocess
import sys
import time

import requests


BASE = "http://localhost:8000"

DEFAULT_URL = f"{BASE}/api/v1/workers/?skill=plumber&available_only=true&page=1&size=5"
REDIS_CONTAINER = "redis_cache"         
TOKEN = ""                              

LOGIN_USERNAME = ""
LOGIN_PASSWORD = ""



def flush_cache():
    """Clear Redis so the next request is a guaranteed cache miss."""
    r = subprocess.run(
        ["docker", "exec", REDIS_CONTAINER, "redis-cli", "FLUSHALL"],
        capture_output=True, text=True,
    )
    if r.returncode != 0:
        print("Could not flush Redis:", r.stderr.strip())
        print("Is Docker running, and is REDIS_CONTAINER correct? (check: docker ps)")
        sys.exit(1)


def get_token(session):
    """Log in through /api/v1/auth/login (form data) and return the access token."""
    resp = session.post(
        f"{BASE}/api/v1/auth/login",
        data={"username": LOGIN_USERNAME, "password": LOGIN_PASSWORD},
        timeout=10,
    )
    if resp.status_code != 200:
        print(f"Login failed ({resp.status_code}): {resp.text[:200]}")
        sys.exit(1)
    return resp.json()["access_token"]


def timed_get(session, url, headers):
    start = time.perf_counter()
    resp = session.get(url, headers=headers, timeout=10)
    ms = (time.perf_counter() - start) * 1000
    if resp.status_code != 200:
        print(f"Unexpected status {resp.status_code}: {resp.text[:200]}")
        print("Check the URL, and set TOKEN if the route needs login.")
        sys.exit(1)
    return ms


def summarize(name, xs):
    xs = sorted(xs)
    return {
        "name": name,
        "mean": statistics.mean(xs),
        "median": statistics.median(xs),
        "p95": xs[min(len(xs) - 1, int(0.95 * len(xs)))],
        "min": xs[0],
        "max": xs[-1],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default=DEFAULT_URL)
    ap.add_argument("--n", type=int, default=50, help="requests per phase")
    args = ap.parse_args()

    session = requests.Session()
    token = TOKEN
    if not token and LOGIN_USERNAME:
        try:
            token = get_token(session)
            print("Logged in, token received.")
        except requests.exceptions.ConnectionError:
            print("Cannot reach the API. Run: docker compose up -d")
            sys.exit(1)
    headers = {"Authorization": f"Bearer {token}"} if token else {}

    print(f"\nEndpoint : {args.url}")
    print(f"Requests : {args.n} per phase\n")

    try:
        timed_get(session, args.url, headers)   
    except requests.exceptions.ConnectionError:
        print("Cannot reach the API. Run: docker compose up -d")
        sys.exit(1)

    print("Phase 1: cache cleared before EVERY request (always hits PostgreSQL)...")
    cold = []
    for _ in range(args.n):
        flush_cache()
        cold.append(timed_get(session, args.url, headers))

    print("Phase 2: cache warm (served from Redis)...")
    flush_cache()
    timed_get(session, args.url, headers)      
    warm = [timed_get(session, args.url, headers) for _ in range(args.n)]

    c, w = summarize("PostgreSQL (miss)", cold), summarize("Redis (hit)", warm)

    print("\n" + "=" * 66)
    print(f"{'':20}{'mean':>9}{'median':>9}{'p95':>9}{'min':>9}{'max':>9}")
    for s in (c, w):
        print(f"{s['name']:20}{s['mean']:>8.2f} {s['median']:>8.2f} "
              f"{s['p95']:>8.2f} {s['min']:>8.2f} {s['max']:>8.2f}   (ms)")
    print("=" * 66)

    gain_mean = (c["mean"] - w["mean"]) / c["mean"] * 100
    gain_med = (c["median"] - w["median"]) / c["median"] * 100
    print(f"Improvement (mean)  : {gain_mean:.1f}%  ({c['mean'] / w['mean']:.1f}x faster)")
    print(f"Improvement (median): {gain_med:.1f}%  ({c['median'] / w['median']:.1f}x faster)")
    print(f"Saved per request   : {c['mean'] - w['mean']:.2f} ms (mean)\n")


if __name__ == "__main__":
    main()