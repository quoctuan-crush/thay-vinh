"""Xuất lại hợp đồng từ chính các kiểu và tuyến của FastAPI."""
import argparse
import json

from run import ROOT
from scheduler_ai.main import app

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    path = ROOT / "packages" / "api-contracts" / "openapi" / "internal.json"
    spec = app.openapi()
    if args.check:
        if json.loads(path.read_text(encoding="utf-8")) != spec:
            raise SystemExit("Hợp đồng nội bộ chưa đồng bộ.")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(spec, ensure_ascii=False, indent=2, sort_keys=True)+"\n", encoding="utf-8", newline="\n")
