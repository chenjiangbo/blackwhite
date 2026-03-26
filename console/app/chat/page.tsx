'use client';

import { FormEvent, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { usePollingJson } from '@/hooks/use-polling-json';
import { downloadText } from '@/lib/console';
import { formatCurrency, formatNumber, truncate } from '@/lib/format';
import type { GatewayModelsResponse } from '@/lib/types';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  meta?: string;
};

type Citation = {
  url: string;
  title: string;
};

type ResponseAnnotation = {
  url_citation?: {
    url?: string;
    title?: string;
  };
};

export const dynamic = 'force-dynamic';

export default function ChatPlaygroundPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-neutral-500">Loading chat playground...</div>}>
      <ChatPlayground />
    </Suspense>
  );
}

function ChatPlayground() {
  const searchParams = useSearchParams();
  const transcriptQuery = (searchParams.get('q') ?? '').toLowerCase();
  const { data: modelsData, error: modelsError } = usePollingJson<GatewayModelsResponse>('/api/gateway/models', 60000);
  const modelOptions = useMemo(() => (modelsData?.data ?? []).map((model) => model.id), [modelsData?.data]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! This console is connected to the AI Gateway. You can verify sync chat, SSE streaming, web search, and raw OpenRouter passthrough from here.',
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('You are a gateway console assistant that helps verify platform behavior.');
  const [selectedModel, setSelectedModel] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [stream, setStream] = useState(true);
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [lastResponse, setLastResponse] = useState<Record<string, unknown> | null>(null);
  const [lastRawStream, setLastRawStream] = useState<string[]>([]);
  const [usageSummary, setUsageSummary] = useState({
    estimatedCost: 0,
    promptTokens: 0,
    completionTokens: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pendingTextRef = useRef('');
  const typewriterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!selectedModel && modelOptions.length) {
      setSelectedModel(modelOptions[0]);
    }
  }, [modelOptions, selectedModel]);

  useEffect(() => {
    return () => {
      stopTypewriter();
    };
  }, []);

  function stopTypewriter() {
    if (typewriterTimerRef.current !== null) {
      window.clearInterval(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }
  }

  function flushPendingText(maxChars = 4) {
    if (!pendingTextRef.current) {
      stopTypewriter();
      return;
    }

    const nextChunk = pendingTextRef.current.slice(0, maxChars);
    pendingTextRef.current = pendingTextRef.current.slice(maxChars);
    setMessages((current) => {
      const next = [...current];
      const last = next[next.length - 1];
      if (last?.role === 'assistant') {
        next[next.length - 1] = { ...last, content: `${last.content}${nextChunk}` };
      }
      return next;
    });

    if (!pendingTextRef.current) {
      stopTypewriter();
    }
  }

  function queueTypewriterText(text: string) {
    pendingTextRef.current += text;
    if (typewriterTimerRef.current !== null) {
      return;
    }
    typewriterTimerRef.current = window.setInterval(() => flushPendingText(), 22);
  }

  async function waitForTypewriterDrain() {
    while (pendingTextRef.current || typewriterTimerRef.current !== null) {
      await new Promise((resolve) => window.setTimeout(resolve, 16));
    }
  }

  const sseState = useMemo(() => {
    if (isRunning && stream) {
      return 'Connected';
    }
    return 'Idle';
  }, [isRunning, stream]);

  const citations = useMemo<Citation[]>(() => {
    const annotations =
      (((lastResponse?.choices as Array<Record<string, any>> | undefined)?.[0]?.message?.annotations ?? []) as ResponseAnnotation[]);
    return annotations
      .map((annotation: ResponseAnnotation) => annotation.url_citation)
      .filter((citation): citation is { url: string; title?: string } => Boolean(citation?.url))
      .map((citation) => ({
        url: citation.url,
        title: citation.title ?? citation.url,
      }));
  }, [lastResponse]);

  const visibleMessages = useMemo(
    () =>
      messages.filter((message) => {
        if (!transcriptQuery) {
          return true;
        }
        return `${message.role} ${message.content} ${message.meta ?? ''}`.toLowerCase().includes(transcriptQuery);
      }),
    [messages, transcriptQuery]
  );
  const activeModelLabel = truncate(selectedModel || 'UNASSIGNED', 28);
  const usageTotal = usageSummary.promptTokens + usageSummary.completionTokens;
  const promptEfficiency = usageTotal > 0 ? Math.round((usageSummary.completionTokens / usageTotal) * 100) : 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!prompt.trim() || isRunning) {
      return;
    }
    if (!selectedModel) {
      setError('No enabled models are available. Ask an administrator to sync and enable models first.');
      return;
    }

    const nextUserMessage: ChatMessage = { role: 'user', content: prompt.trim() };
    const nextMessages = [...messages, nextUserMessage];
    setMessages(nextMessages);
    setPrompt('');
    setError(null);
    setLastRawStream([]);
    pendingTextRef.current = '';
    stopTypewriter();
    setIsRunning(true);

    const payload: Record<string, unknown> = {
      model: selectedModel,
      stream,
      temperature,
      max_tokens: maxTokens,
      messages: [
        ...(systemPrompt.trim() ? [{ role: 'system', content: systemPrompt.trim() }] : []),
        ...nextMessages.map((message) => ({ role: message.role, content: message.content })),
      ],
    };

    if (searchEnabled) {
      payload.plugins = [{ id: 'web', engine: 'exa', max_results: 5 }];
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (stream) {
        await runStream(payload, controller);
      } else {
        await runJson(payload, controller);
      }
    } catch (submitError) {
      stopTypewriter();
      setError(submitError instanceof Error ? submitError.message : 'Chat request failed');
    } finally {
      setIsRunning(false);
      abortRef.current = null;
    }
  }

  async function runJson(payload: Record<string, unknown>, controller: AbortController) {
    const response = await fetch('/api/gateway/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error?.message ?? 'Chat request failed');
    }
    setLastResponse(data);
    const assistantText =
      data?.choices?.[0]?.message?.content ??
      data?.output?.[0]?.content?.[0]?.text ??
      'No assistant response returned.';
    setMessages((current) => [...current, { role: 'assistant', content: assistantText }]);
    const usage = data?.usage ?? {};
    setUsageSummary({
      estimatedCost: Number(usage?.cost ?? 0),
      promptTokens: Number(usage?.prompt_tokens ?? 0),
      completionTokens: Number(usage?.completion_tokens ?? 0),
    });
  }

  async function runStream(payload: Record<string, unknown>, controller: AbortController) {
    const response = await fetch('/api/gateway/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      const text = await response.text();
      throw new Error(text || 'Streaming request failed');
    }

    setMessages((current) => [...current, { role: 'assistant', content: '', meta: 'Streaming Response...' }]);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalUsage: Record<string, unknown> | null = null;
    let finalModel: string | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n');
      buffer = parts.pop() ?? '';

      for (const rawLine of parts) {
        const line = rawLine.trimEnd();
        if (!line) {
          continue;
        }
        setLastRawStream((current) => [...current.slice(-79), line]);
        if (line.startsWith(':')) {
          continue;
        }
        if (!line.startsWith('data: ')) {
          continue;
        }
        const data = line.slice(6).trim();
        if (!data || data === '[DONE]') {
          continue;
        }
        const parsed = JSON.parse(data) as Record<string, any>;
        finalModel = parsed.model ?? finalModel;
        const delta = parsed?.choices?.[0]?.delta?.content ?? '';
        if (delta) {
          queueTypewriterText(delta);
        }
        if (parsed.usage) {
          finalUsage = parsed.usage;
        }
      }
    }

    await waitForTypewriterDrain();

    setLastResponse(finalUsage ? { model: finalModel, usage: finalUsage } : { model: finalModel });
    setUsageSummary({
      estimatedCost: Number(finalUsage?.cost ?? 0),
      promptTokens: Number(finalUsage?.prompt_tokens ?? 0),
      completionTokens: Number(finalUsage?.completion_tokens ?? 0),
    });
    setMessages((current) => {
      const next = [...current];
      const last = next[next.length - 1];
      if (last?.role === 'assistant') {
        next[next.length - 1] = { ...last, meta: `Model: ${truncate(finalModel ?? selectedModel, 30)}` };
      }
      return next;
    });
  }

  return (
    <div className="p-6 h-[calc(100vh-4rem)] flex gap-6">
      <section className="flex-1 flex flex-col bg-surface border border-neutral-800/15 rounded-xl overflow-hidden shadow-2xl relative">
        <div className="px-6 py-4 bg-surface-container flex items-center justify-between border-b border-neutral-800/10">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
              chat_bubble
            </span>
            <h2 className="text-sm font-semibold tracking-tight">
              Kinetic Chat Instance{' '}
              <span className="text-neutral-500 font-mono text-[10px] ml-2">#{activeModelLabel}</span>
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-label text-neutral-500">PROVIDER</span>
              <span className="bg-surface-bright px-2 py-0.5 rounded text-[10px] font-mono text-primary">{inferProviderLabel(selectedModel)}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadText(
                  'chat-transcript.json',
                  JSON.stringify({ systemPrompt, messages, lastResponse, lastRawStream }, null, 2)
                )
              }
              className="rounded border border-outline-variant/20 px-3 py-1 text-[10px] font-label uppercase tracking-widest text-neutral-400 hover:text-primary"
            >
              Export
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
          <div className="flex justify-center">
            <div className="bg-surface-container-low px-4 py-2 rounded-lg border border-neutral-800/20 max-w-lg text-center">
              <p className="text-[10px] font-label text-neutral-500 mb-1">SYSTEM CONTEXT ACTIVE</p>
              <p className="text-xs italic text-neutral-400">{systemPrompt}</p>
            </div>
          </div>

          {visibleMessages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`flex gap-4 max-w-3xl ${message.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  message.role === 'user'
                    ? 'bg-surface-bright border-neutral-700/30'
                    : 'bg-primary/10 border-primary/20'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-lg ${
                    message.role === 'user' ? 'text-neutral-400' : 'text-primary'
                  }`}
                  style={message.role === 'assistant' ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  {message.role === 'user' ? 'person' : 'smart_toy'}
                </span>
              </div>
              <div className={`space-y-2 ${message.role === 'user' ? 'text-right' : ''}`}>
                <div
                  className={`p-4 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'bg-primary text-on-primary rounded-2xl rounded-tr-none inline-block text-left shadow-[0_10px_30px_-10px_rgba(15,98,254,0.3)]'
                      : 'bg-surface-container-low rounded-2xl rounded-tl-none border border-neutral-800/10 text-on-surface-variant'
                  }`}
                >
                  {message.content ? (
                    message.role === 'assistant' ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          h1: ({ children }) => <h1 className="mt-1 mb-3 text-lg font-semibold text-on-surface">{children}</h1>,
                          h2: ({ children }) => <h2 className="mt-1 mb-3 text-base font-semibold text-on-surface">{children}</h2>,
                          h3: ({ children }) => <h3 className="mt-1 mb-2 text-sm font-semibold text-on-surface">{children}</h3>,
                          p: ({ children }) => <p className="mb-3 last:mb-0 whitespace-pre-wrap">{children}</p>,
                          ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
                          ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
                          li: ({ children }) => <li className="pl-1">{children}</li>,
                          strong: ({ children }) => <strong className="font-semibold text-on-surface">{children}</strong>,
                          em: ({ children }) => <em className="italic text-neutral-200">{children}</em>,
                          code: ({ children }) => (
                            <code className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-[0.85em] text-blue-200">{children}</code>
                          ),
                          pre: ({ children }) => (
                            <pre className="mb-3 overflow-x-auto rounded-xl bg-black/25 p-3 font-mono text-[12px] text-blue-100 last:mb-0">
                              {children}
                            </pre>
                          ),
                          blockquote: ({ children }) => (
                            <blockquote className="mb-3 border-l-2 border-primary/40 pl-4 text-neutral-300 italic last:mb-0">
                              {children}
                            </blockquote>
                          ),
                          a: ({ href, children }) => (
                            <a href={href} target="_blank" rel="noreferrer" className="text-blue-300 underline underline-offset-2 hover:text-blue-200">
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      <div className="whitespace-pre-wrap">{message.content}</div>
                    )
                  ) : (
                    <span className="inline-block w-1 h-4 bg-primary ml-1 animate-pulse"></span>
                  )}
                </div>
                {message.meta ? (
                  <div className={`flex gap-4 items-center ${message.role === 'user' ? 'justify-end' : 'pl-1'}`}>
                    <span className="text-[10px] font-label text-neutral-600 uppercase">{message.meta}</span>
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 bg-surface-container-low border-t border-neutral-800/15">
          {error ? <div className="mb-4 text-xs text-error">{error}</div> : null}
          <form className="relative group" onSubmit={handleSubmit}>
            <textarea
              className="w-full bg-surface-container-lowest border border-neutral-800/20 rounded-xl px-4 py-4 pr-32 text-sm focus:ring-1 focus:ring-primary focus:border-primary resize-none transition-all placeholder:text-neutral-700"
              placeholder="Type a message to validate gateway behavior..."
              rows={2}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
            ></textarea>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
              {isRunning ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="flex items-center gap-2 px-4 py-2 bg-surface-bright text-on-surface rounded-lg text-xs font-semibold"
                >
                  STOP
                </button>
              ) : null}
              <button
                type="submit"
                disabled={!selectedModel}
                className="flex items-center gap-2 px-4 py-2 bg-primary-container text-on-primary-container rounded-lg text-xs font-semibold hover:shadow-[0_0_15px_rgba(174,197,255,0.3)] transition-all active:scale-95"
              >
                SEND
                <span className="material-symbols-outlined text-sm">send</span>
              </button>
            </div>
          </form>
            <div className="mt-4 flex items-center justify-between text-[10px] font-label text-neutral-500 uppercase tracking-widest px-1">
              <div className="flex gap-6">
                <span>Session: active</span>
                <span className="text-tertiary">SSE: {sseState}</span>
                <span>Stream: {stream ? `${formatNumber(usageSummary.completionTokens)} tok` : 'paused'}</span>
              </div>
              <div className="flex gap-4">
              <button type="button" onClick={() => setMessages([])} className="hover:text-primary transition-colors">
                Clear Chat
              </button>
              <button type="button" onClick={() => setLastRawStream([])} className="hover:text-primary transition-colors">
                Clear Stream
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="w-96 flex flex-col gap-6">
        <div className="bg-surface border border-neutral-800/15 rounded-xl p-6 shadow-xl">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-primary text-lg">tune</span>
            <h3 className="text-xs font-label font-bold uppercase tracking-widest">Inference Parameters</h3>
          </div>

          <div className="space-y-6">
            {modelsError ? <div className="rounded-lg border border-error/20 bg-error/10 p-3 text-xs text-error">{modelsError}</div> : null}
            <div className="space-y-2">
              <label className="text-[10px] font-label text-neutral-500 uppercase tracking-wider">Target Model</label>
              <select
                className="w-full bg-surface-container-lowest border border-neutral-800/20 rounded-lg px-3 py-2 text-xs appearance-none focus:ring-1 focus:ring-primary text-on-surface"
                value={selectedModel}
                onChange={(event) => setSelectedModel(event.target.value)}
                disabled={!modelOptions.length}
              >
                {modelOptions.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between py-2 border-y border-neutral-800/10">
              <div>
                <p className="text-[10px] font-label text-neutral-400 uppercase tracking-wider">Web Search</p>
                <p className="text-[9px] text-neutral-600">Augment with external data</p>
              </div>
              <button
                type="button"
                onClick={() => setSearchEnabled((current) => !current)}
                className={`w-10 h-5 rounded-full relative cursor-pointer border ${
                  searchEnabled ? 'bg-tertiary/20 border-tertiary/30' : 'bg-surface-container-high border-neutral-700/30'
                }`}
              >
                <div
                  className={`absolute top-1 w-3 h-3 rounded-full transition-all ${
                    searchEnabled ? 'right-1 bg-tertiary' : 'left-1 bg-neutral-500'
                  }`}
                ></div>
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-neutral-800/10">
              <div>
                <p className="text-[10px] font-label text-neutral-400 uppercase tracking-wider">Streaming</p>
                <p className="text-[9px] text-neutral-600">SSE passthrough validation</p>
              </div>
              <button
                type="button"
                onClick={() => setStream((current) => !current)}
                className={`w-10 h-5 rounded-full relative cursor-pointer border ${
                  stream ? 'bg-primary/20 border-primary/30' : 'bg-surface-container-high border-neutral-700/30'
                }`}
              >
                <div className={`absolute top-1 w-3 h-3 rounded-full transition-all ${stream ? 'right-1 bg-primary' : 'left-1 bg-neutral-500'}`}></div>
              </button>
            </div>

            <div className="space-y-4">
              <RangeField label="Temperature" value={temperature} min={0} max={1} step={0.1} onChange={setTemperature} />
              <RangeField label="Max Tokens" value={maxTokens} min={256} max={4096} step={256} onChange={setMaxTokens} />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-label text-neutral-500 uppercase tracking-wider">System Prompt Override</label>
              <textarea
                className="w-full bg-surface-container-lowest border border-neutral-800/20 rounded-lg p-3 text-xs font-mono leading-tight focus:ring-1 focus:ring-primary placeholder:text-neutral-800 text-on-surface"
                rows={4}
                value={systemPrompt}
                onChange={(event) => setSystemPrompt(event.target.value)}
              ></textarea>
            </div>
          </div>
        </div>

        <div className="flex-1 grid grid-rows-2 gap-4">
          <div className="bg-surface-container border border-neutral-800/10 rounded-xl p-5 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Usage Metrics</span>
              <span className="material-symbols-outlined text-neutral-600 text-sm">monitoring</span>
            </div>
            <div className="space-y-4">
              <div className="flex items-end gap-2">
                <span className="text-2xl font-bold tracking-tighter">{formatCurrency(usageSummary.estimatedCost)}</span>
                <span className="text-[10px] font-label text-neutral-500 pb-1">USD LAST</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className="text-neutral-500">INPUT: {formatNumber(usageSummary.promptTokens)}</span>
                <span className="text-neutral-500">OUTPUT: {formatNumber(usageSummary.completionTokens)}</span>
              </div>
              <div>
                <div className="flex justify-between text-[10px] font-label text-neutral-500 uppercase">
                  <span>Usage Efficiency</span>
                  <span>{promptEfficiency}%</span>
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-container-highest">
                  <div className="h-full bg-tertiary" style={{ width: `${Math.max(promptEfficiency, 2)}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-container border border-neutral-800/10 rounded-xl p-5 overflow-hidden flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Protocol Debug</span>
            </div>
            <div className="flex-1 bg-surface-container-lowest rounded border border-neutral-800/50 p-3 font-mono text-[9px] text-primary/80 overflow-y-auto leading-relaxed whitespace-pre-wrap">
              {stream
                ? lastRawStream.join('\n') || '// stream output will appear here'
                : JSON.stringify(lastResponse, null, 2) || '// last response will appear here'}
            </div>
          </div>
        </div>
        <div className="bg-surface-container border border-neutral-800/10 rounded-xl p-5 overflow-hidden flex flex-col min-h-[220px]">
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] font-label text-neutral-500 uppercase tracking-widest">Search Evidence</span>
            {searchEnabled && stream ? (
              <span className="text-[9px] font-label uppercase tracking-widest text-amber-400">Turn off stream to inspect full citations</span>
            ) : null}
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 text-xs">
            {citations.length ? (
              citations.map((citation) => (
                <a
                  key={citation.url}
                  href={citation.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-lg border border-neutral-800/20 bg-surface-container-lowest p-3 hover:border-primary/30"
                >
                  <div className="font-medium text-primary">{citation.title}</div>
                  <div className="mt-1 break-all font-mono text-[10px] text-neutral-500">{citation.url}</div>
                </a>
              ))
            ) : (
              <div className="rounded-lg border border-neutral-800/20 bg-surface-container-lowest p-3 text-neutral-500">
                {searchEnabled
                  ? 'No citations are visible yet. If you are testing search quality, send a non-stream request so the full provider response can expose annotations.'
                  : 'Enable Web Search to verify live search results and citations here.'}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function inferProviderLabel(modelId: string): string {
  if (!modelId) {
    return 'OPENROUTER';
  }
  const normalized = modelId.split('/')[0] ?? modelId;
  return normalized.toUpperCase();
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] font-label uppercase">
        <span className="text-neutral-500">{label}</span>
        <span className="text-primary">{value}</span>
      </div>
      <input
        className="w-full accent-[var(--color-primary-container)]"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
