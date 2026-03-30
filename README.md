# BlackWhite AI Gateway

轻包装 OpenRouter 的 AI Gateway，支持：

- 直接代理 `chat/completions`
- 直接代理 `responses`
- SSE 聊天流透传
- job 异步执行
- job 状态事件流
- usage / token / cost 按应用归集
- Gateway Console 管理后台 / 展示台 / 参考前端

## 版本基线

- Python: `3.14`
- FastAPI: `0.135.2`
- Uvicorn: `0.42.0`
- HTTPX: `0.28.1`
- redis-py: `7.4.0`
- SQLAlchemy: `2.0.48`
- Pydantic: `2.12.5`

## 本地 Docker 启动

1. 准备 `.env`

至少填写：

```env
OPENROUTER_API_KEY=your_key
ADMIN_API_KEY=your_admin_key
CONSOLE_APP_ID=your_console_app_id
CONSOLE_API_KEY=your_console_api_key
```

说明：

- `.env` 给宿主机运行脚本也能用
- `docker-compose.yml` 会自动把容器内的 `REDIS_URL` 和 `DATABASE_URL` 覆盖成 compose 服务地址

2. 启动基础依赖

```bash
docker compose up -d redis postgres
```

3. 初始化数据库

```bash
docker compose run --rm ai-gateway python scripts/init_db.py
```

4. 创建一个应用凭证

```bash
docker compose run --rm ai-gateway python scripts/create_app.py \
  --app-id demo-app \
  --app-name "Demo App" \
  --api-key demo-app-key
```

5. 启动网关与 Console

```bash
docker compose up -d ai-gateway console
```

6. 检查服务

```bash
curl http://127.0.0.1:8080/v1/health
curl http://127.0.0.1:8080/v1/ready
curl http://127.0.0.1:3001/
```

建议在正式调用前先确认当前已启用模型：

```bash
curl http://127.0.0.1:3001/api/gateway/models
```

如果文档示例里的模型未启用，请先在 Console 同步并启用，或改用 `/v1/models` / Console 返回的模型 ID。

说明：

- Gateway: `http://127.0.0.1:8080`
- Console: `http://127.0.0.1:3001`

## 直接代理调用

### 同步 chat

```bash
curl http://127.0.0.1:8080/proxy/openrouter/chat/completions \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "messages": [{"role": "user", "content": "Reply with exactly: ok"}],
    "stream": false
  }'
```

### SSE chat stream

```bash
curl -N http://127.0.0.1:8080/proxy/openrouter/chat/completions \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key' \
  -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "messages": [{"role": "user", "content": "Count from 1 to 5."}],
    "stream": true
  }'
```

### 搜索请求

```bash
curl http://127.0.0.1:8080/proxy/openrouter/chat/completions \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "messages": [{"role": "user", "content": "请搜索并简短说明 OpenRouter web search 的作用。"}],
    "plugins": [{"id": "web", "engine": "exa", "max_results": 2}],
    "stream": false
  }'
```

## Job 模式

### 创建 job

```bash
curl http://127.0.0.1:8080/jobs/openrouter/chat/completions \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "google/gemini-2.5-flash-lite",
    "messages": [{"role": "user", "content": "请搜索 OpenRouter web search plugin 的用途，并简短回答。"}],
    "plugins": [{"id": "web", "engine": "exa", "max_results": 2}],
    "stream": false
  }'
```

### 订阅 job 状态流

```bash
curl -N http://127.0.0.1:8080/jobs/<job_id>/events \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key'
```

### 读取 job 结果

```bash
curl http://127.0.0.1:8080/jobs/<job_id>/result \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key'
```

## Usage 查询

```bash
curl http://127.0.0.1:8080/v1/usage \
  -H 'X-App-Id: demo-app' \
  -H 'Authorization: Bearer demo-app-key'
```

返回内容包含：

- `request_count`
- `prompt_tokens`
- `completion_tokens`
- `total_tokens`
- `estimated_cost`

## Console 代理接口

Console 通过自己的服务端路由访问网关，不在浏览器里暴露网关密钥。

已实现的主要 Console API：

- `GET /api/admin/dashboard`
- `GET /api/admin/apps`
- `GET /api/admin/jobs`
- `GET /api/admin/requests`
- `GET /api/admin/logs`
- `GET /api/admin/usage`
- `POST /api/gateway/chat/completions`
- `GET /api/gateway/models`
- `POST /api/gateway/jobs`
- `GET /api/gateway/jobs/{jobId}`
- `GET /api/gateway/jobs/{jobId}/events`
- `GET /api/gateway/jobs/{jobId}/result`

## 测试

```bash
pytest -q
python3 -m compileall app tests
docker build -t blackwhite-ai-gateway:test .
cd console && npm run lint && npm run build
```
