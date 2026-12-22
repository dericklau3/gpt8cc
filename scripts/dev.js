import { assets, securityHeaders } from './assets.js'
import { createHandler } from './handler.js'

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: Number(Bun.env.PORT ?? 8797),
  fetch: createHandler(assets(), await securityHeaders(), 'no-store'),
})
console.log('GPT8.cc  ' + server.url)
