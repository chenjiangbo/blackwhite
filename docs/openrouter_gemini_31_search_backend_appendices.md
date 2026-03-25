# OpenRouter + Gemini 3.1 搜索型 AI 后台底座附录文档

## 文档定位

本文档是《OpenRouter + Gemini 3.1 搜索型 AI 后台底座详细设计文档》的独立附录，面向工程实现与 AI 协作实现。

目标：
- 提供可直接落地的接口约定
- 提供 OpenRouter 字段映射规范
- 提供容器化部署的参考骨架
- 提供统一错误码与治理策略
- 提供配额与成本控制矩阵

本文档不追求大量示例代码，但要求具备足够的精确性，以便：
- 实现 AI 能按文档生成代码
- 工程师能据此评审接口与边界
- 后续演进时有清晰的兼容规则

---

# 附录 A：平台请求/响应 JSON Schema 设计

## A.1 设计原则

平台对外暴露的 API Schema 应遵循以下原则：

1. **稳定优先**
   不应将 OpenRouter 原始字段直接暴露给业务方。

2. **供应商无关**
   Schema 应是平台 canonical schema，而不是某一家 LLM Provider 的 schema。

3. **逐步扩展**
   所有字段应尽量向后兼容。新增字段只增不改，旧字段不轻易删除。

4. **支持治理**
   Schema 必须容纳：
   - 追踪信息
   - 配额信息
   - 成本信息
   - 搜索信息
   - 结构化输出控制

5. **支持流式与非流式统一语义**
   无论 non-stream 还是 SSE stream，最终都应能映射到一致的响应结构。

---

## A.2 核心对象概览

平台 API 涉及以下核心对象：

- `ChatRequest`
- `ChatMessage`
- `ChatResponse`
- `UsageInfo`
- `SearchInfo`
- `Citation`
- `StructuredOutputConfig`
- `StreamEvent`
- `ErrorResponse`

---

## A.3 ChatMessage Schema

### A.3.1 语义
用于表达对话消息。平台内部与外部统一使用此结构。

### A.3.2 推荐结构

```json
{
  "role": "user",
  "content": [
    {
      "type": "text",
      "text": "请帮我总结今天 AI 行业的三条新闻"
    }
  ],
  "name": "optional-name",
  "metadata": {
    "source": "web-app"
  }
}
```

### A.3.3 字段定义

#### `role`
允许值：
- `system`
- `user`
- `assistant`
- `tool`

说明：
- 一期只要求稳定支持 `system` / `user` / `assistant`
- `tool` 为二期 function calling 预留

#### `content`
类型：数组

每个元素可为：
- `text`
- `image_url`（预留）
- `file_ref`（预留）

一期建议最少支持：
- `text`

#### `name`
可选。用于多角色、多代理或工具名标识。

#### `metadata`
可选。平台不参与模型语义，但可用于审计、调试、埋点。

---

## A.4 ChatRequest Schema

### A.4.1 语义
平台统一聊天请求对象。

### A.4.2 推荐结构

```json
{
  "app_id": "crm-assistant",
  "session_id": "sess_01HXYZ...",
  "user_id": "u_12345",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "帮我检索最近关于 OpenRouter Gemini 搜索成本的信息"
        }
      ]
    }
  ],
  "profile": "economy-search",
  "search_mode": "auto",
  "response_mode": "text",
  "temperature": 0.2,
  "max_output_tokens": 2048,
  "stream": false,
  "metadata": {
    "channel": "internal-admin"
  }
}
```

### A.4.3 字段定义

#### `app_id`
类型：string，必填

说明：
- 标识调用该平台的上层应用
- 用于策略选择、配额管理、审计归属

#### `session_id`
类型：string，必填

说明：
- 对话会话 ID
- 平台不要求会话内容必然持久化，但需用于链路归并

#### `user_id`
类型：string，可选

说明：
- 用于业务侧用户归属、细粒度配额与审计
- 平台不依赖此字段做核心鉴权

#### `messages`
类型：array，必填

约束：
- 至少 1 条消息
- 顺序保留原始会话顺序
- system 消息最多建议 1 条显式透传，更多系统约束应放入平台 Prompt Builder

#### `profile`
类型：string，必填

建议取值：
- `economy-search`
- `quality-search`
- `tool-heavy`
- `custom`

