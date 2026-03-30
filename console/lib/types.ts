export type PaginationMeta = {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
};

export type DashboardData = {
  request_count: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost: number;
  estimated_cost_today: number;
  estimated_cost_all_time: number;
  daily_costs: Array<{
    date: string;
    estimated_cost: number;
  }>;
  running_jobs: number;
  total_jobs: number;
  total_apps: number;
  top_apps: Array<{
    app_id: string;
    request_count: number;
    total_tokens: number;
    estimated_cost: number;
  }>;
  top_models: Array<{
    model: string | null;
    request_count: number;
    total_tokens: number;
    estimated_cost: number;
  }>;
};

export type AdminJobsResponse = {
  pagination: PaginationMeta;
  items: Array<{
    job_id: string;
    app_id: string;
    tenant_id: string | null;
    endpoint_type: string;
    status: string;
    request_payload: Record<string, unknown> | null;
    response_payload: Record<string, unknown> | null;
    error_payload: Record<string, unknown> | null;
    usage_payload: Record<string, unknown> | null;
    cost_estimate: number | null;
    created_at: string | null;
    started_at: string | null;
    finished_at: string | null;
  }>;
};

export type AdminRequestsResponse = {
  pagination: PaginationMeta;
  items: Array<{
    id: string | null;
    type: string;
    created_at: string;
    app_id: string | null;
    endpoint_type: string | null;
    status_code: number | null;
    model: string | null;
    latency_ms: number | null;
    usage: Record<string, unknown> | null;
    request_payload: Record<string, unknown> | null;
    response_payload: Record<string, unknown> | null;
  }>;
};

export type AdminLogsResponse = {
  pagination: PaginationMeta;
  items: Array<{
    id: number;
    job_id: string | null;
    event_type: string;
    payload: Record<string, unknown> | null;
    created_at: string | null;
  }>;
};

export type AdminAppsResponse = {
  pagination: PaginationMeta;
  items: Array<{
    app_id: string;
    app_name: string;
    tenant_id: string | null;
    is_enabled: boolean;
    api_key?: string;
    created_at: string | null;
    last_used_at: string | null;
    request_count: number;
    total_tokens: number;
    estimated_cost: number;
  }>;
};

export type AdminUsageResponse = {
  summary: {
    request_count: number;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    estimated_cost: number;
    currency: string;
    top_apps: Array<{
      app_id: string;
      request_count: number;
      total_tokens: number;
      estimated_cost: number;
    }>;
    top_models: Array<{
      model: string | null;
      request_count: number;
      total_tokens: number;
      estimated_cost: number;
    }>;
  };
  pagination: PaginationMeta;
  items: Array<{
    id: number;
    job_id: string | null;
    app_id: string;
    endpoint_type: string;
    model: string | null;
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    estimated_cost: number;
    raw_usage: Record<string, unknown> | null;
    created_at: string | null;
  }>;
};

export type AdminModelsResponse = {
  pagination: PaginationMeta;
  items: Array<{
    id: string;
    name: string | null;
    provider: string | null;
    description: string | null;
    pricing: {
      prompt: string | null;
      completion: string | null;
    };
    context_length: number | null;
    architecture: {
      modality?: string | null;
      input_modalities?: string[] | null;
      output_modalities?: string[] | null;
      tokenizer?: string | null;
      instruct_type?: string | null;
    } | null;
    supported_parameters: string[] | null;
    supported_endpoints: string[] | null;
    supports_streaming: boolean | null;
    supports_tools: boolean | null;
    supports_web_search: boolean | null;
    is_enabled: boolean;
    synced_at: string | null;
    created_at: string | null;
    updated_at: string | null;
  }>;
};

export type GatewayModelsResponse = {
  data: Array<{
    id: string;
    name: string | null;
    provider: string | null;
    description: string | null;
    pricing: {
      prompt: string | null;
      completion: string | null;
    };
    context_length: number | null;
    architecture: {
      modality?: string | null;
      input_modalities?: string[] | null;
      output_modalities?: string[] | null;
      tokenizer?: string | null;
      instruct_type?: string | null;
    } | null;
    supported_parameters: string[] | null;
    supported_endpoints: string[] | null;
    supports_streaming: boolean | null;
    supports_tools: boolean | null;
    supports_web_search: boolean | null;
    is_enabled: boolean;
    synced_at: string | null;
    created_at: string | null;
    updated_at: string | null;
  }>;
};
