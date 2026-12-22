import { watch } from 'node:fs'
import { assets, securityHeaders } from './assets.js'
import { createHandler } from './handler.js'

let handler
async function fetch(request) {
  handler ??= createHandler(await assets(), await securityHeaders(), 'no-store')
  return handler(request)
}

function startServer() {
  const first = Number(Bun.env.PORT ?? 8797)
  const last = Bun.env.PORT == null ? first + 9 : first
  for (let port = first; ; port++) {
    try {
      return Bun.serve({ hostname: '127.0.0.1', port, fetch })
    } catch (error) {
      if (error.code !== 'EADDRINUSE' || port >= last) throw error
      console.log(`端口 ${port} 已占用，尝试 ${port + 1}`)
    }
  }
}

const server = startServer()
watch('public', { recursive: true }, () => { handler = undefined })
console.log('GPT8.cc  ' + server.url)
