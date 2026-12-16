def parse_col(text):
    """Tệp COL xác định đồ thị, không thể suy ra số sinh viên chung từ một cạnh."""
    total = expected = None
    edges = set()
    for i,line in enumerate(text.splitlines(),1):
        fields = line.split()
        if not fields or fields[0] == "c":
            continue
        if len(fields) == 4 and fields[0]=="p" and fields[1] in ("edge","col") and total is None:
            total, expected = map(int, fields[2:])
            if total<=0 or expected<0:
                raise ValueError("Số đỉnh hoặc số cạnh không hợp lệ.")
        elif len(fields)==3 and fields[0]=="e" and total:
            a,b=sorted(map(int, fields[1:]))
            if not 1<=a<b<=total or (a,b) in edges:
                raise ValueError(f"COL dòng {i} có cạnh lặp, cạnh tự khép hoặc sai chỉ số.")
            edges.add((a,b))
        else:
            raise ValueError(f"COL dòng {i} sai định dạng.")
    if len(edges) != expected:
        raise ValueError("Thiếu khai báo hoặc số cạnh không khớp.")
    return dict(vertices=total, edges=[list(pair) for pair in sorted(edges)])
