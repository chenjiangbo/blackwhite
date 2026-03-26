# Gateway Console

Gateway Console is the official frontend for the BlackWhite AI Gateway.

## Environment

Create `console/.env.local` from `console/.env.example` and configure:

- `GATEWAY_BASE_URL`
- `GATEWAY_ADMIN_API_KEY`
- `GATEWAY_CONSOLE_APP_ID`
- `GATEWAY_CONSOLE_API_KEY`

The console only talks to the gateway. It must not call OpenRouter or Gemini directly.

## Run locally

```bash
cd console
npm install
npm run dev
```

## Build

```bash
cd console
npm run build
npm run start
```
