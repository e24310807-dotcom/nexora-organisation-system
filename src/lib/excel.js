import XLSX from 'xlsx-js-style'

const title = (filename) => filename
  .replace(/[-_]/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase())

const border = {
  top: { style: 'thin', color: { rgb: 'DEE3EF' } },
  bottom: { style: 'thin', color: { rgb: 'DEE3EF' } },
  left: { style: 'thin', color: { rgb: 'DEE3EF' } },
  right: { style: 'thin', color: { rgb: 'DEE3EF' } },
}

const fill = (rgb) => ({ patternType: 'solid', fgColor: { rgb } })

export function downloadExcel(filename, rows) {
  const safeRows = rows.map((row) => row.map((value) => String(value ?? '').replace(/[\t\r\n]+/g, ' ').trim()))
  const columnCount = Math.max(...safeRows.map((row) => row.length), 1)
  const sheet = XLSX.utils.aoa_to_sheet(safeRows)

  // Identify the real column header row and keep it visible while scrolling.
  let headerRow = 0
  for (let index = 0; index < safeRows.length; index += 1) {
    const labels = safeRows[index].map((value) => value.toLowerCase())
    if (labels.some((value) => /employee|name|payroll|department|leave type|status|date/.test(value))) {
      headerRow = index
      break
    }
  }

  if (headerRow === 0) {
    XLSX.utils.sheet_add_aoa(sheet, [[title(filename)]], { origin: 'A1' })
    XLSX.utils.sheet_add_aoa(sheet, [['Generated', new Date().toLocaleString()]], { origin: `A2` })
    XLSX.utils.sheet_add_aoa(sheet, [[]], { origin: 'A3' })
    XLSX.utils.sheet_add_aoa(sheet, safeRows, { origin: `A${headerRow + 4}` })
    headerRow += 3
  }

  const lastRow = XLSX.utils.decode_range(sheet['!ref']).e.r
  const lastColumn = XLSX.utils.decode_range(sheet['!ref']).e.c

  // Brand title and metadata when the report has room for a report banner.
  if (headerRow >= 3) {
    sheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn }}]
  }

  for (let row = 0; row <= lastRow; row += 1) {
    for (let col = 0; col <= lastColumn; col += 1) {
      const address = XLSX.utils.encode_col(col) + (row + 1)
      const cell = sheet[address] || { t: 's', v: '' }
      let style

      if (row === 0 && headerRow >= 3) {
        style = { font: { name: 'Aptos Display', sz: 16, bold: true, color: { rgb: 'FFFFFF' } }, fill: fill('5146D8'), alignment: { vertical: 'center', horizontal: 'left' }, border }
      } else if (row === 1 && headerRow >= 3) {
        style = { font: { name: 'Aptos', sz: 9, bold: true, color: { rgb: '5146D8' } }, fill: fill('F1F0FF'), alignment: { vertical: 'center' }, border }
      } else if (row === headerRow) {
        style = { font: { name: 'Aptos', sz: 9, bold: true, color: { rgb: 'FFFFFF' } }, fill: fill('34415D'), alignment: { vertical: 'center', horizontal: 'center', wrapText: true }, border }
      } else {
        const status = String(cell.v ?? '').trim().toLowerCase()
        let statusFill = row % 2 ? 'F8FAFD' : 'FFFFFF'
        let statusColor = '293248'
        if (['present', 'approved', 'active'].includes(status)) { statusFill = 'E8F6EF'; statusColor = '18794E' }
        if (['late', 'pending', 'pending review'].includes(status)) { statusFill = 'FFF3D6'; statusColor = 'A56A00' }
        if (['absent', 'declined', 'rejected', 'inactive'].includes(status)) { statusFill = 'FDE8E7'; statusColor = 'B43B35' }
        if (['on leave', 'contract', 'part-time'].includes(status)) { statusFill = 'E9EDFF'; statusColor = '5146D8' }
        style = { font: { name: 'Aptos', sz: 10, color: { rgb: statusColor }, bold: ['present', 'approved', 'active', 'late', 'pending', 'pending review', 'absent', 'declined', 'rejected', 'inactive', 'on leave'].includes(status) }, fill: fill(statusFill), alignment: { vertical: 'center', horizontal: col === 0 ? 'left' : 'center', wrapText: true }, border }
      }
      sheet[address] = { ...cell, s: style }
    }
  }

  sheet['!cols'] = Array.from({ length: columnCount }, (_, col) => {
    const longest = Math.max(...safeRows.map((row) => (String(row[col] ?? '').replace(/[\t\r\n]+/g, ' ').trim() || '').length), 10)
    const heading = String(safeRows[headerRow]?.[col] ?? '').replace(/[\t\r\n]+/g, ' ').trim()
    return { wch: Math.min(42, Math.max(12, longest + 2, heading.length + 2)) }
  })
  sheet['!rows'] = Array.from({ length: lastRow + 1 }, (_, row) => ({ hpt: row === 0 && headerRow >= 3 ? 34 : row === headerRow ? 28 : 24 }))
  sheet['!views'] = [{ showGridLines: false, freeze: { ySplit: headerRow + 1, topLeftCell: XLSX.utils.encode_col(0) + (headerRow + 2), state: 'frozen' } }]
  sheet['!autofilter'] = { ref: `A${headerRow + 1}:${XLSX.utils.encode_col(lastColumn)}${lastRow + 1}` }

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, title(filename).slice(0, 31) || 'Report')
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}
