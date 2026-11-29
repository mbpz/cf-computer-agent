# unkernel Phase 2 产品验收（2026-11-29）

- 正式站 `/environments`，管理员 `mini` 环境。
- 内核：unkernel 0.2.0-261128-df6d726，Linux 7.3.4 wasm。
- 发行版：Alpine 3.24.4 EROFS（4,046,848 bytes，SHA-256 `9d6c94d4…ce961`），由构建脚本按 pin 下载，不提交二进制。
- 关键修复：
  - Workers Assets 对 EROFS 忽略 Range；Worker 增加同源 `/unkernel/alpine.erofs` 的 206/Content-Range 服务。
  - distro 启动的是 init 而非控制台 Shell；会话在启动后用 unkernel PTY 承载交互输入输出。
- 实测：
  - 启动进入 running，日志显示 `erofs (device wda): mounted`、`Welcome to Alpine Linux v3.24 on unkernel (aarch64)`；
  - 输入 `cat /etc/alpine-release; uname -m` 返回 `3.24.4` 和 `aarch64`；
  - Stop 后回到 idle。
- 边界：仍无共享文件、网络和检查点/持久化；v86 尚未删除。