说明：
- 这是平台抽象出的“能力档位”
- 不等于底层模型名

#### `search_mode`
类型：string，默认 `auto`

建议取值：
- `auto`
- `on`
- `off`
- `deep`

说明：
- `auto`：由平台分类器/策略判断是否联网
- `on`：强制启用默认搜索
- `off`：强制关闭搜索
- `deep`：启用增强搜索策略

#### `response_mode`
类型：string，默认 `text`

建议取值：
- `text`
- `json`

说明：
- `json` 表示请求结构化输出

#### `structured_output`
类型：object，可选

用于 JSON 输出配置，详见 A.5。

#### `temperature`
类型：number，可选

约束建议：
- 最小 0
- 最大 2
- 平台可根据 profile 强制裁剪

#### `max_output_tokens`
类型：integer，可选

建议：
- 平台设置硬上限
- 若未提供，取 profile 默认值

#### `stream`
类型：boolean，默认 false

说明：
- true 时走 SSE
- 响应事件结构见 A.10

#### `metadata`
类型：object，可选

说明：
- 透传型元数据
- 不进入模型主语义
- 可用于日志和链路分析

---

## A.5 StructuredOutputConfig Schema

### A.5.1 语义
定义结构化输出行为。

### A.5.2 推荐结构

```json
{
  "name": "search_summary",
  "schema": {
    "type": "object",
    "properties": {
      "summary": {"type": "string"},
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "title": {"type": "string"},
            "source": {"type": "string"}
          },
          "required": ["title", "source"]
        }
      }
    },
    "required": ["summary", "items"]
  },
  "strict": true
}
```

### A.5.3 字段定义

#### `name`
结构化结果名称。

#### `schema`
JSON Schema 对象。

#### `strict`
布尔值。

说明：
- `true`：平台应优先用严格结构化输出
- `false`：允许模型近似输出，平台再做校验/修复

---

## A.6 ChatResponse Schema

### A.6.1 推荐结构

```json
{
  "request_id": "req_01HXYZ...",
  "session_id": "sess_01HXYZ...",
  "output_text": "这里是模型最终回答",
  "output_json": null,
  "citations": [],
  "usage": {
    "prompt_tokens": 1200,
    "completion_tokens": 350,
    "total_tokens": 1550,
    "estimated_llm_cost": 0.012,
    "estimated_search_cost": 0.02,
    "estimated_total_cost": 0.032
  },
  "model": {
    "profile": "economy-search",
    "requested_model": "google/gemini-3.1-flash-lite-preview",
    "actual_model": "google/gemini-3.1-flash-lite-preview",
    "provider": "openrouter"
  },
  "search": {
    "enabled": true,
    "mode": "auto",
    "engine": "exa",
    "results_requested": 5,
    "results_used": 5
  },
  "finish_reason": "stop",
  "latency_ms": 2840,
  "created_at": "2026-03-25T10:30:00Z",
  "metadata": {
    "trace_id": "trace_abc123"
  }
}
```

### A.6.2 字段定义

#### `request_id`
平台生成的唯一请求 ID。

#### `session_id`
与请求保持一致。

#### `output_text`
文本回答；若为 JSON-only 任务，仍建议保留原始文本版本以便调试。

#### `output_json`
结构化输出对象；非 JSON 模式可为空。

#### `citations`
引用数组；若无引用可为空数组。

#### `usage`
详见 A.7。

#### `model`
记录平台 profile、请求模型与实际使用模型。

#### `search`
记录搜索行为信息。

#### `finish_reason`
建议值：
- `stop`
- `length`
- `tool_call`
- `content_filter`
- `error`
- `timeout`

#### `latency_ms`
整次请求平台端耗时。

#### `metadata`
可存 trace、route、policy version 等信息。

---

## A.7 UsageInfo Schema

### 推荐结构

```json
{
  "prompt_tokens": 1200,
  "completion_tokens": 350,
  "total_tokens": 1550,
  "estimated_llm_cost": 0.012,
  "estimated_search_cost": 0.02,
  "estimated_total_cost": 0.032,
  "currency": "USD"
}
```

### 字段说明

