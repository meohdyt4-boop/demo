/* global process */
import { config } from 'dotenv'
config()
import mongoose from 'mongoose'
import app from './app.js'

const port = process.env.PORT || 5000
const mongoUri = process.env.MONGO_URI

try {
  if (!mongoUri) throw new Error('Thiếu MONGO_URI trong file .env')
  await mongoose.connect(mongoUri)
  console.log(`MongoDB connected: ${mongoose.connection.name}`)
  app.listen(port, () => console.log(`API server running on http://localhost:${port}`))
} catch (error) {
  console.error('Không thể kết nối MongoDB:', error.message)
  process.exitCode = 1
}
