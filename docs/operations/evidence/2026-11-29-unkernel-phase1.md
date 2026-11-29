# unkernel Phase 1 产品验收（2026-11-29）

- 候选：`125a8b6f`（CSP 修复）之后的部署；正式站前端资源在验收时已包含会话适配器。
- 环境：`https://memory.crgmhrc.asia/environments`，管理员会话，`workspace.vm` 能力存在。
- 操作：打开已有 `mini` 环境 → 文件面板 → 启动环境。
- 结果：
  - 运行态从 `idle` 进入 `running`；
  - 控制台输出真实 Linux 7.3.4 wasm 启动日志和 `unkernel base shell` 提示符；
  - 输入 `uname -a` 返回 `Linux unkernel 7.3.4+ ... aarch64 Linux`；
  - 停止后回到 `idle`。
- 关键修复：生产 CSP 的 `script-src` 缺少 `'wasm-unsafe-eval'`，导致 WebAssembly 编译失败；加入后启动成功。未放开 JS eval。
- 边界：Phase 1 只有 base shell；无发行版镜像、共享文件、检查点/持久化和联网。v86 依赖与旧探针仍在，尚未删除。
