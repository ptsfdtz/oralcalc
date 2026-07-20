# 小学计算题生成器

面向小学口算练习的批量出题工具。

- 内置 10 以内、20 以内、100 以内和填空练习预设
- 默认只需选择练习类型、每份题数和生成份数
- 支持一次生成 1 至 20 份不同题目并逐份预览
- 桌面版直接保存多个 PDF 到下载目录，无需系统打印弹窗
- 网页版将多份 PDF 打包为一个 ZIP 下载
- 高级设置仍可调整运算范围、计算项数和四则运算规则

## 本地开发

- 安装依赖：`pnpm install`
- 启动开发：`pnpm dev`
- 构建产物：`pnpm build`

## 部署

- GitHub Pages：使用 `.github/workflows/deploy-pages.yml`
- Cloudflare（Wrangler）：已提供 `wrangler.toml`，构建后可直接执行 `npx wrangler deploy`
