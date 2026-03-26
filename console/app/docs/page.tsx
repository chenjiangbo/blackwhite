import Link from 'next/link';

import { DOCS } from '@/lib/docs';

export default function RecipesAndDocs() {
  const gettingStarted = DOCS.filter((doc) => doc.category === 'Getting Started' || doc.category === 'Developer Guide');
  const coreRecipes = DOCS.filter((doc) => !gettingStarted.includes(doc));

  return (
    <div className="mx-auto max-w-[1500px] p-8">
      <section className="mb-12">
        <div className="mb-4 inline-flex items-center rounded-sm border border-primary/20 bg-primary-container/10 px-2 py-1">
          <span className="material-symbols-outlined mr-2 text-xs text-primary">auto_awesome</span>
          <span className="text-[10px] font-label uppercase tracking-[0.2em] text-primary">Documentation Hub</span>
        </div>
        <h1 className="mb-4 text-5xl font-headline font-light tracking-tighter text-on-background">
          Recipes & <span className="italic text-primary">Developer Guides</span>
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-on-surface-variant">
          Deploy, monitor, and extend the gateway with the real project docs in this repository. This page is now a structured
          entrypoint into the actual manuals, architecture notes, and frontend implementation guides we already maintain.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <nav className="hidden h-fit space-y-8 lg:col-span-3 lg:sticky lg:top-32 lg:block">
          <AnchorGroup title="Getting Started" docs={gettingStarted} />
          <AnchorGroup title="Core Recipes" docs={coreRecipes} />
        </nav>

        <div className="space-y-20 lg:col-span-9">
          <DocSection
            id="quick-start"
            title="Quick Start"
            accent="bg-primary/30"
            description="Start with the repository bootstrap docs, environment conventions, and developer setup before touching routing or model management."
            docs={gettingStarted}
          />

          <section id="streaming">
            <SectionHeader title="Streaming Example" accent="bg-tertiary/30" />
            <div className="mb-8 grid grid-cols-1 gap-8 md:grid-cols-2">
              <InfoPanel
                title="Real-time Events"
                icon="bolt"
                tone="text-tertiary"
                border="border-tertiary/40"
                description="Use the gateway streaming routes and inspect recorded request telemetry in Stream Inspector. This card links to the actual frontend and architecture docs instead of placeholder snippets."
              />
              <InfoPanel
                title="Stream Inspection"
                icon="monitoring"
                tone="text-primary"
                border="border-primary/40"
                description="Pair the streaming docs with the console frontend solution to understand how the stream viewer maps onto real `/api/admin/requests` data."
              />
            </div>
            <DocGrid docs={DOCS.filter((doc) => doc.slug === 'frontend-solution' || doc.slug === 'gateway-design-v2')} />
          </section>

          <section id="jobs-example">
            <SectionHeader title="Batch Jobs Example" accent="bg-amber-500/30" />
            <div className="mb-8">
              <p className="mb-6 leading-relaxed text-on-surface-variant">
                For deferred workloads, the real design and developer manual document the async jobs path, queue lifecycle, and the admin
                console expectations around result retrieval and retention.
              </p>
              <div className="relative group">
                <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-r from-primary/10 to-transparent"></div>
                <div className="glass-panel rounded-xl border border-outline-variant/20 p-8">
                  <div className="flex flex-col items-start gap-8 md:flex-row">
                    <div className="flex-1">
                      <div className="mb-2 text-[10px] font-label uppercase tracking-[0.2em] text-amber-500">Architectural Note</div>
                      <h4 className="mb-3 text-lg font-semibold">Deferred Execution Pipeline</h4>
                      <p className="text-sm leading-relaxed text-on-surface-variant">
                        The current codebase already records job payloads, status transitions, and result fetches. Use the linked docs below to
                        understand the intended behavior, then inspect the live Jobs Center for the implementation status.
                      </p>
                    </div>
                    <div className="w-full rounded-lg border border-outline-variant/10 bg-surface-container-lowest p-4 md:w-64">
                      <div className="mb-3 text-[10px] font-label text-neutral-500">DOC COVERAGE</div>
                      <div className="space-y-2">
                        <DocCoverageRow label="Gateway Design" value="Job lifecycle" />
                        <DocCoverageRow label="Developer Manual" value="Boot / env / ops" />
                        <DocCoverageRow label="Frontend Plan" value="Console alignment" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DocGrid docs={DOCS.filter((doc) => doc.slug !== 'readme')} />
          </section>

          <footer className="grid grid-cols-1 gap-8 border-t border-outline-variant/15 pt-12 md:grid-cols-3">
            <FooterCard title="Developer Forum" description="Use the repository docs as the source of truth before external discussions." />
            <FooterCard title="API Reference" description="The architecture and appendices are the closest thing to a living API reference in this repo." />
            <FooterCard title="Support Lab" description="The developer manual is where operational troubleshooting guidance should keep growing." />
          </footer>
        </div>
      </div>
    </div>
  );
}

