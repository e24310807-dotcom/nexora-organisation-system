import { useApiResource } from '../hooks/useApiResource'

const UpcomingHolidays = () => {
  const { data = [] } = useApiResource('/holidays')
  return (
    <div>
      <div className="holidays w-75 h-78 bg-white">
        <h2 className="holidays-header">Upcoming Holidays</h2>
        <ul>
          {data.map((holiday) => <li key={holiday.id}>{holiday.name} - {new Date(`${holiday.date}T00:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</li>)}
        </ul>
      </div>
    </div>
  )
}

export default UpcomingHolidays