import { posix } from 'node:path'

// 只编译脚本和样式。保留同目录相对路径，外部资源不由打包器加载。
export async function optimize(files) {
  const entries = [...files.keys()].filter(path => /\.(css|js)$/.test(path))
  const names = new Map()
  // Bun 1.3.11 同时编译多份 CSS 和 JS 会崩溃，逐个构建并按产物内容命名。
  for (const original of entries) {
    const result = await Bun.build({
      entrypoints: ['public'+original], target: 'browser', external: ['*'], minify: true,
    })
    if (!result.success) throw new AggregateError(result.logs, '静态资源压缩失败')
    const text = await result.outputs[0].text()
    const hash = Bun.hash(text).toString(16).padStart(16,'0')
    const path = original.replace(/\.(css|js)$/, '-'+hash+'.$1')
    names.set(original, path)
    files.set(path, [files.get(original)[0], new File([text],path)])
  }
  // 旧页面仍可能引用无指纹地址，保留这些文件供过渡使用。
  for (const [path,[type,file]] of files) {
    if (!path.endsWith('.html')) continue
    const html = (await file.text()).replace(/(src|href)="([^"]+\.(?:css|js))(?:\?[^"]*)?"/g, (tag,attr,src) => {
      const url = new URL(src,'https://local.invalid'+path)
      const name = names.get(url.pathname)
      if (!name || url.hostname !== 'local.invalid') return tag
      return `${attr}="${src.slice(0,src.lastIndexOf('/')+1)}${posix.basename(name)}"`
    })
    files.set(path,[type,new File([html],path)])
  }
  return files
}
