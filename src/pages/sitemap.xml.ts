import type { APIRoute } from "astro";
import posts from "../data/blog.json";
import { SITE_URL, getAllCategories, getAllGames } from "../lib/games";

const escapeXml = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export const GET: APIRoute = () => {
  const games = getAllGames();
  const categories = getAllCategories();

  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: `${SITE_URL}/`, priority: "1.0" },
    { loc: `${SITE_URL}/games`, priority: "0.9" },
    { loc: `${SITE_URL}/about`, priority: "0.7" },
    { loc: `${SITE_URL}/blog`, priority: "0.7" },
    ...posts.map((post) => ({
      loc: `${SITE_URL}/blog/${post.slug}`,
      lastmod: post.updated,
      priority: "0.7",
    })),
    ...categories.map((cat) => ({
      loc: `${SITE_URL}/categories/${cat.slug}`,
      priority: "0.8",
    })),
    ...games.map((game) => ({
      loc: `${SITE_URL}/games/${game.slug}`,
      lastmod: game.createdAt ? game.createdAt.slice(0, 10) : undefined,
      priority: "0.8",
    })),
    { loc: `${SITE_URL}/privacy`, priority: "0.3" },
    { loc: `${SITE_URL}/account-deletion`, priority: "0.3" },
    { loc: `${SITE_URL}/child-safety`, priority: "0.3" },
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : ""}
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};
