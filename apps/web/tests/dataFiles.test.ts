import assert from 'node:assert/strict'
import test from 'node:test'
import { parseFiles, samples } from '../src/features/catalog/dataFiles.ts'

const slots = [{ slotId: 'C1' }, { slotId: 'C2' }]
const read = (csv?: string, dimacs?: string) => parseFiles({ csv, dimacs }, slots)

test('DIMACS không sinh đăng ký hoặc sĩ số giả, kể cả môn cô lập', () => {
  const result = read(undefined, '\uFEFFc ví dụ\r\np col 3 1\r\ne 2 1')
  assert.deepEqual(
    result.map((c) => [c.courseId, c.enrolled, c.studentIds, c.conflictIds]),
    [
      ['M1', 0, [], ['M2']],
      ['M2', 0, [], []],
      ['M3', 0, [], []],
    ],
  )
  assert.equal(read(undefined, 'p edge 1 0').length, 1)
})
test('Ghép theo số đỉnh thay vì thứ tự nếu CSV có cột dinh', () => {
  const result = read(
    'ma_mon,ten_mon,so_sv,giang_vien,dinh\nN,Ngoại ngữ,20,An,3\nT,Toán,31,Bình,1\nH,Hóa,26,Dũng,2',
    'p edge 3 1\ne 1 2',
  )
  assert.deepEqual(
    result.map((c) => c.conflictIds),
    [[], ['H'], []],
  )
})
test('Mẫu CSV và DIMACS ghép theo từng môn và giữ các thông tin chi tiết', () => {
  const byCourse = read(samples.courses, samples.dimacs)
  assert.deepEqual(
    byCourse.map((c) => c.enrolled),
    [25, 32],
  )
  assert.equal(byCourse[0].lecturer, 'Nguyễn Minh')
  assert.equal(byCourse[0].durationMinutes, 90)
  assert.deepEqual(byCourse[0].studentIds, [])
  assert.deepEqual(byCourse[0].allowedSlotIds, ['C1', 'C2'])
  assert.deepEqual(byCourse[0].conflictIds, ['WEB'])
  const byStudent = read(samples.enrollments, samples.dimacs)
  assert.deepEqual(
    byStudent.map((c) => c.enrolled),
    [3, 3],
  )
  assert.ok(byStudent.every((c) => c.studentIds.includes('SV02')))
  assert.deepEqual(byStudent[0].conflictIds, ['WEB'])
})
test('CSV cũ tiếng Việt và tiếng Anh, dấu chấm phẩy, dấu nháy và dữ liệu nhiều dòng', () => {
  const legacy = read('ma_sv,ma_mon,ten_mon\nS1,M1,"Toán, ""nâng cao"""\nS2,M1,"Toán, ""nâng cao"""')
  assert.equal(legacy[0].name, 'Toán, "nâng cao"')
  assert.equal(legacy[0].enrolled, 2)
  const extended = read('studentId;courseId;name;allowedSlotIds;requireLab\nSV01;WEB;"Web;\n2";C1;1')
  assert.equal(extended[0].name, 'Web;\n2')
  assert.deepEqual(extended[0].allowedSlotIds, ['C1'])
  assert.ok(extended[0].requireLab)
  const simple = read('ma_mon,ten_mon,so_sv,giang_vien\nLAW,Luật,45,An')
  assert.equal(simple[0].enrolled, 45)
})
test('Không lặp cạnh có sẵn trong CSV theo chiều ngược', () => {
  const r = read(
    'ma_mon,ten_mon,so_sv,giang_vien,mon_xung_dot\nA,Toán,23,An,\nB,Lý,22,Bình,A',
    samples.dimacs,
  )
  assert.deepEqual(
    r.map((x) => x.conflictIds),
    [[], ['A']],
  )
})
test('Nhiều lượt đăng ký được gom theo môn, chỉnh ca của một môn không ảnh hưởng môn khác', () => {
  const rows = Array.from({ length: 20_000 }, (_, i) => 'S' + i + ',M' + (i % 100) + ',Toán')
  const result = read('ma_sv,ma_mon,ten_mon\n' + rows.join('\n'))
  assert.equal(result.length, 100)
  assert.ok(result.every((c) => c.enrolled === 200 && c.studentIds.length === 200))
  result[0].allowedSlotIds.pop()
  assert.deepEqual(result[1].allowedSlotIds, ['C1', 'C2'])
})
test('Lỗi CSV chỉ ra đúng dòng, kể cả mã môn và đăng ký trùng', () => {
  const header = 'ma_mon,ten_mon,so_sv,giang_vien'
  for (const line of ['A,T,0,An', 'A,T,-1,An', 'A,T,1.2,An', 'A,,12,An', 'A,"T,12,An', 'A,T,20', ';']) {
    assert.throws(() => read(header + '\n' + line), /Dòng 2/)
  }
  assert.throws(() => read(header + '\nA,T,10,An\nA,T,11,Bình'), /Dòng 3.*Trùng mã/)
  assert.throws(() => read('ma_sv,ma_mon,ten_mon\nS1,M1,A\n\nS1,M1,A'), /Dòng 4.*Trùng đăng ký/)
  assert.throws(() => read('ma_sv,ma_mon,ten_mon\nS1,M1,A\nS2,M1,B'), /không thống nhất/)
  assert.throws(() => read(header + ',dinh\nA,T,10,An,1\nB,L,11,Bình,1'), /Dòng 3.*Đỉnh 1/)
  assert.throws(() => read(header + ',thoi_luong\nA,T,10,An,601'), /Thời lượng/)
  assert.throws(() => read(header + ',ca_cho_phep\nA,T,10,An,C9'), /Ca C9/)
  assert.throws(() => read(header + ',mon_xung_dot\nA,T,10,An,C9'), /Môn xung đột/)
  assert.throws(() => read('ma_sv,ma_mon,ten_mon,so_sv\nS1,M1,A,2'), /Sĩ số/)
})
test('Lỗi DIMACS chỉ rõ dòng sai, cạnh lặp, tự khép và số cạnh', () => {
  for (const row of ['e 0 1', 'e 2 2', 'e 2 4', 'e 1 a', 'e 1.5 2', 'e 1', 'p col 3 1']) {
    assert.throws(() => read(undefined, 'p edge 3 1\n' + row), /DIMACS · Dòng 2/)
  }
  assert.throws(() => read(undefined, 'p edge 3 2\ne 1 2\ne 2 1'), /Dòng 3.*Trùng cạnh/)
  assert.throws(() => read(undefined, 'p edge 3 2\ne 1 2'), /Khai báo 2 cạnh/)
  assert.throws(() => read(undefined, 'e 1 2'), /trước các cạnh/)
  assert.throws(() => read(samples.courses, 'p edge 4 0'), /4 đỉnh.*2 môn/)
  assert.throws(() => read(undefined, 'p col 10001 0'), /10.000/)
})
