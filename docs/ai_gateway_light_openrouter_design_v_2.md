# AI Gateway V2 设计文档（轻包装 OpenRouter + 异步任务化）

## 1. 文档目标

本文档用于重新定义 AI 底座的架构边界。

本版设计明确放弃“重包装 OpenRouter”的思路，不再尝试将 OpenRouter 的请求与返回抽象成一套强平台化、自定义语义的统一协议；而是采用：

- **统一入口**：为多个上层应用提供唯一的 AI 接入地址
- **轻包装**：尽可能保留 OpenRouter 原始请求/响应语义
- **任务化**：支持长耗时异步任务、状态追踪、进度推送、页面切换后继续执行
- **治理优先**：补上鉴权、计费、日志、配额、审计、状态管理
- **演进兼容**：未来可增加第二条上游通道（例如 Google 官方 API），但不强行统一成最低公分母

本文档面向工程实现与 AI 协作实现，重点给出：
- 架构边界
- 技术选型
- 模块职责
- 请求路径与任务路径设计
- 数据流、状态流与费用统计思路
- 一期可落地范围

本文档不包含附录，不提供大段代码。

---

## 2. 核心设计立场

### 2.1 不重包装 OpenRouter

本项目的目标不是做一个“新的大模型平台协议”，也不是做一层会改写 OpenRouter 返回格式的中台。

本项目的目标更接近：

> 为多个应用提供一个统一、可治理、可异步、可追踪的 AI 调用入口；底层优先复用 OpenRouter，尽量保留 OpenRouter 原生请求/响应形式；平台只负责补齐 OpenRouter 之外的企业级能力。

因此，本版架构中：
- **OpenRouter 请求体尽量原样透传**
- **OpenRouter 响应体尽量原样返回**
- 平台不主动重新设计一整套 message schema 与 response schema 来替代 OpenRouter
- 平台只在必要场景增加“外层包裹信息”，例如：`job_id`、状态、计费汇总、错误追踪 ID

### 2.2 平台的价值不在“抽象模型能力”，而在“统一接入与治理”

平台重点解决的问题是：
- 多个应用从哪里统一调用 AI
- 如何鉴权与隔离不同应用
- 如何记录和汇总费用
- 如何支持流式输出
- 如何支持异步长任务
- 如何做进度推送
- 如何让页面切换后任务不中断
- 如何保留请求与结果审计
- 如何对接 Redis/PostgreSQL 进行状态管理

平台不重点解决的问题是：
- 把不同供应商的原生能力做成完全统一抽象
- 把所有 provider-native 的高级特性都折叠到一套自定义 schema 里
- 重新定义一套和 OpenRouter 不兼容的响应协议

### 2.3 OpenRouter 是一期主上游，不是唯一永久上游

一期设计里，**OpenRouter 是主上游**，原因包括：
- 你的应用位于中国，直接访问部分海外 AI 服务存在网络可达性问题
- 你希望把 AI 出口统一收敛到一个地方
- 你希望未来多个应用都只对接一处

但从架构上，不应把系统设计成“只能有 OpenRouter 一个上游”。

更合理的设计是：
- 一期：只实现 OpenRouter Adapter，且作为默认/唯一启用通道
- 二期：如网络条件、代理路径或海外部署条件允许，再增加 `Google Native Adapter` 或其他 Provider Adapter

也就是说：
- **实现上先单上游**
- **架构上保留多上游能力**

这样不会影响一期交付，但避免后期彻底推翻。

---

## 3. 目标与非目标

## 3.1 目标

本底座一期目标：

1. 提供统一的 AI 接入服务
2. 主通道对接 OpenRouter
3. 同时支持：
   - 同步请求
   - 流式请求（SSE / WebSocket）
   - 异步任务请求（job 模式）
4. 支持 PostgreSQL/Redis 记录 job 状态
5. 支持前端进度条与任务状态查询
6. 支持页面切换后任务继续执行
7. 支持费用统计与按应用归集
8. 支持多应用共享同一底座
9. 尽量透传 OpenRouter 原始能力与响应格式

## 3.2 非目标

一期不追求：

