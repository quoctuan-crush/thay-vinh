"""Chuẩn hóa dữ liệu thử nghiệm để nhập trên giao diện hoặc kiểm tra đồ thị."""
import argparse
import csv
import json
from pathlib import Path

import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "packages/exam-core/src"))
from exam_core.parsers.dimacs import parse_col
from exam_core.parsers.stu_crs import parse_stu_crs


def read(path):
    return path.read_text(encoding="utf-8-sig")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stu", type=Path)
    parser.add_argument("--crs", type=Path)
    parser.add_argument("--col", type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    try:
        if args.col and not args.stu and not args.crs:
            graph = parse_col(read(args.col))
            with args.out.open("x",encoding="utf-8") as out:
                json.dump(graph, out, indent=2)
        elif args.stu and args.crs and not args.col:
            data = parse_stu_crs(read(args.stu),read(args.crs))
            with args.out.open("x",encoding="utf-8-sig",newline="") as out:
                writer = csv.writer(out)
                writer.writerow(["ma_sv","ma_mon","ten_mon","ca_cho_phep","phong_may"])
                for relation in data["enrollments"]:
                    cid=relation["courseId"]
                    writer.writerow([relation["studentId"],cid,"Môn "+cid,"",0])
        else:
            parser.error("Chọn cặp --stu và --crs hoặc chỉ --col.")
    except (ValueError,OSError) as err:
        parser.error(str(err))


if __name__=="__main__":
    main()
