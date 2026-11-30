# unkernel Phase 4 网络接线进展（2026-11-29）

- 新增 WISP ↔ unkernel `NetBackend` 适配和 `createUnkernelConnectorSession`，保留现有 authorize/renewTicket 契约；单测覆盖 OPEN/DATA/CLOSE、DNS 与关闭。
- 环境页新增本机连接器参数：端口、connector id、一次性配对码；只持久化端口与 connector id，配对码不保存。
- 启动流程：先 `owner.network(environment).connect(...)`，成功后把 `backend()` 传给 `runtime.start({net})`，再 `createKernel({net})`；停止/撤权经 runtime 的 `owner.disconnectEnvironment` 关闭。
- 正式站实测：
  - 留空连接器：离线启动 Alpine 成功；
  - 填入端口 9/虚构 connector/配对码：停留在“正在授权本机连接器”，超时后显示 `NETWORK_CANCELLED` 与“网络授权失败，VM 未启动”，VM 保持 idle；
  - 测试后已清除本地 connector 配置。
- 未完成：正式 connector 需要已安装的 Ed25519 验证密钥/策略与工作台 consume 端点；当前没有可用于成功拨号的正式 connector 配置，因此 DNS、禁私网、预算、断网和 `apk/git` 真实网络 E2E 未验。