1. 自建复杂 Agent 平台
2. 自定义一整套模型无关 message schema
3. 对 OpenRouter 响应做深度标准化改写
4. 对 Google/OpenAI/Anthropic 的 provider-native 能力做统一抽象
5. 引入 Celery 等重型队列系统
6. 实现复杂的多步骤工作流编排

---

## 4. 设计原则

### 4.1 透传优先

能够直接透传给 OpenRouter 的请求参数，尽量不改写。

### 4.2 只补齐真正缺失的能力

平台只增加 OpenRouter 本身没有替你做好的事情：
- 应用鉴权
- job 状态
- 异步执行生命周期
- 费用归集
- 日志与审计
- 统一可观测性

### 4.3 前端连接与任务执行解耦

前端断连、切页、刷新页面，不应导致任务本身停止。

### 4.4 同步与异步双通道并存

短请求可直接同步返回；长请求应走 job 模式。

### 4.5 上游兼容但不强抽象

平台可支持多个上游，但不强制把它们揉成一模一样的协议。

### 4.6 一期优先工程简单性

优先使用：
- FastAPI
- async I/O
- PostgreSQL
- Redis
- SSE / WebSocket

避免过早引入：
- Celery
- RabbitMQ
- 复杂 workflow engine

---

## 5. 总体架构

## 5.1 架构概览

整体架构由以下几个部分组成：

1. **API Gateway（FastAPI）**
   - 提供统一 HTTP / SSE / WebSocket 接口
   - 承担鉴权、校验、路由、审计入口职责

2. **Job Manager**
   - 创建任务
   - 维护任务状态机
   - 协调同步/异步执行

3. **OpenRouter Adapter**
   - 负责与 OpenRouter 通信
   - 尽量原样转发请求与响应
   - 处理 streaming 与非 streaming

4. **Progress/Event Bus（Redis）**
   - 存储任务实时状态
   - 缓存进度事件
   - 支撑 SSE/WebSocket 推送

5. **Persistent Store（PostgreSQL）**
   - 持久化任务、请求、费用、审计日志

6. **Usage & Cost Recorder**
   - 从 OpenRouter 响应中提取 usage
   - 结合模型价格与搜索费用进行估算/记录

7. **Optional Future Provider Adapters**
   - 例如 Google Native Adapter
   - 一期不启用，但在代码结构上预留

---

## 6. 技术栈选择

## 6.1 Web 框架
- **FastAPI**

原因：
- 天然适合 async I/O
- 适合处理大量等待上游返回的请求
- 对 SSE/WebSocket 支持良好
- 对 Python AI 生态兼容性强

## 6.2 运行时
- **Python 3.12**
- **Uvicorn**

## 6.3 HTTP 客户端
- **httpx（异步）**

原因：
- 适合请求 OpenRouter
- 支持超时、连接池、流式读取

## 6.4 状态与缓存
- **Redis**

用途：
- job 实时状态
- 事件流缓冲
- 并发控制
- 短期去重与幂等控制
- 可选的 pub/sub

## 6.5 持久化数据库
- **PostgreSQL**

用途：
- job 主记录
- usage / cost 记录
- 审计日志
- 应用配置
- API key 元数据

## 6.6 数据校验
- **Pydantic v2**

用途：
- 请求参数校验
- 平台内部配置结构化
- 但不强行定义替代 OpenRouter 的完整 message schema

## 6.7 可观测性
- 结构化日志
- Prometheus（可选）
- OpenTelemetry（可选，建议预留）

---

## 7. 为什么采用“轻包装 + 任务化”

## 7.1 为什么不重包装 OpenRouter

如果对 OpenRouter 进行深度包装，理论上可以得到：
- 更统一的平台协议
- 更强的供应商无关性
- 更细的策略控制

但坏处是：
- 很容易丢失 OpenRouter 原始能力与语义
- 每次 OpenRouter 新增能力都要重新包装
- 会把平台做成一个维护成本很高的“自定义 LLM API”
- 上层应用调试时更难定位问题
- 以后如果加入 Google Native API，会发现原生能力难以塞进现有抽象

对于你的场景，这些代价都不值得。

