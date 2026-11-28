# lark-antigravity-bridge 架构说明

## 模块分层与依赖方向
- `src/core/`：基础设施（`log-types.ts`、`logger.ts`、`telemetry.ts`、`app-paths.ts` 等），严禁反向依赖 `src/bot/` 或 `src/commands/`。
- `src/agent/`：CLI Agent 适配层（Claude Code / Codex / Antigravity）。
- `src/card/`：飞书交互卡片状态机与渲染器。
- `src/bot/` & `src/commands/`：飞书消息接入、评论、命令路由与交互编排。
- `src/runtime/` & `src/cli/`：Profile 运行时、进程锁、守护进程与 CLI 入口。
- `web/src/`：React + Vite 本地管理控制台。
