import { Router } from 'express'
import User from '../models/User.js'
import auth from '../middleware/auth.js'

const router = Router()

router.use(auth('admin'))

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
    const search = String(req.query.search || '').trim().slice(0, 100)
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const role = ['student', 'teacher', 'admin'].includes(req.query.role) ? req.query.role : null
    const filter = {}
    if (role) filter.role = role
    if (search) filter.username = { $regex: escapedSearch, $options: 'i' }

    const [data, total] = await Promise.all([
      User.find(filter)
        .select('username role status createdAt')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ])
    res.json({ data, pagination: { page, limit, total } })
  } catch (error) {
    next(error)
  }
})

router.put('/:id/status', async (req, res, next) => {
  try {
    const status = req.body.status
    if (!['active', 'locked'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái tài khoản không hợp lệ' })
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true },
    ).select('username role status')
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản' })
    res.json(user)
  } catch (error) {
    next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user.sub) {
      return res.status(400).json({ message: 'Không thể xóa tài khoản đang đăng nhập' })
    }
    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản' })
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

export default router
