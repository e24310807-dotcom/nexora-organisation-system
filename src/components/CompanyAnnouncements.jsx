import { Megaphone, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApiResource } from '../hooks/useApiResource'

const CompanyAnnouncements = () => {
  const { data = [] } = useApiResource('/announcements')
  return (
    <div className="company-announcements">
      <div className="announcements-header">
        <div className="announcements-icon">
          <Megaphone size={18} />
        </div>
        <div>
          <span className="announcements-kicker">The latest across</span>
          <h3>Nexora</h3>
        </div>
      </div>

      <div className="announcements-list">
        {data.slice(0, 3).map((item) => (
          <article className="announcement-comp" key={item.id}>
            <h4>{item.title}</h4>
            <p>{item.summary || item.content}</p>
            <span>{item.author} · {item.publishedAt}</span>
          </article>
        ))}
      </div>

      <button className="more-announces">
        <Link to="/announcements" className="more-announces-text">View all announcements</Link>
        <ArrowRight className="more-announces-icon" size={16} />
      </button>
    </div>
  )
}

export default CompanyAnnouncements