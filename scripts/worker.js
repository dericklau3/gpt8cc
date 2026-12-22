import { createHandler } from './handler.js'

// Bun 在构建时注入静态文件与安全策略，生成独立的 Sites Worker。
export default { fetch: createHandler(new Map(SITE_FILES), SITE_HEADERS) }
