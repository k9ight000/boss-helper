# PR 草稿：增强 OpenAI 兼容配置与敏感信息保护

## 背景

当前模型配置可以填写 OpenAI 兼容地址，但高级请求参数缺少可靠的 JSON 编辑体验，
配置导出和调试日志也可能包含 API Key、认证头或响应中的敏感内容。此外，后台请求桥接
默认对所有 URL 携带 Cookie，权限范围超过实际需要。

## 主要改动

### OpenAI 兼容配置

- 支持对象或 JSON 字符串形式的 `extra_headers` 和 `extra_body`。
- 合并 `extra_body` 到模型请求体，同时保留 SDK 原始字段。
- 为 JSON 字段增加格式化、多行编辑和即时错误提示。
- Responses API 与 Chat Completions API 继续使用统一配置入口。

### 配置与日志安全

- API Key 改为密码输入框，并关闭自动填充。
- 模型配置导出默认移除 API Key、脱敏认证头；用户明确确认后才导出原始值。
- 新增通用脱敏工具，过滤 API Key、Cookie、Authorization、Bearer Token 等内容。
- 模型测试和请求错误日志只记录必要摘要，不记录完整请求、消息或认证信息。
- 日志持久化仅在显式启用调试模式时开启。

### Cookie 权限收敛

- 仅向 `zhipin.com` 和其子域请求设置 `credentials: include`。
- 其他绝对地址和相对地址均不从后台桥接中携带 Cookie。

### TypeScript/workspace 兼容

- TypeScript 固定为 `5.9.3`。
- 修复严格类型检查下的 type-only import、空值和数组索引错误。
- 排除子模块测试目录，保留子模块生产源码检查。
- `devlog-ui` 兼容修复位于 `k9ight000/devlog-ui@bd4fdbd`。

## 验证

- [x] `bun run check`
- [x] 修改文件 `oxfmt --check`
- [x] 修改文件 `oxlint --type-aware`
- [x] `packages/devlog-ui`: `tsc --noEmit`
- [x] `git diff --check`
- [x] `bun run build:chrome` 正常退出

Chrome 构建挂起的根因是 `devlog-ui` 在 WXT 导入入口文件时创建了 Node.js
`BroadcastChannel`，其 `MessagePort` 阻止进程退出。通道现改为浏览器运行时按需连接，
构建入口只在 WXT `build()` 成功返回后以 0 退出，异常路径保持非零状态。

## 上游合并建议

当前 Fork 为复现检查，临时让子模块指向 `k9ight000/devlog-ui@bd4fdbd`。建议按以下顺序合并：

1. 先将 `devlog-ui` 的 `import.meta.env` 类型修复合并回 `Ocyss/devlog-ui`。
2. 将本 PR 的 `.gitmodules` URL 恢复为 `https://github.com/Ocyss/devlog-ui`。
3. 更新子模块指针到包含该修复的上游提交。
4. 再合并 Boss Helper 主仓库改动。

## 风险和边界

- 未触发真实投递、真实聊天发送或其他 BOSS 外部提交操作。
- `extra_body` 只接受 JSON 对象；无效 JSON 不会进入请求。
- 日志脱敏采用防御性规则，目标是降低意外泄露风险，不替代浏览器扩展权限审计。
