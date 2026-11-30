# unkernel 替换 v86 的执行计划

日期：2026-11-29
状态：Phase 0 已跑通；产品引擎替换未完成
决策：用 [unkernel](https://github.com/pithings/unkernel) 替换 v86，而不是并行维护两套引擎。

## Phase 0（已完成）

- 固定依赖：`unkernel@0.2.0-261128-df6d726`（MIT SDK，内核 GPL-2.0-or-later）。
- `tools/browser-vm/unkernel-spike.mjs` 在 Node 24 实际启动 Linux 7.3.4 wasm 内核：
  - JSPI/WebAssembly 能力检查通过；
  - `uname -a` 返回 `Linux unkernel ... aarch64`；
  - `sh` 与 PTY `spawn` 可执行并回收输出；
  - 首次启动约 170 ms（base shell，无发行版）。
- `npm run test:browser-vm:unkernel-spike` 可复跑；该脚本是引擎探针，不是产品验收。
- `tools/browser-vm/unkernel-browser/` 浏览器 Spike 已用 Ego 实际启动：JSPI 通过、`running` 状态、控制台输出内核启动日志，输入 `uname -a` 返回真实内核版本；这是开发 Spike，不是产品 `/environments`。运行：`npm run dev:browser-vm:unkernel`（127.0.0.1:5199）。

## 与现有 v86 实现的映射

| 现有部件 | unkernel 对应 | 替换要点 |
| --- | --- | --- |
| `v86` + BIOS/ISO 六个固定镜像 | `unkernel.wasm` + 自托管 Alpine/Debian EROFS | 删除 v86 引擎与 BIOS/ISO 下载；镜像改为 HTTP range 托管并固定 size/SHA-256 |
| `prepareAlpineIso` / 串口终端 | `createKernel`、`exec`、`spawn`、PTY | 统一成 `AccountVmRuntime` 的 session：`ready`、`write`、`onOutput`、`close` |
| v86 9p 文件适配器 | `mounts` + `MemoryFs`/`Fs` 9p | 文件面板改用 unkernel 的 host mount；保留现有大小/路径/冲突边界 |
| v86 检查点 | `vm.snapshot({stop:true})` + `decode/encodeSnapshot` | 检查点身份改用 unkernel fingerprint、CPU 数、内存/设备/磁盘身份；先验 256 MiB 配置是否满足 512 MiB 产品上限 |
| v86 虚拟网卡 + WISP/本机连接器 | `net` 自定义 backend 或 `wispBackend` | 用现有 connector 的 connect/lookup 实现 custom backend；不恢复旧 TCP 会话 |
| v86 Worker/生命周期 | unkernel WorkerKernel（可选） | 先主线程/单 CPU 跑通，再开 `worker:true`；SMP 需 COOP/COEP |
| `workspace.vm` 权限/环境元数据 | 不变 | 继续走现有 D1 环境 API 和身份边界 |

## 后续阶段

1. **Phase 1 · 会话适配器（已完成）**：`unkernel-session.mjs` 已接入 `AccountVmRuntime`，产品页提供 Start/Stop、控制台输出和命令输入；正式站已验证 base shell 启动与 `uname -a`。CSP 已加入 `wasm-unsafe-eval`。文件、网络、检查点仍按后续 Phase 接入。
2. **Phase 2 · 镜像与构建（已完成）**：Vite 托管 unkernel SDK/wasm；`scripts/fetch-unkernel-distro.mjs` 按固定 size/SHA-256 拉取 Alpine EROFS；Worker 提供 Range 路由；PTY 已验证 Alpine 3.24.4/aarch64 交互。
3. **Phase 3 · 检查点（已完成）**：`snapshot({commit, hold: continue})` 保存并保持客机运行；`createKernel({restore})` 恢复；两代 IndexedDB 存储绑定成员/环境、校验 identity/size/SHA-256；已验证停止后恢复与刷新后恢复。
4. **Phase 4 · 文件与网络（进行中）**：MemoryFs 已挂载到客体 `/mnt/work` 并接回文件面板，list/read/save/mkdir/remove/rename/upload/download 经 host mount 工作；已实测终端写入、列表与编辑器读取。检查点内 MemoryFs 文件已持久化并实测恢复；WISP NetBackend、connector session 与环境页授权流程已接入，失败路径已验证；正式 connector 密钥/策略下的真实 DNS/出站 E2E 与完整文件 UI 回归仍待完成。
5. **Phase 5 · 验收与移除 v86**：用 Ego 在正式/隔离域名跑环境创建→启动→终端→文件→保存/恢复→停止→删除；通过后删除 `v86` 依赖、BIOS/ISO 固定资产和对应测试，更新 G0 证据与功能清单。未通过前保留 v86 作为仅开发回退，不发布双引擎。

## 必须保留的安全边界

- 不改成远程 VM；Linux 仍在访问者浏览器内。
- 不把 unkernel 的网络能力直接暴露为公共代理；继续用成员授权、一次性票据、域名/IP/端口/预算策略。
- 不把 10 MB 内核资产或发行版镜像提交进仓库；走固定版本制品与摘要。
- 快照可能包含访客凭据/私有文件，继续按现有检查点加密与账户隔离处理。