## 7.2 为什么需要 job 模式

你已经明确提出了这几个需求：
- 请求可能很长
- 前端要显示进度条
- 前端切换页面后不能中断
- 多个应用要共用底座

这些需求都说明：
- 不能只依赖一条前端 HTTP 连接来代表任务生命周期
- 任务必须在服务端被显式建模
- 必须有 `job_id`
- 必须有状态持久化

因此 job 模式不是“可选增强”，而是本项目的核心能力之一。

## 7.3 为什么先不上 Celery

你当前的场景是：
- 单应用日活几十人
- 多数任务是 I/O 型：等 OpenRouter 返回，而不是本地 CPU 重计算
- 主要需求是异步执行、状态追踪和页面无关执行

这类场景下，先用：
- FastAPI
- async
- Redis/PostgreSQL 维护状态
- 独立 task runner 协程/轻量后台执行器

通常已经足够。

Celery 可以以后再上，但不应作为一期前提。

---

## 8. 系统边界

## 8.1 平台负责什么

平台负责：
- 应用鉴权
- 请求入口统一
- 上游路由选择
- job 生命周期管理
- 状态持久化
- 进度推送
- usage/cost 记录
- 基础限流与审计
- OpenRouter 请求代理与透传

## 8.2 平台不负责什么

平台不负责：
- 替业务定义统一 prompt 协议
- 改写 OpenRouter 标准返回为平台自定义返回
- 替业务统一所有模型供应商能力
- 自建复杂 agent plan / memory / workflow

## 8.3 上层应用负责什么

上层应用负责：
- 自己的 prompt 组织
- 自己的业务流程控制
- 自己的前端体验逻辑
- 如何消费同步响应 / SSE / job 结果

---

## 9. 接口设计思路

由于你不希望重包装 OpenRouter，本版接口设计分为两层：

### 9.1 透传接口层

目标：让上层应用尽量按 OpenRouter 习惯直接调用。

建议提供以下透传型接口：

- `POST /proxy/openrouter/chat/completions`
- `POST /proxy/openrouter/responses`
- `GET /proxy/openrouter/models`

这类接口的原则是：
- 请求体基本透传
- 响应体基本透传
- 平台仅补充：
  - 鉴权
  - request_id
  - usage 落库
  - 成本统计
  - 日志追踪

也就是说，对于同步和流式场景，你的底座更像一个“受控代理网关”。

### 9.2 任务接口层

目标：解决长任务、跨页面、进度条、异步执行问题。

建议提供：

- `POST /jobs/openrouter/chat/completions`
- `POST /jobs/openrouter/responses`
- `GET /jobs/{job_id}`
- `GET /jobs/{job_id}/events`（SSE）
- `WS /jobs/{job_id}/ws`（可选）
- `GET /jobs/{job_id}/result`
- `POST /jobs/{job_id}/cancel`（可选）

这层接口的行为是：
- 你提交的请求体仍尽量沿用 OpenRouter 原始格式
- 但外层多一层 job 管理包装
- 返回值不是 OpenRouter 原始结果，而是：
  - `job_id`
  - 初始状态
  - 查询地址

任务完成后，`/jobs/{job_id}/result` 返回 **OpenRouter 原始响应体** 或高度接近的原始响应体。

---

## 10. 同步、流式、异步三种路径

## 10.1 同步路径

适用于：
- 短请求
- 后台管理页的即时操作
- 不需要跨页面跟踪状态

流程：
1. 应用调用 `/proxy/openrouter/...`
2. FastAPI 验证应用身份
3. 将请求转发到 OpenRouter
4. 原样读取响应
5. 响应返回给调用方
6. 旁路记录 usage / cost / audit

特征：
- 最简单
- 开发成本最低
- 适合大多数常规调用

## 10.2 流式路径（SSE）

适用于：
- 聊天界面
- 用户要实时看到模型输出
- 需要边生成边显示

流程：
1. 应用调用 `/proxy/openrouter/...` 并设置 stream=true
2. FastAPI 与 OpenRouter 建立流式连接
3. 平台将上游 SSE chunk 原样转发给客户端
4. 同步将关键信息写入日志/状态缓存
5. 流结束后记录 usage

