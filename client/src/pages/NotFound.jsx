import { NavLink } from 'react-router-dom'

export default function NotFound() {
  return <div className="not-found"><h1>404</h1><p>Không tìm thấy trang.</p><NavLink to="/">Về trang chủ</NavLink></div>
}
