/* global process */
import 'dotenv/config'

const jwtSecret = process.env.JWT_SECRET
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET phải được cấu hình và có ít nhất 32 ký tự')
}

export const JWT_SECRET = jwtSecret

const ownerAccessKey = process.env.OWNER_ACCESS_KEY
if (process.env.NODE_ENV === 'production' && (!ownerAccessKey || ownerAccessKey.length < 32)) {
  throw new Error('OWNER_ACCESS_KEY phải được cấu hình và có ít nhất 32 ký tự trong production')
}

export const OWNER_ACCESS_KEY = ownerAccessKey
