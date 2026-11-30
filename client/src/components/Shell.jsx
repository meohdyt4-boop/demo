import useAuth from '../function/hooks/useAuth'
import Header from './Header'
import Sidebar from './Sidebar'

export default function Shell({ title, children }) {
  const { user } = useAuth()
  return (
    <div className="app-shell">
      <Sidebar role={user.role} />
      <main className="main">
        <Header title={title} />
        <div className="content">{children}</div>
      </main>
    </div>
  )
}
