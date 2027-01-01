import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import process from 'node:process'
import db from './db.js'

const app = express()
const port = Number(process.env.PORT || 3001)
const jwtSecret = process.env.JWT_SECRET || 'local-development-secret-change-before-deploying'

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '1mb' }))

const resources = {
  employees: { table: 'employees', fields: ['name','email','role','type','department','status','joined','phone','location','monthlySalary','currency'], required: ['name','email'] },
  departments: { table: 'departments', fields: ['name','description','lead'], required: ['name'] },
  teams: { table: 'teams', fields: ['title','description','departments','leadName','leadRole','leadInitials','icon','status','members','totalMembers'], json: ['departments','members'], required: ['title'] },
  attendance: { table: 'attendance', fields: ['employeeId','employeeName','date','status','checkIn','checkOut','notes'], required: ['employeeName','date'] },
  leaves: { table: 'leave_requests', fields: ['employeeId','employeeName','type','startDate','endDate','days','reason','status'], required: ['employeeName','startDate','endDate'] },
  announcements: { table: 'announcements', fields: ['title','summary','content','author','category','publishedAt'], required: ['title'] },
  holidays: { table: 'holidays', fields: ['name','date'], required: ['name','date'] },
}

function decodeRow(row, fields = []) {
  if (!row) return null
  const result = { ...row }
  for (const field of fields) {
    try { result[field] = JSON.parse(result[field] || '[]') } catch { result[field] = [] }
  }
  delete result.created_at
  return result
}
function pickFields(body, fields, json = []) {
  return Object.fromEntries(fields
    .filter((field) => body[field] !== undefined)
    .map((field) => [field, json.includes(field) ? JSON.stringify(body[field]) : body[field]]))
}
function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'Admin') return res.status(403).json({ error: 'Administrator access is required.' })
  next()
}

app.get('/api/health', (_req, res) => res.json({ ok: true, database: 'sqlite' }))
app.post('/api/auth/signup', asyncRoute(async (req, res) => {
  const { name, email, password } = req.body || {}
  if (!name?.trim() || !email?.trim() || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Name, email, and a password of at least 8 characters are required.' })
  }
  const id = randomUUID()
  try {
    db.prepare('INSERT INTO users (id,name,email,password_hash,role) VALUES (?,?,?,?,?)')
      .run(id, name.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10), 'Member')
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'An account with that email already exists.' })
    throw error
  }
  const user = { id, name: name.trim(), email: email.trim().toLowerCase(), role: 'Member' }
  res.status(201).json({ token: jwt.sign({ sub: id }, jwtSecret, { expiresIn: '7d' }), user })
}))
app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = req.body?.password
  const user = db.prepare('SELECT id,name,email,password_hash,role FROM users WHERE email = ?').get(email)
  if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' })
  }
  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role }
  res.json({ token: jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: '7d' }), user: safeUser })
}))

app.use('/api', (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  try {
    const payload = jwt.verify(token, jwtSecret)
    req.user = db.prepare('SELECT id,name,email,role FROM users WHERE id = ?').get(payload.sub)
    if (!req.user) return res.status(401).json({ error: 'Session is no longer valid.' })
    next()
  } catch {
    res.status(401).json({ error: 'Please sign in to continue.' })
  }
})

app.get('/api/auth/me', (req, res) => res.json({ user: req.user }))
app.get('/api/users', requireAdmin, (_req, res) => res.json(db.prepare('SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC').all()))
app.post('/api/users', requireAdmin, asyncRoute(async (req, res) => {
  const { name, email, password, role = 'Member' } = req.body || {}
  if (!name?.trim() || !email?.trim() || typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Name, email, and a password of at least 8 characters are required.' })
  const id = randomUUID()
  try { db.prepare('INSERT INTO users (id,name,email,password_hash,role) VALUES (?,?,?,?,?)').run(id,name.trim(),email.trim().toLowerCase(),await bcrypt.hash(password,10),role) }
  catch (error) { if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'An account with that email already exists.' }); throw error }
  res.status(201).json({ id, name: name.trim(), email: email.trim().toLowerCase(), role })
}))
app.delete('/api/users/:id', requireAdmin, (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot remove your own account.' })
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id)
  if (!result.changes) return res.status(404).json({ error: 'User not found.' })
  res.status(204).end()
})
app.patch('/api/auth/me', asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  if (!name) return res.status(400).json({ error: 'Name is required.' })
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id)
  res.json({ user: db.prepare('SELECT id,name,email,role FROM users WHERE id = ?').get(req.user.id) })
}))

