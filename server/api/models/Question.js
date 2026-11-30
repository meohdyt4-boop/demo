import mongoose from 'mongoose'

const questionSchema = new mongoose.Schema({
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  sourceKey: { type: String, unique: true, sparse: true },
  questionNumber: Number,
  chapter: String,
  topic: String,
  content: String,
  options: [String],
  correctAnswers: [Number],
  explanation: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  type: { type: String, enum: ['single', 'multiple'] },
  deletedAt: { type: Date, default: null },
  deletionBatchId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { timestamps: true })

questionSchema.index(
  { deletedAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { deletedAt: { $type: 'date' } } },
)

export default mongoose.models.Question || mongoose.model('Question', questionSchema)
