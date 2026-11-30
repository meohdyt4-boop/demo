import { Router } from 'express'
import mongoose from 'mongoose'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Subject from '../models/Subject.js'
import auth from '../middleware/auth.js'

const router = Router()
const models = { subjects: Subject, exams: Exam, questions: Question }

router.use(auth('admin'))

router.get('/', async (req, res, next) => {
  try {
    const [subjects, exams, questions] = await Promise.all([
      Subject.find({ deletedAt: { $type: 'date' } }).select('subjectCode subjectName deletedAt deletionBatchId'),
      Exam.find({ deletedAt: { $type: 'date' } })
        .populate('subjectId', 'subjectName')
        .select('title examCode subjectId deletedAt deletionBatchId'),
      Question.find({ deletedAt: { $type: 'date' } })
        .populate('subjectId', 'subjectName')
        .select('content subjectId deletedAt deletionBatchId'),
    ])

    const groups = new Map()
    function getGroup(batchId, deletedAt) {
      const key = String(batchId)
      if (!groups.has(key)) {
        groups.set(key, {
          id: key,
          deletedAt,
          subjects: [],
          exams: [],
          questions: [],
        })
      }
      return groups.get(key)
    }

    subjects.forEach(subject => getGroup(subject.deletionBatchId, subject.deletedAt).subjects.push({
      id: subject._id,
      code: subject.subjectCode,
      name: subject.subjectName,
    }))
    exams.forEach(exam => getGroup(exam.deletionBatchId, exam.deletedAt).exams.push({
      id: exam._id,
      code: exam.examCode,
      title: exam.title,
      subjectName: exam.subjectId?.subjectName || '',
    }))
    questions.forEach(question => getGroup(question.deletionBatchId, question.deletedAt).questions.push({
      id: question._id,
      content: question.content,
      subjectName: question.subjectId?.subjectName || '',
    }))

    const now = Date.now()
    const data = [...groups.values()]
      .sort((a, b) => b.deletedAt - a.deletedAt)
      .map(group => ({
        ...group,
        daysRemaining: Math.max(0, Math.ceil(
          (group.deletedAt.getTime() + 30 * 24 * 60 * 60 * 1000 - now) / (24 * 60 * 60 * 1000),
        )),
      }))
    res.json(data)
  } catch (error) {
    next(error)
  }
})

router.post('/:batchId/restore', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.batchId)) {
      return res.status(400).json({ message: 'ID Thùng rác không hợp lệ' })
    }
    const deletionBatchId = new mongoose.Types.ObjectId(req.params.batchId)
    const filter = { deletionBatchId, deletedAt: { $type: 'date' } }
    const results = await Promise.all(Object.values(models).map(model =>
      model.updateMany(filter, { $set: { deletedAt: null, deletionBatchId: null } }),
    ))
    const restoredCount = results.reduce((total, result) => total + result.modifiedCount, 0)
    if (!restoredCount) return res.status(404).json({ message: 'Không tìm thấy mục trong Thùng rác' })
    res.json({ restoredCount })
  } catch (error) {
    next(error)
  }
})

router.delete('/:batchId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.batchId)) {
      return res.status(400).json({ message: 'ID Thùng rác không hợp lệ' })
    }
    const deletionBatchId = new mongoose.Types.ObjectId(req.params.batchId)
    const filter = { deletionBatchId, deletedAt: { $type: 'date' } }
    const results = await Promise.all(Object.values(models).map(model => model.deleteMany(filter)))
    const deletedCount = results.reduce((total, result) => total + result.deletedCount, 0)
    if (!deletedCount) return res.status(404).json({ message: 'Không tìm thấy mục trong Thùng rác' })
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

export default router
