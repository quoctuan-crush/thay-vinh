// Set WEB_URL to an isolated ExamDesk server with the RL model ready.
// Each run creates a new semester, two rooms and three schedule batches.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { readFile } = require('node:fs/promises')
const { existsSync } = require('node:fs')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')
const host = process.env.WEB_URL
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const semesterId = 'INTAKE-' + randomUUID().slice(0, 8)
const desktop = { width: 1280, height: 800 }
const mobile = { width: 375, height: 740 }
const file = (name, raw) => ({
  name,
  mimeType: name.endsWith('.csv') ? 'text/csv' : 'text/plain',
  buffer: Buffer.from(raw),
})

async function e2e() {
  assert.ok(
    host && (process.env.GITHUB_ACTIONS === 'true' || new URL(host).port !== '3000'),
    'Đặt WEB_URL trỏ đến máy chủ kiểm thử riêng.',
  )
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  })
  const page = await browser.newPage({ viewport: desktop, reducedMotion: 'reduce' })
  const errors = []
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) console.log('HTTP', r.status(), r.url())
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const field = (name) => page.locator('.course-form [name="' + name + '"]')
  const input = page.locator('#catalog-import input[type=file]')
  const alert = page.getByRole('alert')
  async function check(label) {
    for (const viewport of [mobile, desktop]) {
      await page.setViewportSize(viewport)
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(resolve))
        return document.documentElement.scrollWidth - innerWidth
      })
      assert.ok(overflow <= 0, label + ' overflow ' + viewport.width + 'px by ' + overflow + 'px')
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(await alert.allTextContents(), [])
    console.log('PASS', label)
  }
  async function post(action, path, status) {
    const [response] = await Promise.all([
      page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith(path)),
      click(action),
    ])
    assert.equal(response.status(), status, await response.text())
    return { sent: response.request().postDataJSON(), data: (await response.json()).data }
  }
  async function begin(source) {
    await click('Xếp lịch')
    await button(source).waitFor()
    await check('Chọn nguồn dữ liệu')
    await click(source)
  }
  async function saveAndRun(expected, conflicts, enableRl) {
    await check('Xem lại môn thi')
    const { sent, data } = await post(
      'Lưu và tiếp tục',
      '/semesters/' + semesterId + '/enrollments/import',
      200,
    )
    assert.equal(data.coursesCount, expected.length)
    assert.deepEqual(sent.enrollments, [])
    assert.deepEqual(
      sent.courses.map((c) => [c.courseId, c.name, c.enrolled, c.lecturer ?? '', c.durationMinutes ?? '']),
      expected,
    )
    const edges = sent.courses.flatMap((c) =>
      (c.conflictIds ?? []).map((id) => [c.courseId, id].sort().join('/')),
    )
    assert.deepEqual([...new Set(edges)].sort(), conflicts)
    await button('Tiếp tục chọn thuật toán').waitFor()
    await check('Kiểm tra ca và phòng')
    await click('Tiếp tục chọn thuật toán')
    const rl = button('Áp dụng RL')
    await rl.waitFor()
    assert.equal(await rl.getAttribute('aria-pressed'), 'false')
    if (enableRl) await rl.click()
    assert.equal(await rl.getAttribute('aria-pressed'), String(enableRl))
    assert.equal(await button('WP').getAttribute('aria-pressed'), 'true')
    await click('WP')
    assert.equal(await button('WP').getAttribute('aria-pressed'), 'false')
    await check('DSATUR · RL ' + (enableRl ? 'bật' : 'tắt'))
    const batch = await post('Bắt đầu xếp lịch', '/schedule-batches', 202)
    assert.equal(batch.sent.semesterId, semesterId)
    assert.equal(batch.sent.catalogVersion, data.catalogVersion)
    assert.equal(batch.sent.enableRl, enableRl)
    assert.deepEqual(batch.sent.algorithms, ['DSATUR'])
    assert.deepEqual(batch.sent.roomIds.sort(), ['A101', 'A102'])
    await page.locator('.run-row .open-run').first().click({ timeout: 65000 })
    const rows = page.locator('.exam-table button.line')
    await rows.first().waitFor()
    assert.equal(await rows.count(), expected.length)
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.export-course').click(),
    ])
    assert.equal(download.suggestedFilename(), 'schedule-by-course.csv')
    // These fixtures have no quoted fields or commas in the course and lecturer names.
    const [header, ...lines] = (await readFile(await download.path(), 'utf8')).trim().split(/\r?\n/)
    assert.equal(header, 'courseId,courseName,date,slotId,enrolled,rooms,capacity,lecturer,durationMinutes')
    assert.equal(lines.length, expected.length)
    const byCourse = new Map(lines.map((line) => line.split(',')).map((row) => [row[0], row]))
    for (const [id, name, enrolled, lecturer, duration] of expected) {
      const row = byCourse.get(id)
      assert.ok(row, 'Thiếu môn ' + id)
      assert.deepEqual([row[1], +row[4], row[7], row[8]], [name, enrolled, lecturer, String(duration)])
      assert.match(row[5], /A10[12]/)
    }
    // The two manual courses share a lecturer. Uploaded courses have explicit graph edges.
    for (const pair of conflicts.length ? conflicts : ['DB/WEB']) {
      const [a, b] = pair.split('/')
      assert.notEqual(byCourse.get(a)[3], byCourse.get(b)[3], pair + ' phải thi khác ca')
    }
    await check('Kết quả và CSV · ' + expected.map(([id]) => id).join(', '))
  }
  try {
    await page.goto(host)
    await click('+ Học kỳ mới')
    await page.locator('input[name="semesterId"]').fill(semesterId)
    await page.locator('input[name="name"]').fill('Kiểm thử ' + semesterId)
    await click('Lưu học kỳ')
    await page.getByRole('heading', { name: 'Kiểm thử ' + semesterId }).waitFor()
    for (const room of ['A101', 'A102']) {
      await click('Thêm phòng')
      await page.locator('input[name="roomId"]').fill(room)
      await click('Lưu phòng')
      await button('Sửa ' + room).waitFor()
    }

    await begin('Nhập từng môn')
    await field('courseId').fill('DB')
    await field('name').fill('Cơ sở dữ liệu')
    await field('enrolled').fill('24')
    await field('lecturer').fill('Trần Hà')
    await field('studentIds').fill('SV01')
    await click('Thêm môn')
    await alert.filter({ hasText: 'Cần đủ 24 mã' }).waitFor()
    assert.ok(await button('Lưu và tiếp tục').isDisabled())
    await field('studentIds').fill('')
    await click('Thêm môn')
    await button('Sửa DB').waitFor()
    await field('courseId').fill('DB')
    await field('name').fill('Lập trình Web')
    await field('enrolled').fill('18')
    await field('duration').fill('60')
    await field('lecturer').fill('Trần Hà')
    await click('Thêm môn')
    await alert.filter({ hasText: 'Mã môn DB đã có' }).waitFor()
    await field('courseId').fill('WEB')
    await click('Thêm môn')
    await button('Sửa WEB').waitFor()
    await saveAndRun(
      [
        ['DB', 'Cơ sở dữ liệu', 24, 'Trần Hà', 90],
        ['WEB', 'Lập trình Web', 18, 'Trần Hà', 60],
      ],
      [],
      true,
    )

    await begin('Tải tệp DIMACS / CSV')
    await input.setInputFiles(file('sai.col', 'p edge 2 1\ne 1 1'))
    await click('Xem trước dữ liệu')
    await alert.filter({ hasText: 'DIMACS · Dòng 2 · Một môn không thể xung đột với chính nó' }).waitFor()
    await input.setInputFiles(file('dung.col', 'p edge 2 1\ne 1 2'))
    await check('Tải lại DIMACS')
    await click('Xem trước dữ liệu')
    const size = page.getByLabel('Sĩ số chung cho 2 môn còn thiếu')
    await size.waitFor()
    assert.ok(await button('Lưu và tiếp tục').isDisabled())
    await check('Bổ sung sĩ số')
    await size.fill('20')
    await click('Áp dụng')
    await click('Sửa M2')
    await field('courseId').fill('NET')
    await field('name').fill('Mạng máy tính')
    await field('enrolled').fill('22')
    await field('lecturer').fill('Vũ Huy')
    await field('duration').fill('75')
    await click('Cập nhật môn')
    await button('Sửa NET').waitFor()
    await saveAndRun(
      [
        ['M1', 'Môn 1', 20, '', ''],
        ['NET', 'Mạng máy tính', 22, 'Vũ Huy', 75],
      ],
      ['M1/NET'],
      false,
    )

    await begin('Tải tệp DIMACS / CSV')
    await input.setInputFiles([
      file(
        'mon-thi.csv',
        'ma_mon,ten_mon,so_sv,giang_vien,thoi_luong,dinh\nAI,Trí tuệ nhân tạo,12,Lê An,90,2\nMATH,Toán,25,Phạm Vân,60,1\nOS,Hệ điều hành,30,Ngô Tú,75,3',
      ),
      file('xung-dot.dimacs', 'p edge 3 2\ne 1 2\ne 1 3'),
    ])
    await check('Ghép CSV và DIMACS')
    await click('Xem trước dữ liệu')
    await button('Sửa MATH').waitFor()
    await saveAndRun(
      [
        ['AI', 'Trí tuệ nhân tạo', 12, 'Lê An', 90],
        ['MATH', 'Toán', 25, 'Phạm Vân', 60],
        ['OS', 'Hệ điều hành', 30, 'Ngô Tú', 75],
      ],
      ['AI/MATH', 'MATH/OS'],
      false,
    )
  } catch (error) {
    console.error(
      'Test semester',
      semesterId,
      errors,
      (await page.locator('body').innerText()).slice(-1000),
    )
    throw error
  } finally {
    await browser.close()
  }
}
e2e().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
