# Fork 贡献说明

本仓库是 [`Ocyss/boss-helper`](https://github.com/Ocyss/boss-helper) 的公开 Fork，不是独立原创项目。
该分支用于展示我针对现有开源项目完成的问题定位、兼容性修复和安全增强。

## 本分支贡献

### OpenAI 兼容接口与配置安全

- 支持 OpenAI 兼容服务的 `baseURL`、`extra_headers` 和 `extra_body` 配置。
- 为 JSON 高级参数提供格式化编辑和即时校验。
- API Key 使用密码输入框，关闭浏览器自动填充。
- 模型配置导出默认移除 API Key，并对认证请求头进行脱敏。
- 日志和请求错误统一过滤 API Key、Cookie、Bearer Token 等敏感字段。
- 后台请求仅对 `zhipin.com` 及其子域携带 Cookie，其他地址使用 `credentials: omit`。

### TypeScript 与 workspace 兼容

- 将根项目 TypeScript 固定为 `5.9.3`，避免未稳定版本造成大范围类型回归。
- 排除 `devlog-ui` 子模块测试目录，根检查只覆盖根应用和实际 workspace 源码。
- 修复 `verbatimModuleSyntax` 下的 type-only import、数组越界和正则捕获值检查。
- 在 `devlog-ui` 中显式声明 `import.meta.env` 类型，移除失效的 `@ts-expect-error`。
- 更新子模块指针到公开兼容提交，保证 Fork 可以复现类型检查结果。

## 提交记录

- `588f579` - secure OpenAI-compatible provider configuration
- `5f16d99` - restore TypeScript compatibility across workspace
- `devlog-ui@bd4fdbd` - type Vite import meta environment explicitly

## 验证结果

截至 2026-08-12：

- `bun run check`：通过。
- 修改文件 `oxfmt --check`：通过。
- 修改文件 `oxlint --type-aware`：通过。
- `devlog-ui` 的 `tsc --noEmit`：通过。
- `git diff --check`：通过。
- `bun run build:chrome`：通过，构建进程正常退出。

## 已知限制

构建挂起的根因是 `devlog-ui` 在模块导入阶段直接创建 Node.js `BroadcastChannel`，
留下被引用的 `MessagePort`。修复后通道仅在浏览器运行时首次使用时按需连接；
项目构建脚本在 WXT `build()` 成功返回并刷新输出流后退出，构建错误仍返回非零状态。

## 贡献边界

- 上游项目的原始架构、主要功能和历史成果归原作者及既有贡献者所有。
- 本文只列出本分支中可由 Git 提交核验的改动。
- 未进行真实 BOSS 自动投递或聊天发送验证，避免未经确认的外部操作。