- `prompt_tokens`：输入 tokens
- `completion_tokens`：输出 tokens
- `total_tokens`：总 token
- `estimated_llm_cost`：模型估算成本
- `estimated_search_cost`：搜索估算成本
- `estimated_total_cost`：合计估算成本
- `currency`：默认 USD

说明：
- 这是“近实时估算”，不是最终账单对账结果

---

## A.8 SearchInfo Schema

### 推荐结构

```json
{
  "enabled": true,
  "mode": "deep",
  "engine": "exa",
  "results_requested": 8,
  "results_used": 7,
  "include_domains": ["openrouter.ai", "ai.google.dev"],
  "exclude_domains": ["reddit.com"]
}
```

### 字段说明

- `enabled`：是否启用搜索
- `mode`：平台搜索模式
- `engine`：实际搜索引擎
- `results_requested`：请求的结果数
- `results_used`：平台记录的实际结果数
- `include_domains`：可选白名单
- `exclude_domains`：可选黑名单

---

## A.9 Citation Schema

### 推荐结构

```json
{
  "index": 1,
  "title": "OpenRouter Web Search Docs",
  "url": "https://openrouter.ai/docs/guides/features/plugins/web-search",
  "domain": "openrouter.ai",
  "snippet": "OpenRouter supports web search via the web plugin..."
}
```

说明：
- 平台对外可返回标准化引用
- URL 可由业务方用于展示跳转
- 若底层 provider 返回的引用信息不完整，平台应允许降级为空

---

## A.10 SSE StreamEvent Schema

### A.10.1 事件类型
建议定义以下事件：
- `meta`
- `delta`
- `citation`
- `usage`
- `done`
- `error`

### A.10.2 示例

#### `meta`
```json
{
  "event": "meta",
  "data": {
    "request_id": "req_...",
    "session_id": "sess_...",
    "profile": "economy-search",
    "search_enabled": true
  }
}
```

#### `delta`
```json
{
  "event": "delta",
  "data": {
    "text": "这是增量文本"
  }
}
```

#### `citation`
```json
{
  "event": "citation",
  "data": {
    "index": 1,
    "title": "OpenRouter Docs",
    "url": "https://openrouter.ai/..."
  }
}
```

#### `usage`
```json
{
  "event": "usage",
  "data": {
    "prompt_tokens": 1200,
    "completion_tokens": 350,
    "estimated_total_cost": 0.032
  }
}
```

#### `done`
```json
{
  "event": "done",
  "data": {
    "finish_reason": "stop",
    "latency_ms": 2840
  }
}
```

#### `error`
```json
{
  "event": "error",
  "data": {
    "code": "UPSTREAM_TIMEOUT",
    "message": "Upstream provider timeout"
  }
}
```

---

## A.11 ErrorResponse Schema

### 推荐结构

```json
{
  "error": {
    "code": "POLICY_SEARCH_DISABLED",
    "message": "Search is disabled for this application",
    "request_id": "req_01HXYZ...",
    "retryable": false,
    "details": {
      "app_id": "crm-assistant"
    }
  }
}
```

### 字段说明
- `code`：平台错误码
- `message`：面向客户端的可读信息
- `request_id`：链路追踪
- `retryable`：是否建议客户端重试
- `details`：非必需附加上下文

---

## A.12 兼容性规则

1. 新增字段必须是 optional 或有默认值。
2. 删除字段必须经过至少一个版本弃用周期。
3. `profile`、`search_mode` 等枚举新增值不得破坏旧值语义。
4. SSE 新事件类型允许客户端忽略，不得要求旧客户端必须理解。

---

# 附录 B：OpenRouter 字段映射表

## B.1 目标

将平台 canonical schema 映射为 OpenRouter 请求/响应格式，并约束哪些字段可以、哪些字段不能透传。

映射原则：
- 平台对外的字段语义稳定
- OpenRouter 特定字段仅存在于 Adapter 层
- 不把 provider-specific 结构散落到业务层

---

## B.2 请求映射总览

