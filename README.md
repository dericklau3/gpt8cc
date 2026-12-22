# GPT8.cc

使用 Bun 1.3.11 开发和构建，无第三方运行依赖。

## 本地开发

```sh
bun run dev
```

打开 [首页](http://127.0.0.1:8797/) 或 [博客](http://127.0.0.1:8797/blog/)。修改页面后刷新浏览器即可查看。新增、删除文件或修改响应头后，按 Ctrl+C 停止再启动。需要更换端口时运行 `PORT=8800 bun run dev`。

## 目录

- `public/` 存放首页、套餐逻辑、样式、博客及公开资源。只放可以公开访问的文件。
- `public/_headers` 定义本地服务与线上 Worker 共用的响应头。
- `scripts/` 包含 Bun 开发服务、请求处理、构建和测试。
- `.openai/hosting.json` 保留 ChatGPT Sites 项目标识。

## 构建与测试

```sh
bun run build
bun run test
```

构建会重新生成 `dist/server/index.js` 和 `dist/.openai/hosting.json`。测试会先构建，再核对静态文件、页面引用、路由和安全响应头。以上命令均不会发布网站。
