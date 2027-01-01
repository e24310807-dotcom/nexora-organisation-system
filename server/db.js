import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = process.env.DB_DIR || path.join(here, 'data')
mkdirSync(dataDir, { recursive: true })

const db = new Database(process.env.DB_FILE || path.join(dataDir, 'organization.sqlite'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Admin',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS employees (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT '', type TEXT NOT NULL DEFAULT 'Full-time',
    department TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'Active',
    joined TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT NOT NULL DEFAULT '',
    lead TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    departments TEXT NOT NULL DEFAULT '[]', leadName TEXT NOT NULL DEFAULT '', leadRole TEXT NOT NULL DEFAULT 'Team lead',
    leadInitials TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT 'Rocket', status TEXT NOT NULL DEFAULT 'Active',
    members TEXT NOT NULL DEFAULT '[]', totalMembers INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY, employeeId TEXT NOT NULL DEFAULT '', employeeName TEXT NOT NULL,
    date TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Present', checkIn TEXT NOT NULL DEFAULT '',
    checkOut TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS leave_requests (
    id TEXT PRIMARY KEY, employeeId TEXT NOT NULL DEFAULT '', employeeName TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'Annual leave', startDate TEXT NOT NULL, endDate TEXT NOT NULL,
    days INTEGER NOT NULL DEFAULT 1, reason TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'Pending',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '',
    author TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT 'General', publishedAt TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS holidays (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, date TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY, value TEXT NOT NULL
  );
`)

// Kept separate from the CREATE statement so existing local workspaces gain
// payroll support without requiring a database reset.
const employeeColumns = db.prepare('PRAGMA table_info(employees)').all().map((column) => column.name)
if (!employeeColumns.includes('monthlySalary')) db.exec("ALTER TABLE employees ADD COLUMN monthlySalary REAL NOT NULL DEFAULT 0")
if (!employeeColumns.includes('currency')) db.exec("ALTER TABLE employees ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR'")

const counts = db.prepare(`
  SELECT (SELECT COUNT(*) FROM users) AS users,
         (SELECT COUNT(*) FROM employees) AS employees,
         (SELECT COUNT(*) FROM departments) AS departments
`).get()
if (counts.users === 0) {
  const seed = db.transaction(() => {
    db.prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(
      'demo-admin', 'Ethan Striker', 'admin@nexora.local', bcrypt.hashSync('Nexora123!', 10), 'Admin',
    )
    const addEmployee = db.prepare(`INSERT INTO employees
      (id,name,email,role,type,department,status,joined,phone,location) VALUES
      (@id,@name,@email,@role,@type,@department,@status,@joined,@phone,@location)`)
    const employees = [
      ['Alex Morgan','alex.morgan@nexora.com','Senior Software Engineer','Full-time','Engineering','Active','2023-01-15'],
      ['Amelia Brooks','amelia.brooks@nexora.com','Account Executive','Full-time','Sales','Active','2024-03-04'],
      ['Daniel Kim','daniel.kim@nexora.com','Support Specialist','Part-time','Support','Active','2024-08-12'],
      ['Emma Davis','emma.davis@nexora.com','Product Designer','Full-time','Design','On leave','2022-06-20'],
      ['Ethan Striker','ethan.striker@nexora.com','HR Manager','Full-time','HR','Active','2021-02-08'],
      ['James Wilson','james.wilson@nexora.com','Frontend Developer','Full-time','Engineering','Active','2023-10-29'],
      ['Liam Carter','liam.carter@nexora.com','Operations Coordinator','Contract','Operations','Inactive','2024-05-06'],
      ['Noah Williams','noah.williams@nexora.com','Financial Analyst','Full-time','Finance','Active','2022-11-14'],
      ['Olivia Chen','olivia.chen@nexora.com','Design Lead','Full-time','Design','Active','2021-09-18'],
      ['Sofia Patel','sofia.patel@nexora.com','Content Strategist','Part-time','Marketing','Active','2024-04-22'],
    ]
    employees.forEach((row, index) => addEmployee.run({
      id: `emp-${index + 1}`, name: row[0], email: row[1], role: row[2], type: row[3],
      department: row[4], status: row[5], joined: row[6], phone: '', location: 'Nexora HQ',
    }))

    const addDepartment = db.prepare('INSERT INTO departments (id,name,description,lead) VALUES (?,?,?,?)')
    const departments = [
      ['Engineering','Building reliable products, platforms and infrastructure.','Maya Thompson'],
      ['Design','Crafting intuitive experiences and a consistent brand.','Olivia Chen'],
      ['Marketing','Growing our audience through brand, content and campaigns.','Grace Mitchell'],
      ['HR','Supporting our people, culture and employee experience.','Ethan Striker'],
      ['Sales','Connecting customers with solutions and driving revenue.','Benjamin Reed'],
      ['Finance','Managing budgets, reporting and financial planning.','Noah Williams'],
      ['Operations','Making everyday work run smoothly.','Unassigned'],
      ['Support','Helping customers get the most from our products.','Unassigned'],
    ]
    departments.forEach((row, index) => addDepartment.run(`dept-${index + 1}`, ...row))

    const addTeam = db.prepare(`INSERT INTO teams
      (id,title,description,departments,leadName,leadRole,leadInitials,icon,status,members,totalMembers)
      VALUES (@id,@title,@description,@departments,@leadName,@leadRole,@leadInitials,@icon,@status,@members,@totalMembers)`)
    const teams = [
      ['product-launch','Product launch','Bring the next Nexora release to market with a coordinated customer experience.',['Engineering','Design','Marketing'],'Maya Thompson','MT','Rocket','Active'],
      ['customer-experience','Customer experience','Turn customer feedback into better onboarding, support and product improvements.',['Support','Sales','Engineering'],'Rachel Adams','RA','MessagesSquare','Active'],
      ['people-culture','People & culture','Build a welcoming workplace through recognition, wellbeing and shared rituals.',['HR','Operations','Marketing'],'Ethan Striker','ES','HeartHandshake','Active'],
      ['design-system','Design system','Create shared patterns that make every product experience feel consistent.',['Design','Engineering'],'Olivia Chen','OC','Component','Active'],
      ['revenue-operations','Revenue operations','Connect sales planning, financial reporting and customer handoffs.',['Sales','Finance','Operations'],'Benjamin Reed','BR','Workflow','Active'],
      ['2027-planning','2027 planning',"Shape next year's priorities, resource needs and department commitments.",['Finance','HR','Operations'],'Victoria Hayes','VH','Compass','Planning'],
    ]
    teams.forEach(([id,title,description,departments,leadName,leadInitials,icon,status]) => {
      const members = [{ id: leadName.toLowerCase().replaceAll(' ', '-'), name: leadName, initials: leadInitials }]
      addTeam.run({ id,title,description,departments: JSON.stringify(departments),leadName,leadRole:'Team lead',leadInitials,icon,status,members:JSON.stringify(members),totalMembers:members.length })
    })

    const today = new Date().toISOString().slice(0, 10)
    const addAttendance = db.prepare(`INSERT INTO attendance (id,employeeId,employeeName,date,status,checkIn,checkOut,notes) VALUES (?,?,?,?,?,?,?,?)`)
    ;[
      ['Alex Morgan','Present','09:02','17:31',''],
      ['Amelia Brooks','Late','09:28','17:15','Late arrival'],
      ['Daniel Kim','Present','08:56','17:05',''],
      ['Emma Davis','Absent','','','Leave overlap'],
      ['Ethan Striker','Present','08:45','17:40',''],
      ['James Wilson','Present','09:01','17:22',''],
      ['Noah Williams','Present','08:51','17:12',''],
      ['Olivia Chen','Present','09:05','17:35',''],
    ].forEach(([name,status,checkIn,checkOut,notes], index) => addAttendance.run(`attendance-${index + 1}`, `emp-${index + 1}`, name, today, status, checkIn, checkOut, notes))
    const addLeave = db.prepare(`INSERT INTO leave_requests
      (id,employeeId,employeeName,type,startDate,endDate,days,reason,status) VALUES (?,?,?,?,?,?,?,?,?)`)
    addLeave.run('leave-1','emp-4','Emma Davis','Annual leave','2026-11-24','2026-11-28',5,'Family trip','Approved')
    addLeave.run('leave-2','emp-2','Amelia Brooks','Sick leave','2026-11-25','2026-11-25',1,'Medical appointment','Pending')
    addLeave.run('leave-3','emp-3','Daniel Kim','Personal leave','2026-12-03','2026-12-04',2,'Personal commitment','Pending')
    addLeave.run('leave-4','emp-6','James Wilson','Annual leave','2026-11-18','2026-11-19',2,'Personal time','Declined')

    const addAnnouncement = db.prepare(`INSERT INTO announcements
      (id,title,summary,content,author,category,publishedAt) VALUES (?,?,?,?,?,?,?)`)
    addAnnouncement.run('announcement-1','October town hall','Join us for team updates and an open Q&A.','Join us on October 9 at 4:00 PM for company updates, team highlights, and an open Q&A with leadership.','People team','Events',today)
    addAnnouncement.run('announcement-2','Benefits enrollment is open','Review your options and submit your selection.','Benefits enrollment is open. Review your options and submit your selection by November 30.','HR operations','Benefits',today)
    addAnnouncement.run('announcement-3','A little more room to connect','Our new collaboration spaces are ready.','Our new collaboration spaces are ready. Book a room and drop by to connect with your team.','Workplace team','Workplace',today)

    const addHoliday = db.prepare('INSERT INTO holidays (id,name,date) VALUES (?,?,?)')
    ;[['Thanksgiving','2026-11-26'],['Christmas','2026-12-25'],["New Year's Day",'2027-01-01'],['Valentine’s Day','2027-02-14']]
      .forEach(([name,date], index) => addHoliday.run(`holiday-${index + 1}`,name,date))
    db.prepare('INSERT INTO settings (key,value) VALUES (?,?)').run('organization', JSON.stringify({ name: 'Nexora', timezone: 'America/New_York' }))
  })
  seed()
}

export default db
