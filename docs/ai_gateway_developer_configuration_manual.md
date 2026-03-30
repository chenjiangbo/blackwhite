# BlackWhite AI Gateway 开发配置手册

## 1. 文档目的

本文档面向两类使用者：

1. 基于这套底座开发新 AI 应用的工程师
2. 需要快速理解接入方式、配置方法、测试流程的 AI Coder

这份手册不讨论高层架构取舍，重点回答下面这些问题：

* 如何启动底座
* 如何配置环境变量
* 如何创建应用凭证
* 新应用如何调用 Gateway
* 搜索、流式、job、usage 应该怎么接
* Console 和后端分别负责什么
* 出问题时该看哪里

---

## 2. 现有文档说明

当前仓库里已有文档：

* [ai_gateway_light_openrouter_design_v_2.md](/Users/xipilabs/dev/Experiment/blackwhite/docs/ai_gateway_light_openrouter_design_v_2.md)
  说明 v2 架构设计与边界
* [openrouter_gemini_31_search_backend_appendices.md](/Users/xipilabs/dev/Experiment/blackwhite/docs/openrouter_gemini_31_search_backend_appendices.md)
  说明附录、字段映射、补充约束
* [gateway_console_frontend_solution.md](/Users/xipilabs/dev/Experiment/blackwhite/docs/gateway_console_frontend_solution.md)
  说明 Console 的产品定位与前端方案
* [README.md](/Users/xipilabs/dev/Experiment/blackwhite/README.md)
  适合作为快速开始

但是这些文档更偏设计或总览。
如果你要“拿这套底座去开发别的 AI 应用”，请优先看本文档。

---

## 3. 项目结构

### 后端

* [app/main.py](/Users/xipilabs/dev/Experiment/blackwhite/app/main.py)
  FastAPI 入口
* [app/api/routes/proxy.py](/Users/xipilabs/dev/Experiment/blackwhite/app/api/routes/proxy.py)
  直接代理 OpenRouter 的同步/流式接口
* [app/api/routes/jobs.py](/Users/xipilabs/dev/Experiment/blackwhite/app/api/routes/jobs.py)
  job 创建、查询、事件流、结果、取消
* [app/api/routes/admin.py](/Users/xipilabs/dev/Experiment/blackwhite/app/api/routes/admin.py)
  管理后台接口
* [app/services/proxy.py](/Users/xipilabs/dev/Experiment/blackwhite/app/services/proxy.py)
  代理编排与 usage/audit 记录
* [app/services/jobs.py](/Users/xipilabs/dev/Experiment/blackwhite/app/services/jobs.py)
  job 生命周期
* [app/adapters/openrouter/client.py](/Users/xipilabs/dev/Experiment/blackwhite/app/adapters/openrouter/client.py)
  OpenRouter HTTP 客户端与重试

### 前端 Console

* [console/app](/Users/xipilabs/dev/Experiment/blackwhite/console/app)
  Next.js App Router 页面
* [console/components](/Users/xipilabs/dev/Experiment/blackwhite/console/components)
  Sidebar、TopNav 等
* [console/app/api](/Users/xipilabs/dev/Experiment/blackwhite/console/app/api)
  Console 服务端代理路由
* [console/scripts/ui_audit.js](/Users/xipilabs/dev/Experiment/blackwhite/console/scripts/ui_audit.js)
  浏览器元素级审计脚本

### 脚本

* [scripts/init_db.py](/Users/xipilabs/dev/Experiment/blackwhite/scripts/init_db.py)
  初始化数据库表
* [scripts/create_app.py](/Users/xipilabs/dev/Experiment/blackwhite/scripts/create_app.py)
  创建一个调用 Gateway 的应用凭证
* [scripts/smoke_console.py](/Users/xipilabs/dev/Experiment/blackwhite/scripts/smoke_console.py)
  后端与 Console 冒烟脚本

---

## 4. 运行依赖

本项目运行依赖：

* `ai-gateway`
* `redis`
* `postgres`
* `console`

说明：

* `ai-gateway` 是真正的 AI 服务容器
* `redis` 用于 job 状态、事件流、短期状态
* `postgres` 用于 apps、jobs、usage、audit 的持久化
* `console` 是管理后台与参考前端

这些服务的编排文件在：

* [docker-compose.yml](/Users/xipilabs/dev/Experiment/blackwhite/docker-compose.yml)

---

## 5. 环境变量

请先准备根目录 `.env`。

参考模板：

