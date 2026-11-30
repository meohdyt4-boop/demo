import jwt from 'jsonwebtoken'
import { JWT_SECRET } from '../config/env.js'

export default function auth(requiredRole) {
  return (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) return res.status(401).json({ message: 'Thiếu token xác thực' })
    try {
      req.user = jwt.verify(token, JWT_SECRET)
      if (req.user.role === 'admin' && req.user.isOwner !== true) {
        return res.status(403).json({ message: 'Không có quyền truy cập' })
      }
      if (requiredRole && ![].concat(requiredRole).includes(req.user.role)) {
        return res.status(403).json({ message: 'Không có quyền truy cập' })
      }
      next()
    } catch {
      res.status(401).json({ message: 'Token không hợp lệ' })
    }
  }
}