原则：
- 尽量保留 OpenRouter 的流式事件结构
- 不做额外事件重组

## 10.3 异步 job 路径

适用于：
- 长任务
- 复杂搜索
- 前端需进度条
- 页面切换/刷新后继续执行

流程：
1. 应用向 `/jobs/openrouter/...` 提交请求
2. 平台创建 `job_id`
3. 请求体持久化/缓存
4. 返回 `job_id`
5. 后台执行器开始调用 OpenRouter
6. 执行过程中把状态写入 Redis/PostgreSQL
7. 前端通过 SSE/WebSocket 或轮询看状态
8. 任务完成后结果落库/缓存
9. 应用通过 `/jobs/{job_id}/result` 获取上游原始结果

---

## 11. Job 模型设计

## 11.1 Job 的必要性

job 是服务端显式任务实体，不等同于某一条 HTTP 请求。

它存在的意义是：
- 让执行过程脱离浏览器连接
- 让任务可恢复、可追踪、可审计
- 让前端可以随时查询状态

## 11.2 Job 生命周期

建议状态机：
- `queued`
- `running`
- `streaming`（可选）
- `succeeded`
- `failed`
- `canceled`
- `expired`

## 11.3 Job 记录内容

PostgreSQL 中建议记录：
- `job_id`
- `app_id`
- `session_id`（可选）
- `upstream_type`（如 openrouter）
- `endpoint_type`（chat_completions / responses）
- `status`
- `request_payload`
- `response_payload`（可选持久化策略）
- `error_payload`
- `usage_payload`
- `cost_estimate`
- `created_at`
- `started_at`
- `finished_at`

Redis 中建议记录：
- 当前状态
- 当前阶段描述
- 最新进度百分比（若能估）
- SSE 临时事件队列
- 短期结果缓存

---

## 12. 进度推送设计

## 12.1 进度的本质

对于 LLM 调用，真正精确的百分比通常不可得，尤其是上游只是流式文本生成。

因此平台中的“进度”应设计为 **阶段进度 + 状态提示**，而不是绝对精确进度。

例如：
- `queued`
- `connecting_upstream`
- `request_sent`
- `waiting_first_chunk`
- `streaming_output`
- `finalizing`
- `completed`

### 12.2 SSE

推荐作为默认推送方式。

理由：
- 前端实现简单
- 与 OpenRouter streaming 心智模型接近
- 适合一对多页面消费

平台在 job SSE 中不需要模拟 OpenRouter 的所有细节事件，只需要推送：
- 状态变化
- 简单进度信息
- 完成通知
- 错误通知

### 12.3 WebSocket

作为可选能力保留。

适用于：
- 更复杂的交互界面
- 同一个页面同时订阅多个 job
- 未来需要双向控制

一期可以不优先实现。

---

## 13. OpenRouter 适配策略

## 13.1 请求透传策略

OpenRouter Adapter 的核心原则是：
- 尽量不重组请求体
- 不强行将 OpenRouter request 映射为自定义平台 request
- 平台只在代理层做有限控制

可以允许平台额外插入或覆盖的信息包括：
- Authorization（由平台注入）
- 可选 App 识别头
- 超时参数
- 某些强制治理策略（例如禁止某些模型）

除此之外，请求体尽量原样下发。

## 13.2 响应透传策略

响应体尽量直接返回给调用方。

平台只在以下情况下增加外层信息：
- 同步接口：可在 header 中加入 `X-Request-Id`
- job 接口：用 job 元数据包裹“结果获取流程”，但最终 result 接口返回原始响应

## 13.3 流式透传策略

如果上游是 SSE：
- 平台优先做原样 chunk 转发
- 不额外将 OpenRouter 的事件重新编码为平台自定义事件

只有在 job 事件流中，平台才推送自己的状态事件。

---

## 14. 关于 Google 官方 API 的位置

## 14.1 当前现实边界

你已经说明：
- 你过去的应用里已经调用过 Google 官方 API
- 但当前应用所在网络环境决定了你主要通过 OpenRouter 对外访问 AI

因此当前设计应以 OpenRouter 为主路径。

