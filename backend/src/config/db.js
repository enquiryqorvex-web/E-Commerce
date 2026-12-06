import mongoose from 'mongoose'
import { config } from './env.js'

mongoose.set('strictQuery', true)

/** Hides credentials when logging a connection string. */
const redact = (uri) => uri.replace(/\/\/([^@/]+)@/, '//***:***@')

export async function connectDB(uri = config.mongoUri) {
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
    if (!config.isTest) {
      console.log(`✓ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`)
    }
    return conn
  } catch (err) {
    console.error(`✗ MongoDB connection failed (${redact(uri)}): ${err.message}`)
    throw err
  }
}

export async function disconnectDB() {
  await mongoose.disconnect()
}

/** Connection state for the health check. */
export const dbState = () =>
  ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown'
