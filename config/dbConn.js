const mongoose = require("mongoose");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const connectDB = async () => {
  const uri = process.env.DATABASE_URI
  if (!uri) {
    console.error('DATABASE_URI is not set. Exiting.')
    process.exit(1)
  }

  const maxAttempts = Number(process.env.DB_MAX_RETRIES || 5)
  const baseDelayMs = Number(process.env.DB_RETRY_BASE_DELAY_MS || 1000)

  let attempt = 0
  while (attempt < maxAttempts) {
    attempt += 1
    try {
      await mongoose.connect(uri) // Mongoose 8+: defaults are modern; deprecated opts removed
      console.log('MongoDB connected')
      return
    } catch (err) {
      console.error(`MongoDB connection attempt ${attempt} failed:`, err.message)
      if (attempt >= maxAttempts) {
        console.error('Max DB connection attempts reached. Exiting.')
        process.exit(1)
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1)
      console.log(`Retrying in ${Math.round(delay)}ms...`)
      await sleep(delay)
    }
  }
}

module.exports = connectDB;
