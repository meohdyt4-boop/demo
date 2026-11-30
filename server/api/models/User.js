import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, minlength: 8 },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
  status: { type: String, enum: ['active', 'locked'], default: 'active' },
}, { timestamps: true })

userSchema.index({ username: 1 }, { unique: true })

export default mongoose.models.User || mongoose.model('User', userSchema)
