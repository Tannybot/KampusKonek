import { useRef, useState, type PointerEvent } from "react";
import { isGuide, useGame } from "@/lib/game";
import { challengeFor, type Mission } from "@/lib/passport";
import { PlaceIcon, Stamp, X } from "./Icons";
import { Portrait } from "./Portrait";

export function StampChallenge({
  mission,
  tried,
  answer,
}: {
  mission: Mission;
  tried: string[];
  answer: (id: string) => void;
}) {
  const content = useGame((game) => game.content);
  const quiz = challengeFor(mission, content);
  const choices = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<string>();

  // The handle is optional. The same answer buttons work by touch, mouse or keyboard.
  function choiceAt(e: PointerEvent) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const button = el?.closest<HTMLButtonElement>("button[data-choice]:enabled");
    if (button && choices.current?.contains(button)) return button.dataset.choice;
  }

  function moveStamp(e: PointerEvent<HTMLSpanElement>) {
    const handle = e.currentTarget;
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const box = handle.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    handle.style.setProperty("--drag-x", x + "px");
    handle.style.setProperty("--drag-y", y + "px");
    setTarget(choiceAt(e));
  }

  return (
    <div className="passport-quiz">
      <div className="passport-label">
        <Stamp size={18} /> Stamp challenge
      </div>
      <strong>{quiz.prompt}</strong>
      <div className="stamp-choices" ref={choices}>
        {quiz.choices.map((id) => {
          const wrong = tried.includes(id);
          return (
            <button
              key={id}
              data-choice={id}
              data-target={id === target}
              className="passport-answer"
              disabled={wrong}
              onClick={() => answer(id)}
            >
              {isGuide(id) ? <Portrait id={id} /> : <PlaceIcon id={id} size={34} />}
              {content.places.find((p) => p.id === id)?.name}
              {wrong && <X className="wrong-mark" />}
            </button>
          );
        })}
      </div>
      <div className="stamp-pad">
        <span
          className="stamp-handle"
          aria-hidden="true"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.dataset.dragging = "true";
            moveStamp(e);
          }}
          onPointerMove={moveStamp}
          onPointerUp={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const choice = choiceAt(e);
            if (choice) answer(choice);
          }}
          onLostPointerCapture={(e) => {
            delete e.currentTarget.dataset.dragging;
            setTarget(undefined);
          }}
        >
          <Stamp size={34} />
        </span>
        <div role="status">
          {tried.length ? (
            <>
              <b>Try again.</b> {quiz.hint}
            </>
          ) : (
            "Drag the stamp onto a choice or tap your answer."
          )}
        </div>
      </div>
    </div>
  );
}