function AnchorGroup({ title, docs }: { title: string; docs: typeof DOCS }) {
  return (
    <div>
      <h4 className="mb-4 text-[10px] font-label uppercase tracking-widest text-neutral-500">{title}</h4>
      <ul className="space-y-3 text-sm font-medium">
        {docs.map((doc, index) => (
          <li key={doc.slug}>
            <a className={`${index === 0 ? 'text-primary' : 'text-neutral-400 hover:text-on-surface'} transition-colors`} href={`#${doc.slug}`}>
              {doc.title}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DocSection({
  id,
  title,
  accent,
  description,
  docs,
}: {
  id: string;
  title: string;
  accent: string;
  description: string;
  docs: typeof DOCS;
}) {
  return (
    <section id={id}>
      <SectionHeader title={title} accent={accent} />
      <p className="mb-8 leading-relaxed text-on-surface-variant">{description}</p>
      <DocGrid docs={docs} />
    </section>
  );
}

function SectionHeader({ title, accent }: { title: string; accent: string }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <span className={`h-[1px] w-8 ${accent}`}></span>
      <h2 className="text-2xl font-headline font-semibold tracking-tight text-on-background">{title}</h2>
    </div>
  );
}

function DocGrid({ docs }: { docs: typeof DOCS }) {
  return (
    <div className="grid grid-cols-1 gap-6">
      {docs.map((doc) => (
        <section id={doc.slug} key={doc.slug} className="overflow-hidden rounded-xl border border-outline-variant/15 bg-surface-container-lowest shadow-2xl">
          <div className="flex items-center justify-between border-b border-outline-variant/10 bg-surface-container-low px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-red-500/20"></div>
                <div className="h-2.5 w-2.5 rounded-full bg-amber-500/20"></div>
                <div className="h-2.5 w-2.5 rounded-full bg-green-500/20"></div>
              </div>
              <span className="ml-4 text-[10px] font-label uppercase tracking-widest text-neutral-500">{doc.category}</span>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/docs/${doc.slug}`} className="rounded bg-surface-container-high px-3 py-1 text-[10px] font-label text-on-surface transition-colors hover:bg-surface-bright">
                OPEN
              </Link>
              <a href={`/api/docs/${doc.slug}`} className="rounded bg-surface-container-high px-3 py-1 text-[10px] font-label text-on-surface transition-colors hover:bg-surface-bright">
                EXPORT
              </a>
            </div>
          </div>
          <div className="space-y-4 bg-[#0e0e0e] p-6">
            <h3 className="text-xl font-semibold text-on-surface">{doc.title}</h3>
            <p className="text-sm leading-7 text-neutral-300">{doc.description}</p>
            <div className="font-mono text-sm leading-7 text-neutral-500">{doc.filePath}</div>
          </div>
        </section>
      ))}
    </div>
  );
}

function InfoPanel({
  title,
  icon,
  tone,
  border,
  description,
}: {
  title: string;
  icon: string;
  tone: string;
  border: string;
  description: string;
}) {
  return (
    <div className={`rounded-xl border-l-4 bg-surface-container p-6 ${border}`}>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <span className={`material-symbols-outlined text-lg ${tone}`}>{icon}</span>
        {title}
      </h3>
      <p className="text-xs leading-relaxed text-on-surface-variant">{description}</p>
    </div>
  );
}

function DocCoverageRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-[11px] font-mono">
      <span className="text-neutral-500">{label}</span>
      <span className="text-on-surface">{value}</span>
    </div>
  );
}

function FooterCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="group cursor-pointer">
      <h5 className="mb-2 text-sm font-semibold text-on-background transition-colors group-hover:text-primary">{title}</h5>
      <p className="text-xs text-on-surface-variant">{description}</p>
    </div>
  );
}