app.get('/api/dashboard', (_req, res) => {
  syncEmployeeStatuses()
  const employeeCount = db.prepare("SELECT COUNT(*) AS count FROM employees WHERE status != 'Inactive'").get().count
  const departmentCount = db.prepare('SELECT COUNT(*) AS count FROM departments').get().count
  const pendingLeaves = db.prepare("SELECT COUNT(*) AS count FROM leave_requests WHERE status = 'Pending'").get().count
  const today = new Date().toISOString().slice(0, 10)
  const presentToday = db.prepare("SELECT COUNT(*) AS count FROM attendance WHERE date = ? AND status IN ('Present','Late')").get(today).count
  const announcements = db.prepare('SELECT * FROM announcements ORDER BY publishedAt DESC LIMIT 3').all()
  const holidays = db.prepare('SELECT * FROM holidays ORDER BY date LIMIT 5').all()
  const leaveToday = db.prepare("SELECT COUNT(*) AS count FROM leave_requests WHERE status = 'Approved' AND startDate <= ? AND endDate >= ?").get(today, today).count
  const absentToday = Math.max(0, employeeCount - presentToday - leaveToday)
  const attendanceRate = employeeCount ? Math.round(((presentToday || (employeeCount - absentToday)) / employeeCount) * 100) : 0
  res.json({ employeeCount, departmentCount, pendingLeaves, attendanceRate, absentToday, announcements, holidays })
})

