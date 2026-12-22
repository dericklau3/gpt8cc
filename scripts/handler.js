// 只查找公开清单中的路径，不把请求路径拼接为磁盘文件名。
export function createHandler(files, policy, cacheControl = 'no-cache') {
  return request => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { ...policy, Allow: 'GET, HEAD' } })
    }
    const { pathname } = new URL(request.url)
    if (pathname === '/blog') {
      return new Response(null, { status: 308, headers: { ...policy, Location: '/blog/' } })
    }
    const path = pathname.endsWith('/') ? pathname + 'index.html' : pathname
    const file = files.get(path) ?? files.get(path + '.html')
    if (!file) return new Response(null, { status: 404, headers: policy })

    const [type, data] = file
    const headers = { ...policy, 'Content-Type': type, 'Cache-Control': cacheControl }
    let body = request.method === 'HEAD' ? null : data
    if (type === 'image/png' && typeof body === 'string') {
      body = Uint8Array.from(atob(body), c => c.charCodeAt(0))
    }
    return new Response(body, { headers })
  }
}
