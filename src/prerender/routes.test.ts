import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT_DETAILS } from "@/data/projectDetails";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/siteMeta";
import { canonicalUrl, renderSitemap } from "./html";
import { ROUTES, SITEMAP_ROUTES } from "./routes";

describe("prerender routes", () => {
  it("has one route per case study, each with its own title, description and share image", () => {
    for (const doc of Object.values(PROJECT_DETAILS)) {
      const route = ROUTES.find((r) => r.path === `/project/${doc.slug}`);
      expect(route, doc.slug).toBeDefined();
      expect(route?.title).toContain(doc.title);
      expect(route?.description, `${doc.slug} description`).toBeTruthy();
      expect(route?.image).toBe(`/og/${doc.slug}.jpg`);
    }
  });

  it("gives every route a title and description of its own", () => {
    for (const route of ROUTES) {
      expect(route.title, route.path).toBeTruthy();
      expect(route.description, route.path).toBeTruthy();
    }
  });

  it("has no duplicate paths, and every path and canonical is root-relative", () => {
    const paths = ROUTES.map((r) => r.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const route of ROUTES) {
      expect(route.path.startsWith("/")).toBe(true);
      if (route.canonical) expect(route.canonical.startsWith("/")).toBe(true);
    }
  });

  it("lists only this host's own pages in the sitemap", () => {
    const xml = renderSitemap(SITEMAP_ROUTES);
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(["https://v1.malikzhang.com/studio", "https://v1.malikzhang.com/design-system"]);
  });

  it("puts Studio and the design system at v1, where www redirects them", () => {
    for (const path of ["/studio", "/design-system"]) {
      const route = ROUTES.find((r) => r.path === path);
      expect(route && canonicalUrl(route)).toBe(`https://v1.malikzhang.com${path}`);
    }
    const about = ROUTES.find((r) => r.path === "/about");
    expect(about && canonicalUrl(about)).toBe("https://www.malikzhang.com/about");
  });

  it("keeps deep links out of the sitemap", () => {
    const connect = ROUTES.find((r) => r.path === "/about/connect");
    expect(connect?.sitemap).toBe(false);
    expect(connect?.canonical).toBe("/about");
  });

  // index.html is the SPA fallback shell and carries the homepage's metadata
  // as static markup. The homepage sets the same values from siteMeta.ts at
  // runtime, so the two must agree.
  it("matches index.html's static title and description", () => {
    const html = readFileSync(resolve("index.html"), "utf8");
    expect(html).toContain(`<title>${HOME_TITLE}</title>`);
    expect(html).toContain(`<meta name="description" content="${HOME_DESCRIPTION}">`);
  });
});
