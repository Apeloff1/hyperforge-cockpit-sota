import { useRef, useState, type PointerEvent } from "react";
import { useGameStore } from "@/game/store";

export function TouchControls({
  onChange,
}: {
  onChange: (roll: number, pitch: number, flare: boolean) => void;
}) {
  const phase = useGameStore((s) => s.phase);
  const isCoarse = useGameStore((s) => s.isCoarse);
  const baseRef = useRef<HTMLDivElement>(null);
  const axes = useRef({ roll: 0, pitch: 0, flare: false });
  const [knob, setKnob] = useState({ x: 56, y: 56 });
  const [held, setHeld] = useState(false);
  const pointer = useRef<number | null>(null);

  if (!isCoarse || phase === "title") return null;

  function emit() {
    onChange(axes.current.roll, axes.current.pitch, axes.current.flare);
  }

  function setFromEvent(e: PointerEvent<HTMLDivElement>) {
    const el = baseRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = r.width * 0.38;
    const m = Math.hypot(dx, dy);
    if (m > max) {
      dx = (dx / m) * max;
      dy = (dy / m) * max;
    }
    setKnob({ x: r.width / 2 + dx, y: r.height / 2 + dy });
    axes.current.roll = -dx / max;
    axes.current.pitch = -dy / max;
    emit();
  }

  return (
    <div className="touch-zone absolute inset-0 z-20">
      <div
        ref={baseRef}
        className="touch-stick-base"
        onPointerDown={(e) => {
          pointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromEvent(e);
        }}
        onPointerMove={(e) => {
          if (pointer.current !== e.pointerId) return;
          setFromEvent(e);
        }}
        onPointerUp={(e) => {
          if (pointer.current !== e.pointerId) return;
          pointer.current = null;
          setKnob({ x: 56, y: 56 });
          axes.current.roll = 0;
          axes.current.pitch = 0;
          emit();
        }}
        onPointerCancel={() => {
          pointer.current = null;
          setKnob({ x: 56, y: 56 });
          axes.current.roll = 0;
          axes.current.pitch = 0;
          emit();
        }}
      >
        <div className="touch-stick-knob" style={{ left: knob.x, top: knob.y }} />
      </div>
      {phase === "playing" && (
        <button
          className="touch-flare"
          data-held={held ? "true" : "false"}
          onPointerDown={(e) => {
            e.preventDefault();
            axes.current.flare = true;
            setHeld(true);
            emit();
          }}
          onPointerUp={() => {
            axes.current.flare = false;
            setHeld(false);
            emit();
          }}
          onPointerCancel={() => {
            axes.current.flare = false;
            setHeld(false);
            emit();
          }}
        >
          Flare
        </button>
      )}
    </div>
  );
}
