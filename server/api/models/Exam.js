import mongoose from 'mongoose'

const examSchema = new mongoose.Schema({
  title: String,
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  examCode: { type: String, unique: true },
  durationMinutes: Number,
  totalQuestions: Number,
  startTime: Date,
  endTime: Date,
  maxAttempts: Number,
  isShuffled: Boolean,
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  deletedAt: { type: Date, default: null },
  deletionBatchId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { timestamps: true })

examSchema.index(
  { deletedAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { deletedAt: { $type: 'date' } } },
)

export default mongoose.models.Exam || mongoose.model('Exam', examSchema)
