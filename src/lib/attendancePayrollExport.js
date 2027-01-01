import XLSX from 'xlsx-js-style'

const dateKey = (year, monthIndex, day) => `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
const parseTime = (time = '') => {
  const match = String(time).trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i)
  if (!match) return null
  let hour = Number(match[1])
  if (match[3]?.toUpperCase() === 'PM' && hour !== 12) hour += 12
  if (match[3]?.toUpperCase() === 'AM' && hour === 12) hour = 0
  return hour * 60 + Number(match[2])
}
const hoursWorked = (record) => {
  const start = parseTime(record?.checkIn)
  const end = parseTime(record?.checkOut)
  if (start == null || end == null || end < start) return ''
  return Math.round(Math.max(0, end - start - 30) / 60 * 100) / 100
}
const recordFor = (attendance, employee, date) => attendance.find((record) =>
  record.date?.slice(0, 10) === date && (String(record.employeeId) === String(employee.id) || record.employeeName === employee.name),
)
const leaveFor = (leaves, employee, date) => leaves.find((leave) =>
  leave.status === 'Approved' && leave.type !== 'Unpaid leave' &&
  (String(leave.employeeId) === String(employee.id) || leave.employeeName === employee.name) &&
  leave.startDate <= date && leave.endDate >= date,
)
const statusCode = (record, leave) => {
  if (record?.status === 'Present') return 'P'
  if (record?.status === 'Late') return 'Late'
  if (record?.status === 'Absent') return 'A'
  if (record?.status === 'On leave' || leave) return 'L'
  return ''
}
const dateDisplay = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
const safeFilename = (value) => String(value).normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
const column = (index) => XLSX.utils.encode_col(index)

function monthDates(monthValue) {
  const [yearText, monthText] = monthValue.split('-')
  const year = Number(yearText)
  const monthIndex = Number(monthText) - 1
  const totalDays = new Date(year, monthIndex + 1, 0).getDate()
  return Array.from({ length: totalDays }, (_, index) => dateKey(year, monthIndex, index + 1))
}
function setFormula(sheet, address, formula, value, format = '#,##0.00') {
  sheet[address] = { t: 'n', f: formula, v: value, z: format }
}

const border = {
  top: { style: 'thin', color: { rgb: 'E3E8F2' } },
  bottom: { style: 'thin', color: { rgb: 'E3E8F2' } },
  left: { style: 'thin', color: { rgb: 'E3E8F2' } },
  right: { style: 'thin', color: { rgb: 'E3E8F2' } },
}
function paint(sheet, address, style) {
  const cell = sheet[address] || { t: 's', v: '' }
  sheet[address] = { ...cell, s: { ...(cell.s || {}), ...style } }
}
function formatReportSheet(sheet, { lastRow, lastColumn, headerRow = 4, groupedColumns = [], statusColumns = [], ratesRow = 1 }) {
  const fill = (rgb) => ({ patternType: 'solid', fgColor: { rgb } })
  const baseStyle = { font: { name: 'Aptos', sz: 10, color: { rgb: '293248' } }, alignment: { vertical: 'center' }, border }
  for (let row = 0; row <= lastRow; row += 1) {
    for (let col = 0; col <= lastColumn; col += 1) {
      const address = `${column(col)}${row + 1}`
      const cell = sheet[address] || { t: 's', v: '' }
      let style = baseStyle
      if (row === 0) style = { font: { name: 'Aptos Display', sz: 16, bold: true, color: { rgb: 'FFFFFF' } }, fill: fill('5146D8'), alignment: { vertical: 'center', horizontal: 'left' }, border }
      else if (row === ratesRow) style = { font: { name: 'Aptos', sz: 9, bold: true, color: { rgb: '5146D8' } }, fill: fill('F1F0FF'), alignment: { vertical: 'center', horizontal: 'center', wrapText: true }, border }
      else if (row === 2) style = { font: { name: 'Aptos', sz: 9, italic: true, color: { rgb: '806326' } }, fill: fill('FFF7E5'), alignment: { vertical: 'center', wrapText: true }, border }
      else if (row === headerRow) style = { font: { name: 'Aptos', sz: 9, bold: true, color: { rgb: 'FFFFFF' } }, fill: fill('34415D'), alignment: { vertical: 'center', horizontal: 'center', wrapText: true }, border }
      else if (row > headerRow) style = { ...baseStyle, fill: fill(row % 2 ? 'F8FAFD' : 'FFFFFF'), alignment: { vertical: 'center', horizontal: col === 0 || col === 1 ? 'left' : 'center', wrapText: false } }
      if (row > headerRow) {
        const group = groupedColumns.find((item) => col >= item.start && col <= item.end)
        if (group) style = { ...style, fill: fill(row % 2 ? group.alternate : group.color) }
      }
      sheet[address] = { ...cell, s: style }
    }
  }
  statusColumns.forEach((col) => {
    for (let row = headerRow + 1; row <= lastRow; row += 1) {
      const address = `${column(col)}${row + 1}`
      const cell = sheet[address]
      if (!cell?.v) continue
      const colors = { P: ['E8F6EF', '18794E'], Late: ['FFF3D6', 'A56A00'], A: ['FDE8E7', 'B43B35'], L: ['E9EDFF', '5146D8'] }
      const [background, foreground] = colors[cell.v] || ['F2F4F8', '647087']
      paint(sheet, address, { fill: fill(background), font: { name: 'Aptos', sz: 9, bold: true, color: { rgb: foreground } }, alignment: { horizontal: 'center', vertical: 'center' } })
    }
  })
  if (sheet['!merges']) sheet['!merges'] = sheet['!merges'].filter((merge) => merge.s.r !== 0 && merge.s.r !== 2)
  else sheet['!merges'] = []
  sheet['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn } })
  sheet['!merges'].push({ s: { r: 2, c: 0 }, e: { r: 2, c: lastColumn } })
  sheet['!rows'] = [
    { hpt: 31 }, { hpt: 24 }, { hpt: 30 }, { hpt: 9 }, { hpt: 34 },
    ...Array.from({ length: Math.max(0, lastRow - headerRow) }, () => ({ hpt: 23 })),
  ]
  sheet['!views'] = [{ showGridLines: false }]
}

export function downloadAttendancePayrollWorkbook({ employees, attendance, leaves, month, rates, employeeId = null }) {
  const dates = monthDates(month)
  const people = employeeId == null ? employees : employees.filter((employee) => String(employee.id) === String(employeeId))
  if (!people.length) throw new Error('No matching employee record was found for this report.')
  const monthName = new Date(`${month}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const currencyFormat = '#,##0.00'
  const summaryRows = [
    [`Attendance & Payroll Summary — ${monthName}`],
    ['PF rate', rates.pf / 100, 'ESI rate', rates.esi / 100, 'ESI salary threshold', rates.esiLimit, 'Income tax estimate', rates.tax / 100],
    ['Estimate only: gross is prorated by recorded paid days. Configure rates and confirm statutory rules before paying employees.'],
    [],
    ['Department', 'Employee', ...dates.map(dateDisplay), 'Recorded days', 'Paid days', 'Fixed Salary', 'Gross Salary', 'PF', 'ESI', 'Tax', 'T. Ded', 'Payroll'],
  ]
  const payrollRows = [
    [`Payroll Summary — ${monthName}`],
    ['PF rate', rates.pf / 100, 'ESI rate', rates.esi / 100, 'ESI salary threshold', rates.esiLimit, 'Income tax estimate', rates.tax / 100],
    ['Estimate only: formulas are examples, not tax or statutory payroll advice. Review applicable rules with a qualified payroll professional.'],
    [],
    ['Employee', 'Department', 'Currency', 'Monthly Salary', 'Recorded Days', 'Paid Days', 'Gross Salary', 'PF', 'ESI', 'Tax', 'Total Deduction', 'Net Payroll'],
  ]
  const detailRows = [
    [`Daily Attendance & Hours — ${monthName}`],
    ['Monthly detail', monthName],
    ['Hours exclude a 30-minute unpaid break. P = present, Late = late arrival, A = absent, L = paid leave.'],
    [],
    ['Employee', 'Department', 'Date', 'In', 'Out', 'T HRS', 'Status'],
  ]
  const computed = []

  people.forEach((employee) => {
    const codes = dates.map((date) => {
      const record = recordFor(attendance, employee, date)
      const leave = leaveFor(leaves, employee, date)
      const code = statusCode(record, leave)
      if (record) detailRows.push([employee.name, employee.department || '', date, record.checkIn || '', record.checkOut || '', hoursWorked(record), code])
      else if (leave) detailRows.push([employee.name, employee.department || '', date, '', '', '', code])
      return code
    })
    const recordedDays = codes.filter(Boolean).length
    const paidDays = codes.filter((code) => ['P', 'Late', 'L'].includes(code)).length
    const fixedSalary = Math.max(0, Number(employee.monthlySalary) || 0)
    const gross = fixedSalary * paidDays / dates.length
    const pf = gross * rates.pf / 100
    const esi = fixedSalary <= rates.esiLimit ? gross * rates.esi / 100 : 0
    const tax = gross * rates.tax / 100
    const totalDeduction = pf + esi + tax
    const net = Math.max(0, gross - totalDeduction)
    summaryRows.push([employee.department || '', employee.name, ...codes, recordedDays, paidDays, fixedSalary, gross, pf, esi, tax, totalDeduction, net])
    payrollRows.push([employee.name, employee.department || '', employee.currency || 'INR', fixedSalary, recordedDays, paidDays, gross, pf, esi, tax, totalDeduction, net])
    computed.push({ employee, recordedDays, paidDays, fixedSalary, gross, pf, esi, tax, totalDeduction, net })
  })

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows)
  const payrollSheet = XLSX.utils.aoa_to_sheet(payrollRows)
  const detailSheet = XLSX.utils.aoa_to_sheet(detailRows)
  const dataStartRow = 6 // Excel row; row 5 contains the column headings.
  const dayStartColumn = 2
  const dayEndColumn = dayStartColumn + dates.length - 1
  const summaryColumns = {
    recorded: dayEndColumn + 1,
    paid: dayEndColumn + 2,
    fixed: dayEndColumn + 3,
    gross: dayEndColumn + 4,
    pf: dayEndColumn + 5,
    esi: dayEndColumn + 6,
    tax: dayEndColumn + 7,
    total: dayEndColumn + 8,
    net: dayEndColumn + 9,
  }
  computed.forEach((item, index) => {
    const excelRow = dataStartRow + index
    const daysRange = `${column(dayStartColumn)}${excelRow}:${column(dayEndColumn)}${excelRow}`
    setFormula(summarySheet, `${column(summaryColumns.recorded)}${excelRow}`, `COUNTA(${daysRange})`, item.recordedDays, '0')
    setFormula(summarySheet, `${column(summaryColumns.paid)}${excelRow}`, `COUNTIF(${daysRange},"P")+COUNTIF(${daysRange},"Late")+COUNTIF(${daysRange},"L")`, item.paidDays, '0')
    summarySheet[`${column(summaryColumns.fixed)}${excelRow}`] = { t: 'n', v: item.fixedSalary, z: currencyFormat }
    setFormula(summarySheet, `${column(summaryColumns.gross)}${excelRow}`, `${column(summaryColumns.fixed)}${excelRow}*${column(summaryColumns.paid)}${excelRow}/${dates.length}`, item.gross)
    setFormula(summarySheet, `${column(summaryColumns.pf)}${excelRow}`, `${column(summaryColumns.gross)}${excelRow}*$B$2`, item.pf)
    setFormula(summarySheet, `${column(summaryColumns.esi)}${excelRow}`, `IF(${column(summaryColumns.fixed)}${excelRow}<=$F$2,${column(summaryColumns.gross)}${excelRow}*$D$2,0)`, item.esi)
    setFormula(summarySheet, `${column(summaryColumns.tax)}${excelRow}`, `${column(summaryColumns.gross)}${excelRow}*$H$2`, item.tax)
    setFormula(summarySheet, `${column(summaryColumns.total)}${excelRow}`, `SUM(${column(summaryColumns.pf)}${excelRow}:${column(summaryColumns.tax)}${excelRow})`, item.totalDeduction)
    setFormula(summarySheet, `${column(summaryColumns.net)}${excelRow}`, `MAX(0,${column(summaryColumns.gross)}${excelRow}-${column(summaryColumns.total)}${excelRow})`, item.net)

    const payrollRow = dataStartRow + index
    payrollSheet[`D${payrollRow}`] = { t: 'n', v: item.fixedSalary, z: currencyFormat }
    payrollSheet[`E${payrollRow}`] = { t: 'n', v: item.recordedDays, z: '0' }
    payrollSheet[`F${payrollRow}`] = { t: 'n', v: item.paidDays, z: '0' }
    setFormula(payrollSheet, `G${payrollRow}`, `D${payrollRow}*F${payrollRow}/${dates.length}`, item.gross)
    setFormula(payrollSheet, `H${payrollRow}`, `G${payrollRow}*$B$2`, item.pf)
    setFormula(payrollSheet, `I${payrollRow}`, `IF(D${payrollRow}<=$F$2,G${payrollRow}*$D$2,0)`, item.esi)
    setFormula(payrollSheet, `J${payrollRow}`, `G${payrollRow}*$H$2`, item.tax)
    setFormula(payrollSheet, `K${payrollRow}`, `SUM(H${payrollRow}:J${payrollRow})`, item.totalDeduction)
    setFormula(payrollSheet, `L${payrollRow}`, `MAX(0,G${payrollRow}-K${payrollRow})`, item.net)
  })

  const summaryEnd = summaryColumns.net
  summarySheet['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: summaryRows.length - 1, c: summaryEnd } })
  summarySheet['!cols'] = [{ wch: 18 }, { wch: 22 }, ...dates.map(() => ({ wch: 8 })), { wch: 13 }, { wch: 10 }, ...Array.from({ length: 7 }, () => ({ wch: 14 }))]
  payrollSheet['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 10 }, ...Array.from({ length: 8 }, () => ({ wch: 15 }))]
  detailSheet['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 12 }]
  summarySheet['!freeze'] = { xSplit: 2, ySplit: 5 }
  payrollSheet['!freeze'] = { xSplit: 2, ySplit: 5 }
  detailSheet['!freeze'] = { xSplit: 2, ySplit: 5 }
  detailSheet['!autofilter'] = { ref: `A5:G${detailRows.length}` }
  summarySheet['!autofilter'] = { ref: `A5:${column(summaryEnd)}${summaryRows.length}` }
  payrollSheet['!autofilter'] = { ref: `A5:L${payrollRows.length}` }

  const summaryGroups = [
    { start: summaryColumns.fixed, end: summaryColumns.fixed, color: 'EAF4EA', alternate: 'F2F8F1' },
    { start: summaryColumns.gross, end: summaryColumns.gross, color: 'DDF2E3', alternate: 'EAF7ED' },
    { start: summaryColumns.pf, end: summaryColumns.total, color: 'FFF0E5', alternate: 'FFF6EF' },
    { start: summaryColumns.net, end: summaryColumns.net, color: 'E8F3DE', alternate: 'F1F8EA' },
  ]
  const payrollGroups = [
    { start: 3, end: 3, color: 'EAF4EA', alternate: 'F2F8F1' },
    { start: 6, end: 6, color: 'DDF2E3', alternate: 'EAF7ED' },
    { start: 7, end: 10, color: 'FFF0E5', alternate: 'FFF6EF' },
    { start: 11, end: 11, color: 'E8F3DE', alternate: 'F1F8EA' },
  ]
  formatReportSheet(summarySheet, { lastRow: summaryRows.length - 1, lastColumn: summaryEnd, groupedColumns: summaryGroups, statusColumns: dates.map((_, index) => dayStartColumn + index) })
  formatReportSheet(payrollSheet, { lastRow: payrollRows.length - 1, lastColumn: 11, groupedColumns: payrollGroups })
  formatReportSheet(detailSheet, { lastRow: detailRows.length - 1, lastColumn: 6, statusColumns: [6] })
  ;[summarySheet, payrollSheet].forEach((sheet) => {
    ;['B2', 'D2', 'H2'].forEach((address) => {
      if (sheet[address]) sheet[address].z = '0.00%'
    })
    if (sheet.F2) sheet.F2.z = '#,##0.00'
  })

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Attendance Summary')
  XLSX.utils.book_append_sheet(workbook, payrollSheet, 'Payroll')
  XLSX.utils.book_append_sheet(workbook, detailSheet, 'Daily Hours')
  const filename = employeeId == null ? `attendance-payroll-${month}` : `attendance-${safeFilename(people[0].name)}-${month}`
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}
