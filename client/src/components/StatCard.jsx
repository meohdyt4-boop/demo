export default function StatCard({ icon, value, label, tone }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon ${tone}`}>{icon}</span>
      <div><strong>{value}</strong><span>{label}</span></div>
    </div>
  )
}
