import { Fragment } from "react";
import { noteBlocks, type DungeonNote } from "@/app/lib/notes";

/** **bold** inside a line of a note. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return <>{parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>))}</>;
}

export function NoteText({ text }: { text: string }) {
  return (
    <>
      {noteBlocks(text).map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>
            <Inline text={b.text} />
          </p>
        ) : b.kind === "ol" ? (
          <ol key={i}>
            {b.items.map((it, j) => (
              <li key={j}>
                <Inline text={it} />
              </li>
            ))}
          </ol>
        ) : (
          <ul key={i}>
            {b.items.map((it, j) => (
              <li key={j}>
                <Inline text={it} />
              </li>
            ))}
          </ul>
        ),
      )}
    </>
  );
}

/** The "Before you go in" note at the top of a dungeon page (English only). */
export function DungeonNoteBox({ note }: { note: DungeonNote }) {
  return (
    <section className="wf-note-box" aria-labelledby="wf-note-title">
      <h2 id="wf-note-title" className="wf-note-title">Before you go in</h2>
      <NoteText text={note.before_you_go} />
    </section>
  );
}
