# lark-antigravity-bridge 架构决策记录 (ADR)

## ADR-001: 修复 `3c37beb` 在 `src/card/run-renderer.ts` 引入的不可达代码回归
- **决策**：恢复 `if (options.richCard) { return renderRichCard(state, options); }` 条件分支，同步更新 `run-renderer.snapshot.test.ts` 快照与类型注解，使 115/115 测试文件与 `tsc --noEmit` 全绿。

## ADR-002: 破除 `logger.ts <-> telemetry.ts` 等 5 条循环依赖与锁文件 SSOT
- **决策**：抽离 `src/core/log-types.ts`、`src/commands/controls.ts`、`src/runtime/status-types.ts`，消除全图全部循环依赖（159 文件 0 cycles）；删除 `package-lock.json` 与 3 个根临时文件，以 `pnpm-lock.yaml` 为唯一锁文件权威源。

## ADR-003: 剥离零引用的 Python `ultra_modules/`
- **决策**：本仓为纯 TypeScript / React 项目，生产代码对 `ultra_modules/` 引用为 0。已从主干删除 `ultra_modules/` 与 `tests/ultra_modules/`（共 286 个异构文件，保留在 Git 历史），并通过 `tools/arch-check.mjs` 防止回流。
