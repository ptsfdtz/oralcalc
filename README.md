# 小学计算题生成器

面向小学口算练习的批量出题工具。

- 内置 10 以内、20 以内、100 以内和填空练习预设
- 默认只需选择练习类型、每份题数和生成份数
- 支持一次生成 1 至 20 份不同题目并逐份预览
- 桌面版直接保存多个 PDF 到下载目录，无需系统打印弹窗
- 网页版将多份 PDF 打包为一个 ZIP 下载
- 高级设置仍可调整运算范围、计算项数和四则运算规则
- 三数题按生成顺序计算，必要时加括号。非整除题只在最后保留两位小数，填空题会避开多解或需要近似答案的情况
- 每页最多 92 题，可在预览底部翻页。修改设置后，当前预览保留原题和范围，点击更新后再导出

## 本地开发

- 使用 `.node-version` 中的 Node.js 24 和 `package.json` 指定的 pnpm 10.28.2，运行 `pnpm install --frozen-lockfile`。
- 启动开发：`pnpm dev`
- 运行出题和分页测试（Node.js 24）：`pnpm test`
- 构建产物：`pnpm build`

## 部署

- GitHub Pages 工作流会自动设置 `BASE_URL=/oralcalc/`，并将 `dist` 发布到 `gh-pages` 分支。
- Cloudflare Workers 使用根路径，构建时保持 `BASE_URL` 未设置。构建命令为 `pnpm build`，部署命令为 `npx wrangler deploy`。`wrangler.toml` 指向 `./dist`。
