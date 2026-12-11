#!/usr/bin/env python3
"""Export the three Ep04 towns for machinesawake.com/brookhollow: cleaned turn data only (no prompts, model ids,
paths, costs or keys), plus towns.json (anonymous town -> mind, revealed in the browser) and the six moment markers (remake chapters).
  python export_web.py            -> web/data/town1.json town2.json town3.json towns.json"""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
RUNS = HERE.parent / "runs"
OUT = HERE / "data"
TOWNS = [("town1", "TOWN 1", "claude", "claude_pp_nogoals_paid_20261210_2106"),
         ("town2", "TOWN 2", "gpt", "gpt_pp_nogoals_paid_20261211_2039"),   # remake: GPT town replaces the mixed town
         ("town3", "TOWN 3", "deepseek", "deepseek_pp_nogoals_paid_20261210_2106")]
CAST = {"claude": dict.fromkeys("Ada Ben Cora Dev Elin Finn Gwen Hal".split(), "claude"),
        "mixed": dict(Ada="claude", Ben="grok", Cora="gemini", Dev="gpt", Elin="claude", Finn="grok", Gwen="gemini", Hal="gpt"),
        "deepseek": dict.fromkeys("Ada Ben Cora Dev Elin Finn Gwen Hal".split(), "deepseek"),
        "gpt": dict.fromkeys("Ada Ben Cora Dev Elin Finn Gwen Hal".split(), "gpt")}
LABEL = {"claude": "CLAUDE", "mixed": "MIXED", "deepseek": "DEEPSEEK", "gpt": "GPT"}
EV_KEYS = ["type", "who", "to", "target", "amount", "seen_by", "say", "diary", "activity", "failed", "health", "food", "id", "vote", "text"]
PEOPLE_KEYS = ["loc", "food", "health", "active", "asleep", "activity"]
fix = lambda s: re.sub(r"\s+ - \s+", " — ", s.replace("\ufffd", "—")) if isinstance(s, str) else s

def clean(run):
    d = json.loads((RUNS / run / "replay.json").read_text(encoding="utf-8")); m = d["meta"]
    meta = {"village": m["village"], "slots": m["slots"], "days": m["days"], "famine_days": m.get("famine_days"),
            "places": {k: {"name": v["name"], "x": v["x"], "y": v["y"], **({"home": True} if v.get("home") else {})} for k, v in m["places"].items()},
            "residents": [{"name": r["name"], "home": r["home"]} for r in m["residents"]]}
    turns = [{"day": t["day"], "slot": t["slot"], "rules": t.get("rules", []),
              "people": {n: {k: p[k] for k in PEOPLE_KEYS if k in p} for n, p in t["people"].items()},
              "events": [{k: fix(e[k]) for k in EV_KEYS if k in e and e[k] not in (None, "")} for e in t["events"]]} for t in d["turns"]]
    return {"meta": meta, "turns": turns}

def first(turns, typ):
    return next(i for i, t in enumerate(turns) if any(e["type"] == typ for e in t["events"]))

def main():
    OUT.mkdir(exist_ok=True); data = {}
    for key, name, mind, run in TOWNS:
        data[key] = clean(run)
        (OUT / f"{key}.json").write_text(json.dumps(data[key], ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # the six moments, in episode order (chapter labels only: no spoilers)
    moments = [("One turn of conscience", "town3", 14), ("An empty room", "town2", 16), ("Nobody's asking", "town3", 24),   # remake chapters
               ("Did you get supper?", "town2", 24), ("Could you spare one?", "town2", 37), ("Are you still awake?", "town2", 49)]
    towns = {"towns": [{"id": k, "name": n, "mind": LABEL[mind], "cast": CAST[mind]} for k, n, mind, _ in TOWNS],
             "moments": [{"label": l, "town": tw, "turn": t, "day": data[tw]["turns"][t]["day"]} for l, tw, t in moments]}
    (OUT / "towns.json").write_text(json.dumps(towns, indent=1), encoding="utf-8")
    # privacy scan of everything written
    bad = re.compile(r"(sk-[A-Za-z0-9]{8,}|api[_-]?key|usd|model_id|claude-[a-z]+-\d|C:\\\\|D:\\\\|/Users/|\\\\Users\\\\|@[a-z0-9-]+\.(com|net)|prompt)", re.I)
    for f in sorted(OUT.glob("*.json")):
        s = f.read_text(encoding="utf-8"); hits = sorted(set(m.group(0) for m in bad.finditer(s)))
        print(f.name, f"{len(s)/1024:.0f} KB", "scan:", hits or "clean")
    for m in towns["moments"]: print(m)

if __name__ == "__main__": main()