* [.env.example](/Users/xipilabs/dev/Experiment/blackwhite/.env.example)

### 必填项

```env
OPENROUTER_API_KEY=your_openrouter_key
ADMIN_API_KEY=your_admin_key
CONSOLE_APP_ID=your_console_app_id
CONSOLE_API_KEY=your_console_api_key
```

### 常用项

```env
REDIS_URL=redis://localhost:6379/0
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/blackwhite
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_TIMEOUT_SECONDS=120
OPENROUTER_STREAM_TIMEOUT_SECONDS=300
OPENROUTER_MAX_RETRIES=3
OPENROUTER_RETRY_BASE_DELAY_SECONDS=1
OPENROUTER_RETRY_MAX_DELAY_SECONDS=8
SAVE_REQUEST_PAYLOADS=true
SAVE_RESPONSE_PAYLOADS=true
```

### 变量职责

`OPENROUTER_API_KEY`

* 仅服务端持有
* Gateway 调 OpenRouter 时使用
* 前端不允许直接使用

`ADMIN_API_KEY`

* Console 调管理接口使用
* 对应 `X-Admin-Key`
* 用于 Dashboard、Logs、Usage、Apps、Requests 等后台能力

`CONSOLE_APP_ID`

* Console 作为一个普通应用接入 Gateway 时使用
* 对应 `X-App-Id`

`CONSOLE_API_KEY`

* 与 `CONSOLE_APP_ID` 配对
* Console 调 `/proxy/...` 和 `/jobs/...` 时使用

---

## 6. 启动流程

### 6.1 初始化基础依赖

```bash
docker compose up -d redis postgres
```

### 6.2 初始化数据库

```bash
docker compose run --rm ai-gateway python scripts/init_db.py
```

### 6.3 创建 Console 自己的 app 凭证

如果 `.env` 中配置了：

```env
CONSOLE_APP_ID=console-app
CONSOLE_API_KEY=console-app-key-2026
```

那么需要创建对应 app：

```bash
docker compose run --rm ai-gateway python scripts/create_app.py \
  --app-id console-app \
  --app-name "Gateway Console App" \
  --api-key console-app-key-2026
```

### 6.4 启动 Gateway 与 Console

```bash
docker compose up -d ai-gateway console
```

### 6.5 健康检查

```bash
curl http://127.0.0.1:8080/v1/health
curl http://127.0.0.1:8080/v1/ready
curl http://127.0.0.1:3001/
```

---

## 7. 鉴权模型

本项目有两套身份：

### 管理身份

用于后台管理接口：

* 请求头：`X-Admin-Key`
* 典型接口：
  * `/v1/admin/dashboard`
  * `/v1/admin/apps`
  * `/v1/admin/jobs`
  * `/v1/admin/requests`
  * `/v1/admin/logs`
  * `/v1/admin/usage`

### 应用身份

用于你的业务应用直接调 Gateway：

* 请求头：`X-App-Id`
* 请求头：`Authorization: Bearer <api_key>`
* 典型接口：
  * `/proxy/openrouter/chat/completions`
  * `/proxy/openrouter/responses`
  * `/jobs/openrouter/chat/completions`
  * `/jobs/{job_id}`
  * `/jobs/{job_id}/events`
  * `/jobs/{job_id}/result`
  * `/v1/usage`

---

## 8. 新 AI 应用接入方式

如果你即将开发一个新的 AI 应用，建议按下面步骤接入。

### 第一步：为新应用创建独立 app_id / api_key

```bash
docker compose run --rm ai-gateway python scripts/create_app.py \
  --app-id my-ai-app \
  --app-name "My AI App" \
  --api-key my-ai-app-secret
```

### 第二步：你的应用只对接 Gateway，不直连 OpenRouter

也就是说：

* 不要在前端或业务服务里直接使用 `OPENROUTER_API_KEY`
* 你的应用只拿到自己的 `app_id + api_key`
* 所有 chat、search、job、usage 都走 Gateway

在写死模型 ID 前，先确认当前网关已启用哪些模型：

```bash
curl http://127.0.0.1:3001/api/gateway/models
```

如果目标模型未启用，需要先在 Console 同步模型目录并启用，或者改用 `/v1/models` 返回的可用模型。

### 第三步：按场景选接口

#### 普通聊天

用：

* `POST /proxy/openrouter/chat/completions`

#### 需要流式逐字输出

仍然用：

* `POST /proxy/openrouter/chat/completions`

但请求体里设置：

