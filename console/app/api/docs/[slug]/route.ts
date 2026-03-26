import { NextResponse } from 'next/server';

import { readDocContent } from '@/lib/docs';

type Context = {
  params: Promise<{ slug: string }>;
};

export async function GET(_: Request, { params }: Context) {
  const { slug } = await params;
  const loaded = await readDocContent(slug);
  if (!loaded) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const { doc, content } = loaded;
  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${doc.fileName}"`,
      'Cache-Control': 'no-store',
    },
  });
}
