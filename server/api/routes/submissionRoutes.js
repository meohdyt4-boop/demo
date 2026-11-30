import { Router } from 'express'
import mongoose from 'mongoose'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Submission from '../models/Submission.js'
import auth from '../middleware/auth.js'

const router = Router()

router.get('/mine/summary', auth('student'), async (req, res, next) => {
  try {
    const studentId = new mongoose.Types.ObjectId(req.user.sub)
    const filter = { studentId, status: 'submitted' }
    const [summary, submissions] = await Promise.all([
      Submission.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            completed: { $sum: 1 },
            average: { $avg: '$score' },
            totalCorrect: { $sum: '$totalCorrect' },
            totalMinutes: { $sum: { $ifNull: ['$durationMinutes', 0] } },
          },
        },
      ]),
      Submission.find(filter).populate('examId', 'durationMinutes').select('durationMinutes').lean(),
    ])
    let totalMinutes = 0
    submissions.forEach(submission => {
      totalMinutes += submission.durationMinutes || submission.examId?.durationMinutes || 0
    })
    const result = summary[0] || { completed: 0, average: 0, totalCorrect: 0 }
    res.json({
      completed: result.completed,
      average: Math.round((result.average || 0) * 100) / 100,
      totalMinutes,
    })
  } catch (error) {
    next(error)
  }
})

router.get('/results', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const filter = { status: 'submitted' }
    if (req.query.examId) {
      if (!mongoose.isValidObjectId(req.query.examId)) {
        return res.status(400).json({ message: 'ID đề thi không hợp lệ' })
      }
      filter.examId = new mongoose.Types.ObjectId(req.query.examId)
    }
    const page = Math.max(1, Math.floor(Number(req.query.page) || 1))
    const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit) || 10)))
    const sortableFields = ['submittedAt', 'score', 'totalCorrect']
    const sortBy = sortableFields.includes(req.query.sortBy) ? req.query.sortBy : 'submittedAt'
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1
    const sort = { [sortBy]: sortOrder, _id: -1 }
    const [submissions, total, aggregate] = await Promise.all([
      Submission.find(filter)
        .populate('studentId', 'username')
        .populate('examId', 'title examCode totalQuestions')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
      Submission.countDocuments(filter),
      Submission.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            average: { $avg: '$score' },
            highest: { $max: '$score' },
            lowest: { $min: '$score' },
          },
        },
      ]),
    ])
    const data = submissions.map(submission => ({
      _id: submission._id,
      username: submission.studentId?.username || 'Học sinh',
      examTitle: submission.examId?.title || 'Bài thi',
      examCode: submission.examId?.examCode || '',
      totalQuestions: submission.examId?.totalQuestions || 0,
      totalCorrect: submission.totalCorrect || 0,
      score: submission.score || 0,
      submittedAt: submission.submittedAt,
      isAutoSubmitted: Boolean(submission.isAutoSubmitted),
    }))
    const summary = aggregate[0] || { count: 0, average: 0, highest: 0, lowest: 0 }
    res.json({
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        count: summary.count,
        average: Math.round((summary.average || 0) * 100) / 100,
        highest: summary.highest || 0,
        lowest: summary.lowest || 0,
      },
    })
  } catch (error) {
    next(error)
  }
})

router.get('/summary', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const [questionCount, examCount, overview, distribution, recent] = await Promise.all([
      Question.countDocuments({ deletedAt: null }),
      Exam.countDocuments({ deletedAt: null }),
      Submission.aggregate([
        { $match: { status: 'submitted' } },
        { $group: { _id: null, count: { $sum: 1 }, average: { $avg: '$score' } } },
      ]),
      Submission.aggregate([
        { $match: { status: 'submitted' } },
        {
          $bucket: {
            groupBy: '$score',
            boundaries: [0, 5, 7, 8, 9, 11],
            default: 'other',
            output: { count: { $sum: 1 } },
          },
        },
      ]),
      Submission.find({ status: 'submitted' })
        .populate('studentId', 'username')
        .populate('examId', 'title')
        .sort({ submittedAt: -1 })
        .limit(5),
    ])
    const buckets = [
      { range: '0-5', count: 0 },
      { range: '5-7', count: 0 },
      { range: '7-8', count: 0 },
      { range: '8-9', count: 0 },
      { range: '9-10', count: 0 },
    ]
    distribution.forEach((bucket, index) => {
      if (buckets[index]) buckets[index].count = bucket.count
    })
    const studentCount = await Submission.distinct('studentId', { status: 'submitted' })
    res.json({
      questionCount,
      examCount,
      studentCount: studentCount.length,
      submissionCount: overview[0]?.count || 0,
      average: Math.round((overview[0]?.average || 0) * 100) / 100,
      distribution: buckets,
      recent: recent.map(submission => ({
        _id: submission._id,
        username: submission.studentId?.username || 'Học sinh',
        examTitle: submission.examId?.title || 'Bài thi',
        score: submission.score,
        submittedAt: submission.submittedAt,
      })),
    })
  } catch (error) {
    next(error)
  }
})

router.get('/:id/review', auth('student'), async (req, res, next) => {
  try {
    const submission = await Submission.findOne({
      _id: req.params.id,
      studentId: req.user.sub,
      status: 'submitted',
    })
    if (!submission) return res.status(404).json({ message: 'Không tìm thấy kết quả bài thi' })
    const exam = await Exam.findById(submission.examId).select('endTime')
    if (!exam || new Date() < exam.endTime) {
      return res.status(403).json({ message: 'Đáp án sẽ được công bố sau khi kỳ thi kết thúc' })
    }
    const questions = await Question.find({ _id: { $in: submission.questionOrder } })
    const details = submission.questionOrder.map(questionId => {
      const question = questions.find(item => item._id.equals(questionId))
      const answer = submission.answers.find(item => item.questionId.equals(questionId))
      const selectedOptions = answer?.selectedOptions || []
      const correctAnswers = question?.correctAnswers || []
      return {
        questionId,
        content: question?.content || '',
        options: question?.options || [],
        selectedOptions,
        correct: correctAnswers.length === selectedOptions.length
          && correctAnswers.every(option => selectedOptions.includes(option)),
        correctAnswers,
        explanation: question?.explanation || '',
      }
    })
    res.json({ details })
  } catch (error) {
    next(error)
  }
})

router.get('/mine', auth('student'), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20))
    const filter = { studentId: req.user.sub, status: 'submitted' }
    const [data, total] = await Promise.all([
      Submission.find(filter)
        .populate('examId', 'title examCode endTime')
        .sort({ submittedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Submission.countDocuments(filter),
    ])
    res.json({ data, pagination: { page, limit, total } })
  } catch (error) {
    next(error)
  }
})

export default router