| 平台字段 | OpenRouter 字段 | 是否一对一 | 说明 |
|---|---|---:|---|
| `messages` | `messages` | 是 | 内容需在 Adapter 中标准化 |
| `profile` | `model` / `models` | 否 | 由 Model Router 决定具体模型与 fallback |
| `search_mode` | `plugins` | 否 | 由 Search Policy 转为 web plugin |
| `response_mode=json` | `response_format` | 否 | 需结合 structured_output 配置 |
| `structured_output` | `response_format.json_schema` | 否 | 需 Adapter 构造 |
| `temperature` | `temperature` | 是 | 平台可做裁剪 |
| `max_output_tokens` | `max_tokens` 或等价字段 | 近似 | 需根据 OpenRouter/OpenAI 风格参数映射 |
| `stream` | `stream` | 是 | true 时采用流式 |
| `metadata` | 不直接透传 | 否 | 主要留在平台内部日志 |

---

## B.3 profile → model / models 映射

### 建议规则

#### `economy-search`
- `model`: `google/gemini-3.1-flash-lite-preview`
- `models`: 可配置 fallback 列表

#### `quality-search`
- `model`: `google/gemini-3.1-pro-preview`
- `models`: 可配置 fallback 列表

#### `tool-heavy`
- `model`: `google/gemini-3.1-pro-preview-customtools`
- `models`: 未来扩展

### 规则说明
- `profile` 永远不向客户端暴露底层细粒度模型路由细节
- `models[]` 由平台决定，业务方不直接控制

---

## B.4 search_mode → plugins 映射

### `search_mode=off`
不注入 `plugins`

### `search_mode=on`
注入：

```json
{
  "plugins": [
    {
      "id": "web",
      "engine": "exa",
      "max_results": 5
    }
  ]
}
```

### `search_mode=deep`
注入：

```json
{
  "plugins": [
    {
      "id": "web",
      "engine": "exa",
      "max_results": 8,
      "search_prompt": "optional platform-generated search guidance"
    }
  ]
}
```

### `search_mode=auto`
- 先经过 Search Policy 分类
- 决定映射到 `off` 或 `on`

### 重要约束
- 对 Gemini 场景默认不要生成 `engine: native`
- 除非平台未来经实测与白名单配置确认可用

---

## B.5 response_mode / structured_output → response_format 映射

### 文本模式
平台不主动构造 `response_format`

### JSON 模式
若请求提供 schema：

```json
{
  "response_format": {
    "type": "json_schema",
    "json_schema": {
      "name": "search_summary",
      "strict": true,
      "schema": { ... }
    }
  }
}
```

### 失败兜底
如果上游不返回完全合法 JSON：
- 非 strict：平台尝试修复/校验
- strict：平台直接报 `STRUCTURED_OUTPUT_VALIDATION_FAILED`

---

## B.6 messages 映射细则

### 文本消息
平台：
```json
{
  "role": "user",
  "content": [{"type": "text", "text": "hello"}]
}
```

映射到 OpenRouter：
```json
{
  "role": "user",
  "content": "hello"
}
```
或必要时映射为多模态 content array，由 Adapter 负责。

### system 消息
- 若业务传入 system message，应与平台 Prompt Builder 合并
- 不建议简单堆叠多个 system message 到上游
- 平台应在最终请求中控制系统消息数量与顺序

---

## B.7 不建议透传的字段

以下字段不建议直接让业务方控制：
- `plugins`
- `provider`
- `models`
- `route`
- `zdr`
- OpenRouter 特定 header
- 原始工具调用 schema

理由：
- 避免平台治理失效
- 避免成本失控
- 避免不同业务应用耦合供应商细节

---

## B.8 响应映射

| OpenRouter/上游信息 | 平台字段 | 说明 |
|---|---|---|
| content | `output_text` | 主回答文本 |
| usage | `usage.*` | 提取 token 和估算成本 |
| finish_reason | `finish_reason` | 直接映射或标准化 |
| model/provider metadata | `model.*` | 记录实际使用信息 |
| search annotations / citations | `citations[]` | 标准化引用列表 |
| raw response | 不对外直接暴露 | 仅内部日志保存 |

---

## B.9 错误映射

### OpenRouter / 上游 4xx
映射为：
- `BAD_REQUEST`
- `UNAUTHORIZED`
- `QUOTA_EXCEEDED`
- `POLICY_REJECTED`

### 上游 5xx / timeout
映射为：
- `UPSTREAM_ERROR`
- `UPSTREAM_TIMEOUT`
- `UPSTREAM_UNAVAILABLE`

### 结构化输出失败
映射为：
- `STRUCTURED_OUTPUT_VALIDATION_FAILED`

