# Exehn's notes

English only. Other languages show nothing until a translation is added.

## dungeons.json

One entry per dungeon slug (the part after /dungeon/ in the address):

- `before_you_go`: the "Before you go in" note, shown above the overview.
  A blank line starts a new paragraph, a line starting with "- " is a list
  item, and **text** is bold. 60 to 120 words.

## quests.json

One entry per quest ID: `{ "96393": "One or more sentences." }`. A quest page
is indexed by Google (and listed in the sitemap) only when it has a note here
and its "Starts / Needs / Dungeon" line is complete. Without a note it stays
noindex.

## raid-loot.json

Extra raid loot on top of the addon's own (Systems/Raids.lua), by raid slug, then by
boss as the addon names it in English, each item as
`[itemId, "Name", "Slot, Type", quality]` (quality: 2 green, 3 blue,
4 purple, 5 orange). `_trash` holds the raid's trash drops. The Raids page
shows it as a table per boss, the raid's journal page in its Bosses tab,
and each item gets its own item page.

```json
{ "onyxias-lair": { "Onyxia": [[18705, "Mature Black Dragon Sinew", "Quest", 4]], "_trash": [] } }
```

`_ids` gives the real ID of addon items still listed at ID 0, by item name:
`{ "Tunic of the Restless": [278449, "Tunic of the Restless"] }`. Once the
addon has the real ID, the entry does nothing and can go.

## raids.json

The Raids page (/raids), English only:

- `intro`: the introduction under the page title. `date` (as 2026-12-10)
  is shown above it; `text` follows the same rules as a dungeon note
  ("1. " at the start of a line makes a numbered list).
- `articles`: one article per raid slug (barrow-deeps, hyjal-summit,
  onyxias-lair), shown in that raid's tab above its bosses. A raid without
  an article shows its picture, size, bosses and the journal link only.