## 14.2 架构上如何预留 Google Native

虽然一期不实现，但结构上建议保留：
- `providers/openrouter_adapter.py`
- `providers/google_native_adapter.py`（预留）

但要注意：
- Google 官方 API 不应被错误地等同于 OpenRouter 的一个“子模式”
- 如果未来要接 Google Native，应该作为第二条明确的 provider path 引入

## 14.3 不建议的做法

不建议现在就强行设计一个统一抽象，把 OpenRouter 和 Google Native 的所有能力揉成一套字段。

这样只会提前引入复杂度，并且很快遇到 provider-native 能力无法对齐的问题。

---

## 15. 费用统计设计

## 15.1 为什么平台层仍然有价值

即使你不想包装 OpenRouter 响应，平台仍然能提供非常重要的一项价值：
- **统一计算和归集费用**

这也是多个应用共用同一底座时最需要的平台能力之一。

## 15.2 费用来源

一期主要包含两类：
1. 模型 token 费用
2. OpenRouter web search 费用

## 15.3 费用记录方式

对于每一次调用，平台应记录：
- app_id
- job_id（若有）
- model
- endpoint
- prompt_tokens
- completion_tokens
- total_tokens
- 搜索是否启用
- 搜索引擎
- 搜索结果数
- estimated_cost
- created_at

## 15.4 同步与异步下的记录时机

### 同步
响应返回后立即记录 usage/cost。

### 流式
流结束后记录最终 usage/cost；若中途异常，记录部分结果与错误原因。

### 异步 job
job 完成时记录；若失败也要记录失败状态和已消耗量（如果能获得）。

## 15.5 费用展示维度

平台后续可支持按以下维度汇总：
- 按 app
- 按模型
- 按天/周/月
- 按 endpoint 类型
- 按是否使用搜索

---

## 16. 鉴权与多应用接入

## 16.1 为什么需要平台级鉴权

因为多个应用共用底座，平台必须知道：
- 是哪个应用在调用
- 这个应用是否有权限使用某些模型
- 费用归属到谁

## 16.2 推荐做法

建议每个上层应用拥有：
- `app_id`
- `api_key`

平台根据 `app_id + api_key`：
- 鉴权
- 写 usage 记录
- 应用配额控制（如果后续需要）

## 16.3 不建议做法

不建议把 OpenRouter API key 分发给各业务应用。

所有业务应用都只应该知道“平台的 key”，不知道真正的 OpenRouter key。

---

## 17. 日志、审计与错误追踪

## 17.1 日志原则

每个请求/任务都应生成：
- `request_id`
- 可选 `job_id`
- `app_id`
- `upstream=openrouter`
- `endpoint_type`
- `status`
- `latency_ms`

## 17.2 审计内容

建议审计记录至少包含：
- 谁调用了
- 调了哪个上游接口
- 是否使用搜索
- 消耗了多少 token/费用
- 最终成功还是失败

是否保存完整 prompt/response，应允许配置。

## 17.3 错误定位

由于平台不深度改写 OpenRouter 返回，因此错误定位会更容易：
- 平台错误：鉴权、状态机、存储、任务管理问题
- 上游错误：OpenRouter 返回的错误

这正是轻包装的一大优势。

---

## 18. 并发与执行模型

## 18.1 并发来源

你这个系统的并发主要来自：
- 多个应用同时发起请求
- 多个用户同时等待模型返回
- 部分请求使用 streaming
- 部分请求走 job 模式

## 18.2 为什么 FastAPI + async 足够作为一期入口

因为绝大多数工作是：
- 接收 HTTP 请求
- 调用上游 HTTP API
- 等待上游返回
- 持续转发流式 chunk

这些都是典型的 I/O bound 工作，非常适合 async。

## 18.3 一期执行模型建议

一期建议：
- FastAPI 处理请求
- 使用异步 http client 访问 OpenRouter
- 使用 Redis/PostgreSQL 存储 job 状态
- 使用轻量后台执行器/协程池处理 job

不要在一期就引入：
- Celery
- 大规模分布式队列
- 复杂调度器

## 18.4 未来何时升级