```json
{
  "stream": true
}
```

#### 长任务 / 可恢复任务

用：

* `POST /jobs/openrouter/chat/completions`
* `GET /jobs/{job_id}/events`
* `GET /jobs/{job_id}/result`

#### 需要结构更灵活的 Responses API

用：

* `POST /proxy/openrouter/responses`

---

## 9. 调用示例

### 9.1 同步聊天

```bash
curl http://127.0.0.1:8080/proxy/openrouter/chat/completions \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "stream": false,
    "messages": [
      {"role": "user", "content": "Reply with exactly: ok"}
    ]
  }'
```

### 9.2 流式聊天

```bash
curl -N http://127.0.0.1:8080/proxy/openrouter/chat/completions \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret' \
  -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "stream": true,
    "messages": [
      {"role": "user", "content": "Count from 1 to 5."}
    ]
  }'
```

### 9.3 搜索型聊天

```bash
curl http://127.0.0.1:8080/proxy/openrouter/chat/completions \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "stream": false,
    "messages": [
      {"role": "user", "content": "请搜索并总结最近的 AI 基础设施动态。"}
    ],
    "plugins": [
      {"id": "web", "engine": "exa", "max_results": 5}
    ]
  }'
```

### 9.4 创建 job

```bash
curl http://127.0.0.1:8080/jobs/openrouter/chat/completions \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "stream": false,
    "messages": [
      {"role": "user", "content": "请搜索并总结最近的 AI 基础设施动态。"}
    ],
    "plugins": [
      {"id": "web", "engine": "exa", "max_results": 5}
    ]
  }'
```

### 9.5 订阅 job 事件

```bash
curl -N http://127.0.0.1:8080/jobs/<job_id>/events \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret'
```

### 9.6 读取 job 结果

```bash
curl http://127.0.0.1:8080/jobs/<job_id>/result \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret'
```

### 9.7 取消 job

```bash
curl -X POST http://127.0.0.1:8080/jobs/<job_id>/cancel \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret'
```

### 9.8 查询 usage

```bash
curl http://127.0.0.1:8080/v1/usage \
  -H 'X-App-Id: my-ai-app' \
  -H 'Authorization: Bearer my-ai-app-secret'
```

---

## 10. 前端应用接入建议

如果你的新应用是前端项目：

### 不要做的事

* 不要在浏览器里直接保存 `OPENROUTER_API_KEY`
* 不要让浏览器直连 OpenRouter
* 不要让浏览器持有 `ADMIN_API_KEY`

### 推荐做法

* 你的前端调用自己的业务后端
* 业务后端再用 `app_id + api_key` 调 Gateway

如果你只是想快速做一个参考前端，也可以直接参考：

* [console/app/api](/Users/xipilabs/dev/Experiment/blackwhite/console/app/api)

这里的做法是：

* 浏览器只调 Console 自己的服务端路由
* Console 服务端路由再带凭证调 Gateway

---

## 11. 搜索能力使用规则

当前搜索能力的接入方式是：

```json
"plugins": [
  {"id": "web", "engine": "exa", "max_results": 5}
]
```

说明：

* 当前项目是通过 OpenRouter 的 `web` 插件提供搜索
* 不应把它理解为 Gemini 官方原生 Google Search 的等价语义
* 搜索返回速度不一定很慢，不能仅凭耗时判断是否已搜索
* 判断是否真的搜索，更可靠的方法是：
  * 看请求体里是否带了 `plugins`
  * 看响应里是否有 `annotations` / `url_citation`
  * 看后台 `Requests Explorer` 里保存的 `request_payload`

---

## 12. Console 的角色

Console 是：

* 管理后台
* 能力展示台
* 接入参考前端

不是：

* 你的业务前端的唯一实现方式

如果你开发新的 AI 应用：

* 可以直接把 Console 当成参考样板
* 不需要把你的业务前端强行做成 Console 的样子

---

## 13. 日志、请求、用量怎么看

### 后台页面

浏览器访问：

