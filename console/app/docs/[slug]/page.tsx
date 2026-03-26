import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { readDocContent } from '@/lib/docs';

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function DocDetailPage({ params }: Props) {
  const { slug } = await params;
  const loaded = await readDocContent(slug);
  if (!loaded) {
    notFound();
  }

  const { doc, content } = loaded;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-label uppercase tracking-[0.2em] text-neutral-500">{doc.category}</div>
          <h1 className="mt-2 text-3xl font-headline font-semibold tracking-tight">{doc.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/docs/${doc.slug}`}
            className="rounded border border-outline-variant/20 px-4 py-2 text-xs font-label uppercase tracking-widest text-neutral-400 hover:border-primary/30 hover:text-primary"
          >
            Export MD
          </a>
          <Link
            href="/docs"
            className="rounded border border-outline-variant/20 px-4 py-2 text-xs font-label uppercase tracking-widest text-neutral-400 hover:text-primary"
          >
            Back to Docs
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4 text-sm text-neutral-400">
        <div>Source File</div>
        <div className="mt-2 font-mono text-xs text-neutral-500">{doc.filePath}</div>
      </div>

      <article className="rounded-2xl border border-outline-variant/10 bg-surface px-8 py-10 shadow-[0_24px_80px_rgba(0,0,0,0.18)]">
        <div className="docs-prose prose max-w-none prose-headings:font-semibold prose-headings:text-on-surface prose-strong:text-on-surface">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
        </div>
      </article>
    </div>
  );
}
