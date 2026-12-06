import { config } from './config/env.js'
import { connectDB, disconnectDB } from './config/db.js'
import { createApp } from './app.js'
import { releaseExpiredOrders } from './services/order.service.js'
import { migrateRoles } from './seed/admin.js'

const start = async () => {
  await connectDB()
  await migrateRoles() // legacy 'customer' role → 'user' (no-op once migrated)
  const app = createApp()

  const server = app.listen(config.port, () => {
    console.log(`✓ AVENZA API running on http://localhost:${config.port} (${config.env})`)
    console.log(`  Allowed client origin(s): ${config.clientUrls.join(', ')}`)
  })

  // Another process (often an older copy of this server) already owns the port:
  // say so loudly instead of leaving the stale server answering requests.
  server.on('error', async (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n✗ Port ${config.port} is already in use — another server (probably an older AVENZA API) is still running.`)
      console.error('  Stop it first, then start this one again:')
      console.error(`    Windows:      Get-NetTCPConnection -LocalPort ${config.port} -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`)
      console.error(`    macOS/Linux:  kill $(lsof -t -i :${config.port})\n`)
    } else {
      console.error('Server error:', err.message)
    }
    await disconnectDB().catch(() => {})
    process.exit(1)
  })

  // Release stock held by unpaid online orders whose payment window has passed
  const sweep = async () => {
    try {
      const released = await releaseExpiredOrders()
      if (released) console.log(`↺ Released ${released} unpaid order(s) past their payment window`)
    } catch (err) {
      console.error('Expired-order sweep failed:', err.message)
    }
  }
  sweep()
  const sweeper = setInterval(sweep, 5 * 60 * 1000)
  sweeper.unref()

  const shutdown = async (signal) => {
    clearInterval(sweeper)
    console.log(`\n${signal} received — shutting down gracefully…`)
    server.close(async () => {
      await disconnectDB()
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 10_000).unref()
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason)
})

start().catch((err) => {
  console.error('Failed to start the server:', err.message)
  process.exit(1)
})