当满足以下条件时，再考虑引入更重的任务系统：
- job 数量显著上升
- 单任务执行时间明显拉长
- 需要更强的失败重试和多节点恢复
- 需要定时任务和批量任务编排

---

## 19. 数据存储职责划分

## 19.1 PostgreSQL

适合存储：
- app 元数据
- API key 元数据
- job 主记录
- usage/cost 记录
- 审计日志

## 19.2 Redis

适合存储：
- job 当前状态
- 短期进度信息
- SSE 事件缓存
- 幂等键
- 并发控制计数器

## 19.3 为什么两者都需要

PostgreSQL 负责“持久、可查询、可统计”；
Redis 负责“快、实时、适合事件和状态缓存”。

对于 job 系统，这两者职责非常互补。

---

## 20. 部署形态

## 20.1 一期最小部署单元

建议至少包含：
- `api-gateway`（FastAPI）
- `postgres`
- `redis`

如果需要把 job 执行与 API 入口分离，可增加：
- `job-runner`

但一期也可以先由同一服务进程承担，只要代码结构上把职责拆开。

## 20.2 Docker 化原则

你的底座本身就要作为统一服务被多个应用调用，因此推荐从一开始就以 Docker 交付：
- 配置通过环境变量注入
- OpenRouter API key 只保存在服务端
- 日志输出 stdout/stderr
- 健康检查接口单独提供

---

## 21. 推荐模块划分

建议代码结构按“职责”而不是“供应商抽象”拆分：

- `api/`
  - 路由层
- `auth/`
  - 应用鉴权
- `jobs/`
  - job 创建、状态机、结果读取
- `providers/openrouter/`
  - OpenRouter HTTP 适配
- `usage/`
  - usage 提取、费用计算、聚合
- `storage/`
  - PostgreSQL / Redis 封装
- `streaming/`
  - SSE / WebSocket 推送
- `observability/`
  - 日志、metrics、trace

这样拆分的好处是：
- 轻包装思路很清晰
- 以后加 Google Native Adapter 也不会打乱整体结构

---

## 22. 一期推荐实现范围

一期建议只做这些：

### 必做
1. 应用鉴权
2. `/proxy/openrouter/chat/completions`
3. `/proxy/openrouter/responses`
4. `/jobs/openrouter/chat/completions`
5. `/jobs/openrouter/responses`
6. `/jobs/{job_id}`
7. `/jobs/{job_id}/events`
8. `/jobs/{job_id}/result`
9. usage/cost 记录
10. PostgreSQL/Redis 状态管理
11. SSE 支持
12. 结构化日志

### 可选但建议预留
1. `GET /proxy/openrouter/models`
2. WebSocket 任务事件订阅
3. 任务取消
4. 请求幂等键
5. 简单限流

### 暂不做
1. Celery
2. Google Native Adapter 正式接入
3. 复杂工作流编排
4. 平台级统一 prompt 系统
5. provider 能力标准化抽象

---

## 23. 最终结论

这版架构的核心不是“包装 OpenRouter”，而是：

> 用最小必要平台层，把 OpenRouter 变成一个可被多个企业应用安全、稳定、异步、可审计地复用的统一 AI 出口。

因此最终结论如下：

### 23.1 平台定位
- 不是重包装模型平台
- 是轻包装 AI Gateway
- 核心价值是统一入口与治理，而不是协议重定义

### 23.2 上游策略
- 一期主上游：OpenRouter
- 架构上保留未来接 Google Native 的位置
- 但不提前做强统一抽象

### 23.3 技术路线
- FastAPI + async
- PostgreSQL/Redis 管理 job 状态
- SSE 为主，WebSocket 可选
- 不上 Celery

### 23.4 接口路线
- 同步/流式接口：尽量透传 OpenRouter
- 长任务接口：用 job 层包裹 OpenRouter 调用
- result 返回尽量保留 OpenRouter 原始响应

### 23.5 平台价值
- 多应用统一入口
- 费用统计
- 任务持续执行
- 状态追踪
- 进度推送
- 审计与治理

这才是最符合你当前目标、复杂度最低、后续演进空间也最大的设计。

