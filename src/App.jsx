import './App.css'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'

import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Employees from './pages/Employees'
import EmployeeProfile from './pages/EmployeeProfile'
import Departments from './pages/Departments'
import DepartmentDetails from './pages/DepartmentDetails'
import Teams from './pages/Teams'
import Attendance from './pages/Attendance'
import LeaveRequests from './pages/LeaveRequests'
import MyProfile from './pages/MyProfile'
import Announcements from './pages/Announcements'
import AnnouncementDetails from './pages/AnnouncementDetails'
import Settings from './pages/Settings'
import UserManagement from './pages/UserManagement'
import Payroll from './pages/Payroll'
import TopBar from './components/TopBar.jsx'
import { useAuth } from './auth/useAuth'

import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  CheckSquare,
  CalendarCheck,
  Megaphone,
  Settings as SettingsIcon,
  WalletCards,
} from 'lucide-react'

const navItems = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Employees',
    to: '/employees',
    icon: Users,
  },
  {
    label: 'Departments',
    to: '/departments',
    icon: Building2,
  },
  {
    label: 'Teams',
    to: '/teams',
    icon: Briefcase,
  },
  {
    label: 'Attendance',
    to: '/attendance',
    icon: CheckSquare,
  },
  {
    label: 'Leave Requests',
    to: '/leave-requests',
    icon: CalendarCheck,
  },
  {
    label: 'Announcements',
    to: '/announcements',
    icon: Megaphone,
  },
  {
    label: 'Payroll',
    to: '/payroll',
    icon: WalletCards,
  },
  {
    label: 'User Management',
    to: '/user-management',
    icon: Users,
  },
  {
    label: 'Profile',
    to: '/profile',
    icon: Users,
  },
  {
    label: 'Settings',
    to: '/settings',
    icon: SettingsIcon,
  },
]

function AppLayout({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="app-loading">Loading your workspace…</div>
  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="app-layout">

      <TopBar />

      <div className="app-body">

        <aside className="sidebar">
          <nav className="nav-menu">
            {navItems.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/dashboard'}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? 'active' : ''}`
                  }
                >
                  <Icon className="nav-icon" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </aside>

        <main className="content-panel">
          {children}
        </main>

      </div>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="/dashboard"
        element={
          <AppLayout>
            <Dashboard />
          </AppLayout>
        }
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/signup"
        element={<Signup />}
      />

      <Route
        path="/employees"
        element={
          <AppLayout>
            <Employees />
          </AppLayout>
        }
      />

      <Route
        path="/employees/:id"
        element={
          <AppLayout>
            <EmployeeProfile />
          </AppLayout>
        }
      />

      <Route
        path="/departments"
        element={
          <AppLayout>
            <Departments />
          </AppLayout>
        }
      />

      <Route
        path="/departments/:id"
        element={
          <AppLayout>
            <DepartmentDetails />
          </AppLayout>
        }
      />

      <Route
        path="/teams"
        element={
          <AppLayout>
            <Teams />
          </AppLayout>
        }
      />

      <Route
        path="/attendance"
        element={
          <AppLayout>
            <Attendance />
          </AppLayout>
        }
      />

      <Route
        path="/leave-requests"
        element={
          <AppLayout>
            <LeaveRequests />
          </AppLayout>
        }
      />

      <Route
        path="/profile"
        element={
          <AppLayout>
            <MyProfile />
          </AppLayout>
        }
      />

      <Route
        path="/announcements"
        element={
          <AppLayout>
            <Announcements />
          </AppLayout>
        }
      />

      <Route
        path="/announcements/:id"
        element={
          <AppLayout>
            <AnnouncementDetails />
          </AppLayout>
        }
      />

      <Route
        path="/settings"
        element={
          <AppLayout>
            <Settings />
          </AppLayout>
        }
      />

      <Route
        path="/payroll"
        element={
          <AppLayout>
            <Payroll />
          </AppLayout>
        }
      />

      <Route
        path="/user-management"
        element={
          <AppLayout>
            <UserManagement />
          </AppLayout>
        }
      />
    </Routes>
  )
}

export default App
