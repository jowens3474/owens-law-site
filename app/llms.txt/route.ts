import { getAllPosts } from "@/lib/posts";
import { getAllLaws } from "@/lib/laws";
import { getAllRulings } from "@/lib/rulings";
import { SPORTS_SECTIONS } from "@/lib/sports";
import { getLists } from "@/lib/food";
import { JSU_PATH } from "@/lib/jackson-state";
import { SENATE_RACE, senateBannerHeadline } from "@/lib/senate-race";
import { site, categories } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { GUIDES } from "@/lib/guides";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;

export async function GET() {
  const posts = getAllPosts();
  const lines: string[] = [];

  lines.push(`# ${site.name}`, "");
  lines.push(`> ${site.description}`, "");
  lines.push(`${site.tagline} Based in ${site.city}.`, "");
  lines.push(`Mission: ${site.mission}`, "");

  lines.push("## Articles", "");
  for (const p of posts) {
    lines.push(`- [${p.title}](${absoluteUrl(`/article/${p.slug}.md`)}): ${p.dek}`);
  }
  lines.push("");

  const laws = getAllLaws();
  if (laws.length > 0) {
    lines.push("## New laws, explained in plain words", "");
    for (const l of laws) {
      lines.push(`- [${l.title} (${l.bill})](${absoluteUrl(`/laws/${l.slug}`)}): ${l.oneSentence}`);
    }
    lines.push("");
  }

  const rulings = getAllRulings();
  if (rulings.length > 0) {
    lines.push("## Court rulings, explained in plain words", "");
    for (const r of rulings) {
      lines.push(`- [${r.title}](${absoluteUrl(`/rulings/${r.slug}`)}): ${r.oneSentence}`);
    }
    lines.push("");
  }

  lines.push(
    `Live: [Mississippi Senate race: where the count stands](${absoluteUrl(`/${SENATE_RACE.slug}`)}): ${senateBannerHeadline()}. The Wire reports AP and the Secretary of State and does not call races.`,
    "",
  );

  lines.push(
    `Sports: ${SPORTS_SECTIONS.map((s) => `[${s.name}](${absoluteUrl(`/sports/${s.slug}`)})`).join(", ")}`,
    "",
  );

  lines.push(
    `Food: [Best of Jackson](${absoluteUrl("/food")}), top 10 lists of places to eat and drink in and around Jackson: ${getLists()
      .map((l) => `[${l.title}](${absoluteUrl(`/food/${l.slug}`)})`)
      .join(", ")}`,
    "",
  );

  lines.push(
    `Beat: [Jackson State University coverage](${absoluteUrl(JSU_PATH)})`,
    "",
  );

  lines.push("## Jackson guides", "");
  for (const g of GUIDES) {
    lines.push(`- [${g.llmsTitle}](${absoluteUrl(g.href)}): ${g.llmsSummary}`);
  }
  lines.push("");

  lines.push("## Sections", "");
  for (const c of categories) {
    lines.push(`- [${c.name}](${absoluteUrl(`/category/${c.slug}`)}): ${c.blurb}`);
  }
  lines.push("");

  lines.push("## Optional", "");
  lines.push(`- [Full text of all articles](${absoluteUrl("/llms-full.txt")})`);
  lines.push(`- [RSS feed](${absoluteUrl("/feed.xml")})`);
  lines.push("");

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
