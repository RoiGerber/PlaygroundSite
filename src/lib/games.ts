import rawGames from "../data/games.json";
import rawSimilarities from "../data/game-similarities.json";

export interface Game {
  id: string;
  slug: string;
  name: string;
  description: string;
  gameUrl: string;
  category: string;
  categorySlug: string;
  thumbnailUrl: string;
  orientation: "portrait" | "landscape";
  runtimeType: string;
  loadingAnimationUrl: string;
  createdAt: string;
}

export interface CategorySummary {
  name: string;
  slug: string;
  count: number;
}

const games: Game[] = (rawGames as Game[]).filter(
  (g) => Boolean(g.id && g.slug && g.name && g.gameUrl)
);
const gamesById = new Map<string, Game>(games.map((g) => [g.id, g]));
const similaritiesByGameId = rawSimilarities as Record<string, string[]>;

export function getAllGames(): Game[] {
  return games;
}

export function getGameBySlug(slug: string): Game | undefined {
  return games.find((g) => g.slug === slug);
}

export function getAllCategories(): CategorySummary[] {
  const map = new Map<string, CategorySummary>();
  for (const game of games) {
    const existing = map.get(game.categorySlug);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(game.categorySlug, {
        name: game.category,
        slug: game.categorySlug,
        count: 1,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getCategoryBySlug(slug: string): CategorySummary | undefined {
  return getAllCategories().find((c) => c.slug === slug);
}

export function getGamesByCategorySlug(slug: string): Game[] {
  return games.filter((g) => g.categorySlug === slug);
}

export function getRelatedGames(game: Game, limit = 4): Game[] {
  const picked: Game[] = [];
  const seen = new Set<string>([game.id]);

  const addCandidate = (candidate: Game | undefined) => {
    if (!candidate || seen.has(candidate.id) || picked.length >= limit) return;
    seen.add(candidate.id);
    picked.push(candidate);
  };

  for (const simId of similaritiesByGameId[game.id] ?? []) {
    addCandidate(gamesById.get(simId));
  }

  if (picked.length < limit) {
    for (const candidate of games) {
      if (candidate.categorySlug === game.categorySlug) {
        addCandidate(candidate);
      }
    }
  }

  if (picked.length < limit) {
    for (const candidate of games) {
      addCandidate(candidate);
    }
  }

  return picked;
}

export function getDescriptionParagraphs(description: string): string[] {
  return description
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export const APP_STORE_URL =
  "https://apps.apple.com/app/apple-store/id6761606423?pt=128737540&ct=PLAYGROUNDSITE1&mt=8";
export const GOOGLE_PLAY_URL =
  "https://play.google.com/store/apps/details?id=com.roigerber.gargearmobile";