---

## B.10 Adapter 实现约束

1. 所有 OpenRouter JSON 拼装只允许存在于 `adapters/openrouter/mapper.py` 等专门模块。
2. 业务层不允许直接判断 `plugins`、`models`、`response_format` 的结构。
3. 若 OpenRouter 字段未来变动，优先改 Adapter，不扩散到上层。

---

# 附录 C：Docker Compose 参考样例与部署约定

## C.1 目标

提供一套最小可用的本地/测试环境容器编排骨架，以支持：
- API 服务
- Redis
- PostgreSQL
- 可选 worker
- 可选监控组件

本文不提供大量具体 shell 命令，而提供编排结构与部署约定。

---

## C.2 推荐服务清单

### 1. `ai-gateway`
职责：
- FastAPI 主服务
- 网关、路由、策略、OpenRouter Adapter

### 2. `redis`
职责：
- 配额计数
- 缓存
- 幂等控制
- 熔断状态

### 3. `postgres`
职责：
- 审计
- 请求元数据
- usage 记录
- 配置表

### 4. `worker`（可选）
职责：
- 异步落库
- 统计聚合
- 后续 RAG/索引任务

### 5. `prometheus`（可选）
职责：
- 指标抓取

### 6. `grafana`（可选）
职责：
- 指标展示

---

## C.3 目录约定

建议仓库目录如下：

```text
project-root/
  app/
  infra/
    docker/
    compose/
  config/
  migrations/
  scripts/
  tests/
  .env.example
  docker-compose.yml
  Dockerfile
```

说明：
- `infra/docker/`：镜像构建相关文件
- `infra/compose/`：多环境 compose 覆盖文件
- `config/`：YAML 配置模板
- `migrations/`：数据库迁移

---

## C.4 基础 compose 结构（示意）

```yaml
services:
  ai-gateway:
    build:
      context: .
      dockerfile: Dockerfile
    env_file:
      - .env
    ports:
      - "8080:8080"
    depends_on:
      - redis
      - postgres

  redis:
    image: redis:7

  postgres:
    image: postgres:16

  worker:
    build:
      context: .
      dockerfile: Dockerfile
    command: worker
    env_file:
      - .env
    depends_on:
      - redis
      - postgres
```

说明：
- 这里只作为骨架，不是最终完整生产配置
- 生产环境应进一步拆分网络、健康检查、资源限制、日志策略

---

## C.5 环境变量约定

### 平台核心
- `APP_ENV`
- `APP_NAME`
- `APP_PORT`
- `LOG_LEVEL`

### OpenRouter
- `OPENROUTER_API_KEY`
- `OPENROUTER_BASE_URL`
- `OPENROUTER_TIMEOUT_SECONDS`
- `OPENROUTER_STREAM_TIMEOUT_SECONDS`

### Redis
- `REDIS_URL`

### PostgreSQL
- `DATABASE_URL`

### 可观测性
- `OTEL_EXPORTER_OTLP_ENDPOINT`
- `METRICS_ENABLED`
- `TRACE_SAMPLING_RATIO`

### 平台策略
- `DEFAULT_PROFILE`
- `DEFAULT_SEARCH_ENGINE`
- `DEFAULT_SEARCH_MAX_RESULTS`
- `DAILY_SEARCH_BUDGET_USD`
- `MAX_OUTPUT_TOKENS_HARD_LIMIT`

---

## C.6 Dockerfile 约定

建议原则：

1. **多阶段构建**
   - builder stage 安装依赖
   - runtime stage 精简镜像

2. **非 root 用户运行**
   降低容器风险面。

3. **显式 health check**
   提供 `/v1/health` 与 `/v1/ready`。

4. **镜像不可写最小化**
   对运行期目录做最小必要写入。

5. **时区与编码一致**
   统一 UTF-8，日志使用 UTC。

---

## C.7 启动顺序与依赖

建议依赖顺序：
1. `postgres`
2. `redis`
3. 数据库 migration job
4. `ai-gateway`
5. `worker`
6. `prometheus` / `grafana`

说明：
- migration 应独立于应用启动逻辑
- 不建议每次服务启动时自动做不可控 schema 变更

---

## C.8 本地开发约定

