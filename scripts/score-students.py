"""Score paired attempts in evaluation/student-pilot.csv using only anonymous IDs."""
import csv
import json
import statistics
import sys

def flag(value):
    if value not in ("0", "1"):
        raise ValueError("Use 0 or 1 for binary fields")
    return int(value)

def summarize(rows):
    pairs = {}
    for row in rows:
        pid = row["participant_id"].strip()
        group = pairs.setdefault(pid, {})
        condition = flag(row["with_inkscope"])
        if not pid or condition in group or row["attempt"] not in ("1", "2"):
            raise ValueError("Expected one attempt per condition and an anonymous participant ID")
        if group:
            other = group[1 - condition]
            if any(other[k] == row[k] for k in ("attempt", "contract_id")) or other["sequence"] != row["sequence"]:
                raise ValueError("Each pair needs two different attempts and contracts in one sequence")
        if not row["contract_id"].strip() or not row["sequence"].strip():
            raise ValueError("Missing contract or sequence")
        if flag(row["completed"]):
            seconds = float(row["duration_seconds"])
            if not 0 < seconds < float("inf"):
                raise ValueError("Duration must be positive and finite")
            row["seconds"] = seconds
            row["score"] = sum(flag(row[k]) for k in ("cost_identified", "amount_correct", "clause_correct"))
        group[condition] = row
    complete = [g for g in pairs.values() if len(g) == 2 and all("score" in r for r in g.values())]
    result = {"paired": len(complete), "incomplete_participants": len(pairs) - len(complete)}
    if not complete:
        return result
    for i, name in enumerate(("without", "with")):
        result[name] = {
            "all_three_correct": sum(g[i]["score"] == 3 for g in complete),
            "accuracy": sum(g[i]["score"] for g in complete) / (3 * len(complete)),
            "median_seconds": statistics.median(g[i]["seconds"] for g in complete),
        }
    delta = [g[1]["score"] - g[0]["score"] for g in complete]
    result.update(improved=sum(d > 0 for d in delta), unchanged=delta.count(0), worse=sum(d < 0 for d in delta))
    return result

if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as source:
        print(json.dumps(summarize(csv.DictReader(source)), indent=2))
