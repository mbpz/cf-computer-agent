# unkernel Phase 3 检查点验收（2026-11-29）

- 正式站 `/environments`，管理员 `mini` 个人环境，Alpine 3.24.4/aarch64。
- 保存：
  - 运行 `echo snapshot-probe > /tmp/probe; cat /tmp/probe` 得到 `snapshot-probe`；
  - 点击“保存检查点”，显示 `检查点保存于 2026-11-29T11:12:27.389Z`；
  - 客机保持运行，未因保存被关闭。
- 恢复：
  - 停止后点击“恢复最近检查点”；
  - 重新进入 running；
  - `cat /tmp/probe` 仍返回 `snapshot-probe`。
- 刷新持久性：
  - 刷新 `/environments` 后直接“恢复最近检查点”；
  - 再次进入 running，`/tmp/probe` 内容仍在。
- 实现：unkernel `snapshot({commit, hold:'continue'})` + `encodeSnapshot`；两代 IndexedDB 存储，按 member/origin/environment 分区，校验 identity、size、SHA-256，512 MiB 上限；内存 256 MiB。
- 边界：仍无共享文件与联网；v86 未删除。
