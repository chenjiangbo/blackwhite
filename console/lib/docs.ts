import { promises as fs } from 'fs';
import path from 'path';

export type DocEntry = {
  slug: string;
  title: string;
  description: string;
  category: string;
  filePath: string;
  fileName: string;
};

const repoRoot = path.resolve(process.cwd(), '..');

export const DOCS: DocEntry[] = [
  {
    slug: 'readme',
    title: 'README',
    description: '项目快速启动、Docker 运行、初始化和基础联调说明。',
    category: 'Getting Started',
    filePath: path.join(repoRoot, 'README.md'),
    fileName: 'README.md',
  },
  {
    slug: 'developer-manual',
    title: 'Developer Configuration Manual',
    description: '给后续开发者和 AI Coder 用的详细开发配置手册。',
    category: 'Developer Guide',
    filePath: path.join(repoRoot, 'docs', 'ai_gateway_developer_configuration_manual.md'),
    fileName: 'ai_gateway_developer_configuration_manual.md',
  },
  {
    slug: 'gateway-design-v2',
    title: 'Gateway Design v2',
    description: 'AI Gateway v2 方案文档，说明底座定位、接口和关键边界。',
    category: 'Architecture',
    filePath: path.join(repoRoot, 'docs', 'ai_gateway_light_openrouter_design_v_2.md'),
    fileName: 'ai_gateway_light_openrouter_design_v_2.md',
  },
  {
    slug: 'gateway-appendices',
    title: 'Gateway Appendices',
    description: '底座附录文档，补充字段、映射表和规则细节。',
    category: 'Architecture',
    filePath: path.join(repoRoot, 'docs', 'openrouter_gemini_31_search_backend_appendices.md'),
    fileName: 'openrouter_gemini_31_search_backend_appendices.md',
  },
  {
    slug: 'frontend-solution',
    title: 'Gateway Console Frontend Solution',
    description: 'Gateway Console 的前端功能方案和定位说明。',
    category: 'Frontend',
    filePath: path.join(repoRoot, 'docs', 'gateway_console_frontend_solution.md'),
    fileName: 'gateway_console_frontend_solution.md',
  },
];

export function getDocBySlug(slug: string): DocEntry | undefined {
  return DOCS.find((doc) => doc.slug === slug);
}

export async function readDocContent(slug: string): Promise<{ doc: DocEntry; content: string } | null> {
  const doc = getDocBySlug(slug);
  if (!doc) {
    return null;
  }
  const content = await fs.readFile(doc.filePath, 'utf-8');
  return { doc, content };
}