app.get('/api/profile', (req, res) => {
  const employee = db.prepare('SELECT * FROM employees WHERE lower(email) = lower(?) OR lower(name) = lower(?)').get(req.user.email, req.user.name)
  res.json({ user: req.user, employee: employee || null })
})
app.patch('/api/profile', (req, res) => {
  const fields = ['name','role','department','phone','location']
  const updates = pickFields(req.body || {}, fields)
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No profile fields supplied.' })
  const existing = db.prepare('SELECT * FROM employees WHERE lower(email) = lower(?) OR lower(name) = lower(?)').get(req.user.email, req.user.name)
  if (!existing) {
    const employee = { ...req.user, ...updates, type: 'Full-time', status: 'Active', joined: new Date().toISOString().slice(0, 10), department: updates.department || '', phone: updates.phone || '', location: updates.location || '' }
    db.prepare(`INSERT INTO employees (id,name,email,role,type,department,status,joined,phone,location)
      VALUES (@id,@name,@email,@role,@type,@department,@status,@joined,@phone,@location)`)
      .run({ ...employee, id: randomUUID(), email: req.user.email })
    if (updates.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(updates.name, req.user.id)
    return res.json({ employee })
  }
  const columns = Object.keys(updates)
  db.prepare(`UPDATE employees SET ${columns.map((field) => `${field} = @${field}`).join(', ')} WHERE id = @id`)
    .run({ ...updates, id: existing.id })
  if (updates.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(updates.name, req.user.id)
  res.json({ employee: db.prepare('SELECT * FROM employees WHERE id = ?').get(existing.id) })
})

app.get('/api/settings', (_req, res) => {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'organization'").get()
  res.json(row ? JSON.parse(row.value) : {})
})
app.put('/api/settings', requireAdmin, (req, res) => {
  const allowed = ['name','timezone','legalName','contactEmail','website','headquarters','country','language','dateFormat','timeFormat','workingDays','startTime','endTime','unpaidBreak','leaveEmails','dailyAttendanceSummary']
  const settings = Object.fromEntries(allowed.filter((key) => req.body?.[key] !== undefined).map((key) => [key, typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key]]))
  const current = JSON.parse(db.prepare("SELECT value FROM settings WHERE key = 'organization'").get()?.value || '{}')
  const next = { ...current, ...settings }
  db.prepare("INSERT INTO settings (key,value) VALUES ('organization',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify(next))
  res.json(next)
})

for (const [resource, config] of Object.entries(resources)) {
  const fields = config.fields
  const json = config.json || []
  app.get(`/api/${resource}`, (req, res) => {
    if (['employees', 'leaves', 'attendance'].includes(resource)) syncEmployeeStatuses()
    const rows = db.prepare(`SELECT * FROM ${config.table} ORDER BY created_at DESC`).all()
    const search = String(req.query.search || '').trim().toLowerCase()
    const status = String(req.query.status || '')
    const department = String(req.query.department || '')
    const filtered = rows.filter((row) => {
      const matchesSearch = !search || fields.some((field) => String(row[field] ?? '').toLowerCase().includes(search))
      const matchesStatus = !status || row.status === status
      const rowDepartments = json.includes('departments') ? JSON.parse(row.departments || '[]') : []
      const matchesDepartment = !department || row.department === department || rowDepartments.includes(department)
      return matchesSearch && matchesStatus && matchesDepartment
    })
    res.json(filtered.map((row) => decodeRow(row, json)))
  })
  app.post(`/api/${resource}`, (req, res) => {
    const data = pickFields(req.body || {}, fields, json)
    const missing = config.required.filter((field) => !req.body?.[field] || (typeof req.body[field] === 'string' && !req.body[field].trim()))
    if (missing.length) return res.status(400).json({ error: `Required fields: ${missing.join(', ')}.` })
    const id = randomUUID()
    const columns = ['id', ...Object.keys(data)]
    const values = [id, ...Object.values(data)]
    try {
      db.prepare(`INSERT INTO ${config.table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`).run(...values)
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'A record with that unique value already exists.' })
      throw error
    }
    if (['leaves', 'attendance'].includes(resource)) syncEmployeeStatuses()
    res.status(201).json(decodeRow(db.prepare(`SELECT * FROM ${config.table} WHERE id = ?`).get(id), json))
  })
  app.get(`/api/${resource}/:id`, (req, res) => {
    const row = db.prepare(`SELECT * FROM ${config.table} WHERE id = ?`).get(req.params.id)
    if (!row) return res.status(404).json({ error: 'Record not found.' })
    res.json(decodeRow(row, json))
  })
  app.put(`/api/${resource}/:id`, (req, res) => {
    const data = pickFields(req.body || {}, fields, json)
    if (!Object.keys(data).length) return res.status(400).json({ error: 'No editable fields supplied.' })
    const previous = resource === 'departments' && data.name
      ? db.prepare('SELECT name FROM departments WHERE id = ?').get(req.params.id)
      : null
    const assignments = Object.keys(data).map((field) => `${field} = @${field}`).join(', ')
    const updateDepartment = db.transaction(() => {
      const result = db.prepare(`UPDATE ${config.table} SET ${assignments} WHERE id = @id`).run({ ...data, id: req.params.id })
      if (result.changes && previous && previous.name !== data.name) {
        db.prepare('UPDATE employees SET department = ? WHERE department = ?').run(data.name, previous.name)
      }
      return result
    })
    let result
    try {
      result = resource === 'departments' ? updateDepartment() : db.prepare(`UPDATE ${config.table} SET ${assignments} WHERE id = @id`).run({ ...data, id: req.params.id })
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'A record with that unique value already exists.' })
      throw error
    }
    if (!result.changes) return res.status(404).json({ error: 'Record not found.' })
    if (['leaves', 'attendance'].includes(resource)) syncEmployeeStatuses()
    res.json(decodeRow(db.prepare(`SELECT * FROM ${config.table} WHERE id = ?`).get(req.params.id), json))
  })
  app.delete(`/api/${resource}/:id`, (req, res) => {
    const deleteDepartment = db.transaction(() => {
      const department = db.prepare('SELECT name FROM departments WHERE id = ?').get(req.params.id)
      if (department) db.prepare('UPDATE employees SET department = ? WHERE department = ?').run('', department.name)
      return db.prepare(`DELETE FROM ${config.table} WHERE id = ?`).run(req.params.id)
    })
    const result = resource === 'departments' ? deleteDepartment() : db.prepare(`DELETE FROM ${config.table} WHERE id = ?`).run(req.params.id)
    if (!result.changes) return res.status(404).json({ error: 'Record not found.' })
    if (['leaves', 'attendance'].includes(resource)) syncEmployeeStatuses()
    res.status(204).end()
  })
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function syncEmployeeStatuses() {
  const today = localDateKey()
  const employees = db.prepare('SELECT id,name,status FROM employees').all()
  const approvedLeaves = db.prepare("SELECT employeeId,employeeName,startDate,endDate FROM leave_requests WHERE status = 'Approved'").all()

  const isActiveLeave = (employee) => approvedLeaves.some((leave) =>
    leave.startDate <= today && leave.endDate >= today &&
    (String(leave.employeeId) === String(employee.id) || leave.employeeName?.trim().toLowerCase() === employee.name?.trim().toLowerCase()),
  )

  const updateStatus = db.prepare('UPDATE employees SET status = ? WHERE id = ?')
  employees.forEach((employee) => {
    if (employee.status === 'Inactive') return
    updateStatus.run(isActiveLeave(employee) ? 'On leave' : 'Active', employee.id)
  })
}

app.use((error, _req, res, next) => {
  console.error(error)
  if (res.headersSent) return next(error)
  res.status(500).json({ error: 'An unexpected server error occurred.' })
})

app.listen(port, () => console.log(`Organization API listening on http://localhost:${port}`))
