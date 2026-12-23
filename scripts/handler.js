export const isBinaryAsset = type => type === 'image/png' || type === 'image/x-icon'

// 只查找公开清单中的路径，不把请求路径拼接为磁盘文件名。
export function createHandler(files, { policy, homeCsp }, cacheControl = 'no-cache') {
  return request => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { ...policy, Allow: 'GET, HEAD' } })
    }
    const { pathname, search } = new URL(request.url)
    const redirect = target => new Response(null, {
      status: 308, headers: { ...policy, Location: target + search },
    })
    if (pathname.endsWith('/index.html') && files.has(pathname)) return redirect(pathname.slice(0,-10))
    if (!pathname.endsWith('/') && files.has(pathname + '/index.html')) return redirect(pathname + '/')
    if (!files.has(pathname) && files.has(pathname + '.html') && pathname !== '/404') return redirect(pathname + '.html')

    const path = pathname.endsWith('/') ? pathname + 'index.html' : pathname
    const found = files.has(path)
    const [type, data] = files.get(path) ?? files.get('/404.html')
    const hashed = found && /-[a-f0-9]{16}\.(css|js)$/i.test(path)
    const cache = hashed && cacheControl !== 'no-store' ? 'public, max-age=31536000, immutable' : cacheControl
    const headers = { ...policy, 'Content-Type': type, 'Cache-Control': cache }
    if (pathname === '/') headers['content-security-policy'] = homeCsp
    let body = request.method === 'HEAD' ? null : data
    if (isBinaryAsset(type) && typeof body === 'string') {
      body = Uint8Array.from(atob(body), c => c.charCodeAt(0))
    }
    return new Response(body, { status: found ? 200 : 404, headers })
  }
}
