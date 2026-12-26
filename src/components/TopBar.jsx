import logo from '../assets/logo.png'
import './topBar.css'
import { Search, Megaphone } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useApiResource } from '../hooks/useApiResource'
import { useState } from 'react'

const TopBar = () => {
  const { user, logout } = useAuth()
  const { data: profile } = useApiResource('/profile')
  const [search, setSearch] = useState('')
  const [accountOpen, setAccountOpen] = useState(false)
  const navigate = useNavigate()
  return <div className="top-bar">
    <img src={logo} alt="Nexora" className="logo" />
    <div className="main-section">
      <form className="search" onSubmit={(event) => { event.preventDefault(); navigate('/employees?search=' + encodeURIComponent(search)) }}>
        <Search size={18}/><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search Employee..." aria-label="Search employees" />
      </form>
    </div>
    <Link to="/announcements" className="btn" aria-label="Announcements"><div className="announcements"><Megaphone /></div></Link>
    <div className={'profile-menu' + (accountOpen ? ' is-open' : '')}>
      <button className="hr-card" type="button" aria-expanded={accountOpen} onClick={() => setAccountOpen((open) => !open)}>
        <span className="header">{user?.name || 'Workspace user'}</span><span className="rank">{profile?.employee?.role || user?.role || 'Member'}</span>
      </button>
      {accountOpen && <button type="button" className="logout-button" onClick={logout}>Sign out</button>}
    </div>
  </div>
}

export default TopBar
