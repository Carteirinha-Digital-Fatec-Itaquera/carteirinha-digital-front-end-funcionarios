import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./style.module.css";

type Props = {
  frontLabel?: string;
  backLabel?: string;
  front: ReactNode;
  back: ReactNode;
  viewportClassName?: string;
  innerClassName?: string;
  frontClassName?: string;
  backClassName?: string;
  hideHint?: boolean;
  onSideChange?: (back: boolean) => void;
};

export default function CardFlip({
  front,
  back,
  frontLabel,
  backLabel,
  viewportClassName = "",
  innerClassName = "",
  frontClassName = "",
  backClassName = "",
  hideHint = false,
  onSideChange,
}: Props) {
  const [showBack, setShowBack] = useState(false);
  const [turning, setTurning] = useState(false);
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hintId = useId();
  const stateId = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  function finish() {
    clearTimeout(timer.current);
    locked.current = false;
    setTurning(false);
  }

  function flip() {
    if (locked.current) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    locked.current = !reduced;
    setTurning(!reduced);
    setShowBack((previous) => !previous);
    onSideChange?.(!showBack);
    if (!reduced) timer.current = setTimeout(finish, 800);
  }

  return (
    <>
      <div className={styles.viewport + " " + viewportClassName}>
        <div
          className={
            styles.inner +
            (showBack ? " " + styles.flipped : "") +
            " " +
            innerClassName
          }
          onTransitionEnd={(event) => {
            if (
              event.target === event.currentTarget &&
              event.propertyName === "transform"
            )
              finish();
          }}
        >
          <div
            role={frontLabel ? "article" : undefined}
            aria-label={frontLabel}
            className={styles.face + " " + frontClassName}
            aria-hidden={showBack}
            inert={showBack}
          >
            {front}
          </div>
          <div
            role={backLabel ? "article" : undefined}
            aria-label={backLabel}
            className={styles.face + " " + styles.back + " " + backClassName}
            aria-hidden={!showBack}
            inert={!showBack}
          >
            {back}
          </div>
        </div>
        <button
          type="button"
          className={styles.surface}
          aria-label={
            showBack
              ? "Verso da carteirinha. Mostrar frente da carteirinha"
              : "Frente da carteirinha. Mostrar verso da carteirinha"
          }
          aria-pressed={showBack}
          aria-describedby={(hideHint ? "" : hintId + " ") + stateId}
          data-turning={turning}
          onClick={flip}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              if (!event.repeat) flip();
            }
          }}
        />
      </div>
      {!hideHint && (
        <p id={hintId} className={styles.hint}>
          Toque para virar a carteirinha
        </p>
      )}
      <span
        id={stateId}
        className={styles.state}
        aria-live="polite"
        aria-atomic="true"
      >
        {showBack ? "Verso da carteirinha" : "Frente da carteirinha"}
      </span>
    </>
  );
}
