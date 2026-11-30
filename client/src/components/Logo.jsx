export default function Logo({ compact = false }) {
  return (
    <div className="logo">
      <span className="logo-mark">E</span>
      {!compact && <span>Exam<span>Hub</span></span>}
    </div>
  )
}