* [http://127.0.0.1:3001/](http://127.0.0.1:3001/)
* [http://127.0.0.1:3001/chat](http://127.0.0.1:3001/chat)
* [http://127.0.0.1:3001/jobs](http://127.0.0.1:3001/jobs)
* [http://127.0.0.1:3001/requests](http://127.0.0.1:3001/requests)
* [http://127.0.0.1:3001/logs](http://127.0.0.1:3001/logs)
* [http://127.0.0.1:3001/usage](http://127.0.0.1:3001/usage)
* [http://127.0.0.1:3001/keys](http://127.0.0.1:3001/keys)

### 数据来源

`Requests Explorer`

* 主要来自 `audit_logs`
* 查看请求体、响应体、状态码、usage 提取结果

`Usage & Cost`

* 主要来自 `usage_records`
* 查看 token、cost、top apps、top models

`Jobs Center`

* 主要来自 `jobs`
* 查看 job 生命周期、最终结果、错误

---

## 14. 常见开发任务对应做法

### 任务：开发一个普通问答应用

推荐：

* 直接调用 `/proxy/openrouter/chat/completions`
* 默认非流式
* 前端只展示文本

### 任务：开发一个聊天型应用

推荐：

* 调 `/proxy/openrouter/chat/completions`
* `stream=true`
* 浏览器按 SSE 逐段渲染

### 任务：开发一个研究型应用，需要联网

推荐：

* 调 `/proxy/openrouter/chat/completions`
* 在请求体中带 `plugins.web`
* 最好要求回答给出日期和来源

### 任务：开发一个长任务应用

推荐：

* 走 `/jobs/openrouter/chat/completions`
* 页面通过 `/jobs/{job_id}/events` 看进度
* 完成后通过 `/jobs/{job_id}/result` 取结果

### 任务：统计某个应用的 token/cost

推荐：

* 用该应用自己的 `app_id + api_key`
* 调 `/v1/usage`

---

## 15. 调试指南

### 问题：返回 `AUTH_INVALID_API_KEY`

检查：

* `X-App-Id` 是否正确
* `Authorization: Bearer <api_key>` 是否正确
* 该 app 是否已创建
* `is_enabled` 是否为 `true`

### 问题：Chat 看起来没搜索

检查：

* 请求体里是否带了 `plugins`
* Console 的 `Search` 标识是否为 `WEB ON`
* `Requests Explorer` 里对应请求的 `request_payload.plugins`
* 返回里是否有 `annotations`

### 问题：Job 取不到结果

检查：

* job 是否已进入 `succeeded`
* 如果是 `failed`，看 `error_payload`
* 如果是 `canceled`，不能再取结果

### 问题：Console 某页没有数据

检查：

* `.env` 中 `ADMIN_API_KEY` 是否配置
* `CONSOLE_APP_ID` / `CONSOLE_API_KEY` 是否和数据库中的 app 对应
* Docker 中 `ai-gateway` / `console` / `redis` / `postgres` 是否都运行

---

## 16. 推荐测试顺序

### 后端与基础

```bash
pytest -q
python3 -m compileall app tests
python3 scripts/smoke_console.py
```

### 前端与浏览器

```bash
cd console
npm run lint
npm run build
node scripts/ui_audit.js
```

如果需要继续做浏览器 E2E：

```bash
cd console
npm run test:e2e
```

---

## 17. 给 AI Coder 的接入规则

如果后续你让其他 AI Coder 基于这套底座开发新应用，建议直接给它这些规则：

1. 新应用只接 Gateway，不直连 OpenRouter
2. 每个应用必须单独创建 `app_id + api_key`
3. 搜索能力统一通过 `plugins.web` 使用
4. 流式聊天使用 `/proxy/openrouter/chat/completions` + `stream=true`
5. 长任务使用 `/jobs/openrouter/chat/completions`
6. 用量统计统一读取 `/v1/usage`
7. 不要在浏览器里保存任何平台级密钥
8. 需要排查问题时先看 Console 的 `Requests / Logs / Usage / Jobs`

---

## 18. 结论

如果你马上要基于这套底座开发其他 AI 应用，最推荐的阅读顺序是：

1. 先读本文档
2. 再看 [README.md](/Users/xipilabs/dev/Experiment/blackwhite/README.md)
3. 再按需查 [ai_gateway_light_openrouter_design_v_2.md](/Users/xipilabs/dev/Experiment/blackwhite/docs/ai_gateway_light_openrouter_design_v_2.md)
4. 如果要看前端接法，再看 [gateway_console_frontend_solution.md](/Users/xipilabs/dev/Experiment/blackwhite/docs/gateway_console_frontend_solution.md) 和 [console/app/api](/Users/xipilabs/dev/Experiment/blackwhite/console/app/api)

如果你要把这份手册继续升级，我建议下一版可再补：

* 应用接入模板
* 错误码手册
* SSE 事件说明
* Job 状态机说明
* 典型业务接入案例
