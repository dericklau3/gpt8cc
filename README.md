# GPT8.cc

使用 Bun 1.3.11 开发和构建，无第三方运行依赖。

## 本地开发

```sh
bun run dev
```

打开 [首页](http://127.0.0.1:8797/)、[产品页](http://127.0.0.1:8797/chatgpt-plus/) 或 [博客](http://127.0.0.1:8797/blog/)。修改页面后刷新浏览器即可查看。默认从 8797 开始，遇到端口占用时依次尝试至 8806，请以终端打印的地址为准。运行 `PORT=8800 bun run dev` 可固定端口。

## 内容维护

- `public/` 存放页面模板、交互脚本、样式、博客及公开资源。首页套餐和产品页在开发服务或构建阶段生成，预览和发布都需要经过生成步骤。
- `scripts/products.js` 管理套餐、参考价格换算、产品指南和推荐文章。首页与产品页共用套餐数据。购买地址沿用首页套餐模板里的第三方店铺链接。
- 新增文章时，在 `public/blog/` 添加 HTML，保留现有 H1 和发布日期格式，并在 `public/blog/index.html` 添加对应卡片。卡片摘要用于搜索描述，文章页日期用于 BlogPosting。筛选计数在生成时统计。实质修订后在 article 元素上设置 `data-updated="YYYY-MM-DD"`。
- `scripts/seo.js` 配置正式域名 https://gpt8.cc，生成规范链接、Open Graph、JSON-LD、内链、robots.txt 及 sitemap.xml。目录页使用尾斜杠，文章保留 .html。文章的 lastmod 优先使用明确的更新日期，首次发布使用文章日期。其他页面缺少可靠修改日期时省略 lastmod。
- `public/_headers` 定义开发服务与 Worker 共用的安全响应头。`.openai/hosting.json` 保留 ChatGPT Sites 项目标识。

## 构建与测试

```sh
bun run test
bun run pages
```

`bun run test` 会先运行 `bun run build`，清空 dist 并生成 Worker 和托管配置，然后验证资源、路由、安全响应头、SEO 元数据、站点地图和静态套餐。最后运行 `bun run pages` 生成 GitHub Pages 使用的 `dist/pages/`。本地命令均不会发布网站。

GitHub Actions 在 main 分支推送或手动触发时执行上述流程并发布 dist/pages。上线后核对正式域名与规范链接是否一致，再向已验证站点的搜索引擎管理平台提交 https://gpt8.cc/sitemap.xml 。可抽查首页、产品页和文章的收录情况，并按查询词、落地页跟踪展示、点击及排名变化。

## 专题与服务页面

- 新教程集中在 `scripts/articles.js`。每篇包含路径、主题、标题、摘要、资料来源、正文和日期。新增文章请填写自己的发布日期，修订时设置 `updated`。不要再在博客列表手写同一文章。旧 HTML 教程的分类规则在 `scripts/content.js` 的 existingTags 中。
- 文章第一个主题用于列表标签。分类页至少收录两篇文章。产品教程和延伸阅读按品牌、主题及手工推荐生成。用标题和章节回答具体问题，报价与权益应链接官方资料，定期复核。
- 关于、客服、服务条款、隐私、退款页沿用首页模板。更新模板时请同时核对独立页与弹窗。404 使用根路径链接，适用于正式站点根域名部署。

## 缓存和性能

`scripts/optimize.js` 逐个压缩 CSS 和 JS，文件名包含内容指纹。开发服务禁用缓存，Worker 对带指纹的资源使用一年 immutable 缓存，HTML 和站点地图需重新验证。GitHub Pages 仅接收静态文件，响应头、压缩和重定向由托管平台及边缘配置决定。若配置边缘缓存，仅匹配带 16 位十六进制指纹的 CSS 和 JS，发布后核查响应头和资源状态。不要将长期缓存应用到 HTML。

上线后在真实页面上检查移动端和桌面端的 LCP、INP、CLS。对比同一网络和设备条件下的结果，区分实验室测量和真实用户数据。
