# lark-antigravity-bridge 架构决策记录 (ADR)

## ADR-001: 修复 `3c37beb` 在 `src/card/run-renderer.ts` 引入的不可达代码回归
- **背景**：合并 `fix-card-ui-v2` (`3c37beb`) 时无条件提前 `return renderRichCard(...)`，导致后续 45 行 `renderCard` 逻辑成为死代码并触发 `tsup` dts 编译失败及 5 项快照失败。
- **决策**：恢复 `if (options.richCard) { return renderRichCard(state, options); }` 条件分支，同步更新 `run-renderer.snapshot.test.ts` 快照与类型注解，使 115/115 测试文件与 `tsc --noEmit` 全绿。

## ADR-002: 破除 `logger.ts <-> telemetry.ts` 循环依赖与锁文件 SSOT
- **决策**：抽离 `src/core/log-types.ts` 消除循环依赖；删除 `package-lock.json` 与根目录临时文件（`fix.diff`、`update.py`、`plan.md`），以 `pnpm-lock.yaml` 为唯一锁文件权威源。
- **防回归**：通过 `tools/arch-check.mjs`（因 `.gitignore` 忽略 `scripts/` 而置于 `tools/`）执行全图 DFS 循环依赖检测、分层边界检查与根卫生门禁。