建议提供：
- `docker-compose.yml`：默认开发环境
- `docker-compose.observability.yml`：附加监控
- `.env.example`：最小环境变量模板

开发模式下应满足：
- 一条命令启动核心依赖
- API 服务支持代码热重载（可选）
- 可通过 curl / Postman / 内部测试页面直接验证

---

## C.9 生产部署约定

即便当前只用 Docker，也建议提前遵守这些约束：

1. 配置通过环境变量/Secret 注入
2. 日志输出 stdout/stderr，不写本地文件
3. 数据库与 Redis 使用托管服务或独立持久卷
4. 应用多副本无状态化
5. 配额、熔断、会话索引依赖 Redis，而不是本地内存

---

## C.10 健康检查与就绪检查

### `/v1/health`
仅表示进程存活。

### `/v1/ready`
表示：
- 配置已加载
- Redis 连通
- PostgreSQL 连通
- OpenRouter 基础配置存在

注意：
- `ready` 不要求每次都实时探测 OpenRouter 可用性
- 避免 readiness 依赖外部第三方瞬时波动

---

## C.11 持久化与备份

### PostgreSQL
必须持久化。

### Redis
按用途选择：
- 若仅配额缓存，可接受较弱持久化
- 若承担会话/任务状态，需要更强持久化策略

### 日志/审计
建议集中式收集，不依赖容器本地磁盘。

---

# 附录 D：错误码设计

## D.1 设计原则

1. 错误码必须稳定
2. 面向客户端可分类
3. 可明确区分：
   - 参数问题
   - 权限问题
   - 策略问题
   - 上游问题
   - 内部错误
4. 必须标识是否可重试

---

## D.2 错误码分类

建议前缀：
- `REQ_`：请求/参数错误
- `AUTH_`：认证/授权错误
- `POLICY_`：策略拒绝
- `QUOTA_`：配额/预算错误
- `UPSTREAM_`：上游错误
- `STRUCT_`：结构化输出错误
- `INTERNAL_`：平台内部错误

---

## D.3 错误码清单

### 请求类

#### `REQ_INVALID_JSON`
- HTTP：400
- 含义：请求体不是合法 JSON
- retryable：false

#### `REQ_SCHEMA_VALIDATION_FAILED`
- HTTP：400
- 含义：请求结构不符合平台 schema
- retryable：false

#### `REQ_UNSUPPORTED_PROFILE`
- HTTP：400
- 含义：请求的 profile 不存在或未开放
- retryable：false

#### `REQ_UNSUPPORTED_SEARCH_MODE`
- HTTP：400
- 含义：搜索模式非法
- retryable：false

#### `REQ_TOO_MANY_MESSAGES`
- HTTP：400
- 含义：消息数量超过平台限制
- retryable：false

#### `REQ_MAX_OUTPUT_TOKENS_EXCEEDED`
- HTTP：400
- 含义：请求的输出 token 超过硬限制
- retryable：false

---

### 认证与授权类

#### `AUTH_MISSING_CREDENTIALS`
- HTTP：401
- 含义：缺少认证头
- retryable：false

#### `AUTH_INVALID_API_KEY`
- HTTP：401
- 含义：API key 非法
- retryable：false

#### `AUTH_APP_DISABLED`
- HTTP：403
- 含义：应用被停用
- retryable：false

#### `AUTH_TENANT_DISABLED`
- HTTP：403
- 含义：租户被停用
- retryable：false

---

### 策略类

#### `POLICY_SEARCH_DISABLED`
- HTTP：403
- 含义：该 app / tenant 不允许联网搜索
- retryable：false

#### `POLICY_PROFILE_NOT_ALLOWED`
- HTTP：403
- 含义：该 app 无权使用该 profile
- retryable：false

#### `POLICY_DOMAIN_NOT_ALLOWED`
- HTTP：403
- 含义：请求包含不允许的域名白名单/黑名单控制
- retryable：false

#### `POLICY_REQUEST_BLOCKED`
- HTTP：403
- 含义：被平台安全/内容策略阻断
- retryable：false

---

### 配额与预算类

#### `QUOTA_RATE_LIMITED`
- HTTP：429
- 含义：请求速率超限
- retryable：true

#### `QUOTA_CONCURRENCY_LIMITED`
- HTTP：429
- 含义：并发数超限
- retryable：true

