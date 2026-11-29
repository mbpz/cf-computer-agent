# unkernel Phase 4 文件共享验收（2026-11-29）

- 正式站 `/environments`，管理员 `mini`，Alpine 3.24.4/aarch64。
- 实现：`MemoryFs` 挂载到客体 `/mnt/work`；文件协议 list/readText/saveText/mkdir/remove/rename/upload/download 直接操作该 host mount，保留路径、UTF-8、1 MiB 文本、20 MiB 上传/下载与冲突校验。
- 实测：
  - 终端执行 `echo shared-hello > /mnt/work/hello.txt`；
  - 文件面板“刷新”后出现 `hello.txt`，类型 `file`、13 bytes；
  - 点击“编辑”读到 `shared-hello`，编辑器可保存/另存。
- 检查点持久化：
  - 终端写入 `/mnt/work/keep.txt`；
  - 保存检查点、停止、恢复后 `cat /mnt/work/keep.txt` 仍返回 `workspace-persist`；
  - 检查点容器同时包含内核快照与 MemoryFs 文件，原 512 MiB 上限不变。
- 未完成：上传/下载/删除/重命名的浏览器 UI 回归；网络未接。
