import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema({
  subjectCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
  subjectName: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  deletedAt: { type: Date, default: null },
  deletionBatchId: { type: mongoose.Schema.Types.ObjectId, default: null },
}, { timestamps: true })

subjectSchema.index(
  { deletedAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { deletedAt: { $type: 'date' } } },
)

export default mongoose.models.Subject || mongoose.model('Subject', subjectSchema)