#### `QUOTA_DAILY_SEARCH_LIMIT_EXCEEDED`
- HTTP：429
- 含义：每日搜索次数超限
- retryable：false

#### `QUOTA_DAILY_BUDGET_EXCEEDED`
- HTTP：429
- 含义：每日预算已耗尽
- retryable：false

#### `QUOTA_SOFT_BUDGET_REDUCED`
- HTTP：200 或响应 metadata
- 含义：未报错，但平台已自动降级 profile 或搜索深度
- retryable：n/a

---

### 上游类

#### `UPSTREAM_TIMEOUT`
- HTTP：504
- 含义：OpenRouter 或其上游超时
- retryable：true

#### `UPSTREAM_UNAVAILABLE`
- HTTP：503
- 含义：OpenRouter 或 provider 暂不可用
- retryable：true

#### `UPSTREAM_BAD_REQUEST`
- HTTP：502 或 400 映射
- 含义：平台向上游发出的请求被拒绝，通常是映射错误或不兼容字段
- retryable：false

#### `UPSTREAM_PROVIDER_ERROR`
- HTTP：502
- 含义：上游 provider 返回异常
- retryable：true

---

### 结构化输出类

#### `STRUCT_SCHEMA_MISSING`
- HTTP：400
- 含义：声明 `response_mode=json` 但未提供必要 schema
- retryable：false

#### `STRUCT_VALIDATION_FAILED`
- HTTP：422
- 含义：模型输出不符合 schema
- retryable：视 strict 而定，默认 false

#### `STRUCT_REPAIR_FAILED`
- HTTP：422
- 含义：平台尝试修复 JSON 失败
- retryable：false

---

### 内部类

#### `INTERNAL_CONFIG_ERROR`
- HTTP：500
- 含义：平台配置异常
- retryable：false

#### `INTERNAL_STORAGE_ERROR`
- HTTP：500
- 含义：数据库或缓存写入异常
- retryable：视场景而定，默认 false

#### `INTERNAL_UNKNOWN_ERROR`
- HTTP：500
- 含义：未分类内部错误
- retryable：false

---

## D.4 客户端处理建议

### 可重试错误
- `QUOTA_RATE_LIMITED`
- `QUOTA_CONCURRENCY_LIMITED`
- `UPSTREAM_TIMEOUT`
- `UPSTREAM_UNAVAILABLE`
- `UPSTREAM_PROVIDER_ERROR`

### 不可重试错误
- 所有 schema/参数/权限/策略类错误
- 预算耗尽类错误

客户端 SDK 应根据 `retryable` 字段决定是否重试，而不是仅靠 HTTP 状态码。

---

## D.5 SSE 错误约定

流式接口出现错误时：
1. 发送 `event: error`
2. `data` 中包含标准错误对象
3. 立即结束流

不得在错误后继续发送 `done` 事件。

---

# 附录 E：配额与成本策略矩阵

## E.1 目标

定义平台在多租户、多应用、多档位模型与搜索成本场景下的统一治理策略。

该矩阵应支持：
- 按 app 管控
- 按 tenant 管控
- 按 profile 管控
- 按搜索深度管控
- 按预算自动降级

---

## E.2 治理维度

平台建议至少对以下维度建模：

1. **请求速率**
2. **并发上限**
3. **每日请求数**
4. **每日搜索次数**
5. **每日预算**
6. **允许的 profile**
7. **允许的 search_mode**
8. **最大输出 tokens**
9. **是否允许 deep-search**
10. **是否允许结构化输出**

---

## E.3 策略层级

建议从高到低：
1. 平台全局硬限制
2. 租户限制
3. 应用限制
4. 请求级声明

计算规则：
- 取更严格者
- 请求级不能突破上层限制

---

## E.4 示例矩阵

