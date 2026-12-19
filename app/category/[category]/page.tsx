import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, categoryBySlug, site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import SectionList from "@/app/components/SectionList";
import Sidebar from "@/app/components/Sidebar";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;
// The section set is fixed at build; new sections arrive by commit and deploy.
// Unknown slugs get the prerendered 404 and write nothing to the cache.
export const dynamicParams = false;

export function generateStaticParams() {
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[category]">): Promise<Metadata> {
  const { category } = await params;
  const cat = categoryBySlug(category);
  if (!cat) return {};
  const url = absoluteUrl(`/category/${cat.slug}`);
  const title = `${cat.name} | ${site.name}`;
  return {
    title: cat.name,
    description: `${cat.name} — ${cat.blurb} ${site.name}.`,
    alternates: { canonical: `/category/${cat.slug}` },
    openGraph: {
      type: "website",
      title,
      description: cat.blurb,
      url,
      siteName: site.name,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: cat.blurb,
    },
  };
}

export default async function CategoryPage({
  params,
}: PageProps<"/category/[category]">) {
  const { category } = await params;
  const cat = categoryBySlug(category);
  if (!cat) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="border-b border-rule pb-5">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          Section
        </p>
        <h1 className="mt-1 font-serif text-4xl font-black sm:text-5xl">
          {cat.name}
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
            page={1}
          />
        </div>
        <Sidebar />
      </div>
    </div>
  );
}
