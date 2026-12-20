import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, categoryBySlug, site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { pageCountFor } from "@/lib/paginate";
import SectionList, {
  sectionData,
  sectionPath,
} from "@/app/components/SectionList";
import Sidebar from "@/app/components/Sidebar";

// Same cadence as the first page of the section.
export const revalidate = 86400;
// Only pages 2..N that exist at build are served; everything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  const params: { category: string; page: string }[] = [];
  for (const c of categories) {
    const count = pageCountFor(sectionData(c.slug).posts.length);
    for (let n = 2; n <= count; n++) {
      params.push({ category: c.slug, page: String(n) });
    }
  }
  return params;
}

function parsePage(raw: string): number {
  return /^[1-9]\d*$/.test(raw) ? Number(raw) : NaN;
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[category]/page/[page]">): Promise<Metadata> {
  const { category, page } = await params;
  const cat = categoryBySlug(category);
  const n = parsePage(page);
  if (!cat || !(n >= 2)) return {};
  const path = sectionPath(cat.slug, n);
  const title = `${cat.name}, page ${n}`;
  return {
    title,
    description: `${cat.name}, page ${n}. ${cat.blurb} ${site.name}.`,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title: `${title} | ${site.name}`,
      description: cat.blurb,
      url: absoluteUrl(path),
      siteName: site.name,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${site.name}`,
      description: cat.blurb,
    },
  };
}

export default async function CategoryPagedPage({
  params,
}: PageProps<"/category/[category]/page/[page]">) {
  const { category, page } = await params;
  const cat = categoryBySlug(category);
  const n = parsePage(page);
  if (!cat || !(n >= 2)) notFound();
  if (n > pageCountFor(sectionData(cat.slug).posts.length)) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="border-b border-rule pb-5">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          Section
        </p>
        <h1 className="mt-1 font-serif text-4xl font-black sm:text-5xl">
          {cat.name}, page {n}
        </h1>
        <p className="mt-2 max-w-2xl font-sans text-lg text-muted">
          {cat.blurb}
        </p>
      </header>

      <div className="mt-8 grid gap-12 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionList
            slug={cat.slug}
            name={cat.name}
            blurb={cat.blurb}
            page={n}
          />
        </div>
        <Sidebar />
      </div>
    </div>
  );
}