| 级别 | profile | search_mode | RPM | 并发 | 日搜索次数 | 日预算 | 最大输出 tokens | 说明 |
|---|---|---:|---:|---:|---:|---:|---:|---|
| global | economy-search | auto/on | 300 | 50 | 5000 | 200 USD | 4096 | 全局默认 |
| global | quality-search | on/deep | 100 | 20 | 1000 | 300 USD | 8192 | 高成本档位 |
| tenant-basic | economy-search | auto/on | 120 | 10 | 500 | 20 USD | 3072 | 基础租户 |
| tenant-basic | quality-search | off | 30 | 3 | 0 | 0 USD | 4096 | 禁止高成本联网 |
| tenant-pro | economy-search | auto/on | 300 | 20 | 2000 | 50 USD | 4096 | 增强租户 |
| tenant-pro | quality-search | on/deep | 100 | 10 | 500 | 100 USD | 8192 | 允许深搜 |
| app-public-chat | economy-search | auto/on | 60 | 5 | 200 | 5 USD | 2048 | 面向终端用户入口 |
| app-research-admin | quality-search | on/deep | 30 | 2 | 100 | 20 USD | 8192 | 内部研究入口 |

说明：
- 上表仅是治理示例，不是固定推荐值
- 实际阈值应结合流量与预算调整

---

## E.5 搜索成本控制规则

### 默认规则
- `auto` / `on`：默认 `max_results=5`
- `deep`：默认 `max_results=8`
- 平台可按 app 降低到 3

### 降级顺序
当预算趋紧时，建议按以下顺序自动降级：

1. `quality-search -> economy-search`
2. `deep -> on`
3. `on -> auto`
4. `auto -> off`
5. 下调 `max_output_tokens`

### 设计原因
这样做可以优先保住服务可用性，再逐步牺牲质量与联网能力。

---

## E.6 预算阈值模型

建议为每个 tenant/app 定义：
- `daily_budget_hard_limit`
- `daily_budget_soft_limit`
- `daily_search_hard_limit`
- `daily_search_soft_limit`

### 行为建议

#### 低于 soft limit
正常处理。

#### 超过 soft limit
触发自动降级：
- 优先切换 profile
- 禁止 deep-search
- 缩短输出长度

#### 超过 hard limit
拒绝高成本请求：
- 搜索请求直接报错或改为无搜索
- 高成本 profile 直接拒绝

---

## E.7 配额存储建议

### Redis 中维护的实时计数
- `rate_limit:{app_id}:{minute}`
- `concurrency:{app_id}`
- `daily_search:{tenant_id}:{date}`
- `daily_budget_estimate:{tenant_id}:{date}`

### PostgreSQL 中维护的审计/对账数据
- 每请求 usage 记录
- 每日聚合统计
- 超限事件记录

说明：
- Redis 用于实时决策
- PostgreSQL 用于准确定期统计和审计

---

## E.8 典型策略模板

### 模板 A：低成本公共入口
适用于：
- 面向大量终端用户
- 追求稳定吞吐

策略：
- 仅允许 `economy-search`
- 搜索模式只允许 `auto` / `off`
- 输出 token 上限较低
- 每日搜索预算严格

### 模板 B：内部研究入口
适用于：
- 运营、分析、管理后台
- 需要高质量长回答

策略：
- 允许 `quality-search`
- 允许 `deep`
- 更高 token 上限
- 更高预算
- 保留引用输出

### 模板 C：工具编排入口
适用于：
- 未来 function calling / agent 场景

策略：
- 允许 `tool-heavy`
- 默认关闭搜索，按任务显式开启
- 更严格并发限制
- 更强审计

---

## E.9 观测与报警建议

以下事件建议触发告警：
- 日预算使用率超过 80%
- 某 app 搜索请求异常增长
- 上游 timeout 突增
- 某 profile 的平均成本异常上升
- 结构化输出失败率升高

---

## E.10 最终治理原则

1. 所有高成本能力必须默认受限。
2. 预算管理必须先于功能放开。
3. 平台必须能自动降级，而不是只会拒绝。
4. 配额策略必须可审计、可解释、可配置。
5. 任何单个业务应用都不应直接控制上游供应商全部高级参数。

---

# 附录结论

以上 5 个附录为实现阶段提供了以下可执行资产：
- 可稳定扩展的平台 API schema
- 清晰的 OpenRouter 映射边界
- Docker 化部署骨架与环境规范
- 统一错误码与客户端行为准则
- 面向真实成本场景的配额与预算矩阵

后续如继续扩展，建议新增：
- 附录 F：数据库表结构草案
- 附录 G：管理后台接口草案
- 附录 H：SDK 设计草案
- 附录 I：Prompt 模板版本化规范
- 附录 J：测试策略（单测 / 集成 / 压测 / 回归）

