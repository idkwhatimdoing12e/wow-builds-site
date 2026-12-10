// Exehn's own notes (data/notes/, see its README): the "Before you go in" note
// on a dungeon page and the note on a quest page. English only. Read at build
// time; a missing file or entry means no note.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface DungeonNote {
  /** Paragraphs and "- " list items, **bold** allowed. */
  before_you_go: string;
}

const cache = new Map<string, Record<string, unknown>>();

function load(file: string): Record<string, unknown> {
  let m = cache.get(file);
  if (!m) {
    const p = join(process.cwd(), "data", "notes", file);
    m = existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Record<string, unknown>) : {};
    cache.set(file, m);
  }
  return m;
}

export function getDungeonNote(slug: string): DungeonNote | null {
  const n = load("dungeons.json")[slug] as Partial<DungeonNote> | undefined;
  const text = typeof n?.before_you_go === "string" ? n.before_you_go.trim() : "";
  if (!text) return null;
  return { before_you_go: text };
}

/** The Raids page's introduction (data/notes/raids.json): its date ("2026-12-10") and text. English only. */
export function getRaidIntro(): { date: string; text: string } | null {
  const n = load("raids.json").intro as { date?: unknown; text?: unknown } | undefined;
  const text = typeof n?.text === "string" ? n.text.trim() : "";
  if (!text) return null;
  return { date: typeof n?.date === "string" ? n.date.trim() : "", text };
}

/** A raid's article on the Raids page, by the raid's slug. English only. */
export function getRaidArticle(slug: string): string | null {
  const all = load("raids.json").articles as Record<string, unknown> | undefined;
  const n = all?.[slug];
  return typeof n === "string" && n.trim() ? n.trim() : null;
}

/** "2026-12-10" as "10 December 2026"; anything else as written. */
export function longDate(d: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return d;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
}

export function getQuestNote(id: number): string | null {
  const n = load("quests.json")[String(id)];
  return typeof n === "string" && n.trim() ? n.trim() : null;
}

/** A note's text as blocks: paragraphs, and runs of "- " lines as one list. */
export type NoteBlock = { kind: "p"; text: string } | { kind: "ul" | "ol"; items: string[] };

export function noteBlocks(text: string): NoteBlock[] {
  const blocks: NoteBlock[] = [];
  for (const chunk of text.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let para: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
      para = [];
    };
    for (const l of lines) {
      // "- " starts a list item, "1. " a numbered one.
      const num = /^\d+\.\s+/.exec(l);
      if (l.startsWith("- ") || num) {
        flush();
        const kind = num ? "ol" : "ul";
        const item = num ? l.slice(num[0].length) : l.slice(2);
        const last = blocks[blocks.length - 1];
        if (last && last.kind === kind) last.items.push(item);
        else blocks.push({ kind, items: [item] });
      } else para.push(l);
    }
    flush();
  }
  return blocks;
}


/**
 * Whether a quest page is shown to search engines: its answer line is complete
 * (a start and a dungeon) and Exehn has written a note for it. Otherwise it is
 * noindex and out of the sitemap, but still there for readers.
 */
export function questIndexable(q: { id: number; pickup: string }, dungeons: unknown[]): boolean {
  return !!q.pickup?.trim() && dungeons.length > 0 && !!getQuestNote(q.id);
}
