import { preload } from "react-dom";
import { fontPreloads } from "../font-preloads";
import { articleFontPreloads } from "@/lib/font-policy";

// Routes that set body copy in --font-article call this so the serif is
// preloaded only where it is used (the layout preloads just the site fonts).
export function preloadArticleFont() {
  for (const href of articleFontPreloads(fontPreloads)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
