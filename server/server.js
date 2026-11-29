import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import { connectDatabase } from './config/database.js'

const port = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDatabase()
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`)

    if (process.env.NODE_ENV === 'production') {
      process.exitCode = 1
      return
    }
  }

  const server = app.listen(port, () => {
    console.log(`API server listening on port ${port}.`)
  })

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      server.close(() => {
        mongoose.disconnect().catch((error) => {
          console.error(`MongoDB disconnect failed: ${error.message}`)
          process.exitCode = 1
        })
      })
    })
  }
}

startServer()
