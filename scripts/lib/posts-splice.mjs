// Pure helper: insert one article at the top of the POSTS array in
// lib/posts.ts. Callers must pass an already-filtered article: this helper
// emits `categories` and `tags` exactly as given. scripts/autopilot.mjs
// filters `categories` (drops the primary category) and `tags` (allowlist)
// before building the entry; that logic is not repeated here.

export const POSTS_ANCHOR = "const POSTS: Post[] = [\n";

const line = (name, value) => `\n    ${name}: ${JSON.stringify(value)},`;

export function buildEntry(article) {
  const categories = Array.isArray(article.categories) && article.categories.length
    ? line("categories", article.categories) : "";
  const tags = Array.isArray(article.tags) && article.tags.length
    ? line("tags", article.tags) : "";
  const seoTitle = article.seoTitle ? line("seoTitle", article.seoTitle) : "";
  return `  {
    slug: ${JSON.stringify(article.slug)},
    title: ${JSON.stringify(article.title)},${seoTitle}
    dek: ${JSON.stringify(article.dek)},
    category: ${JSON.stringify(article.category)},${categories}${tags}
    author: ${JSON.stringify(article.author ?? "Jackson Wire Staff")},
    date: ${JSON.stringify(article.date)},
    publishedAt: ${JSON.stringify(article.publishedAt)},
    views: 0,
    body: [
${article.body.map((p) => `      ${JSON.stringify(p)},`).join("\n")}
    ],
  },
`;
}

export function spliceArticle(source, article) {
  if (!article || typeof article.slug !== "string" || !article.slug) {
    throw new Error("spliceArticle: article.slug is required");
  }
  if (!Array.isArray(article.body)) {
    throw new Error("spliceArticle: article.body must be an array");
  }
  const idx = source.indexOf(POSTS_ANCHOR);
  if (idx === -1) {
    throw new Error("spliceArticle: could not find `const POSTS: Post[] = [` anchor");
  }
  if (source.includes(`slug: ${JSON.stringify(article.slug)},`)) {
    throw new Error(`spliceArticle: slug already exists: ${article.slug}`);
  }
  const at = idx + POSTS_ANCHOR.length;
  return source.slice(0, at) + buildEntry(article) + source.slice(at);
}
