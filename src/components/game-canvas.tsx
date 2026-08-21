import { useCallback, useEffect, useRef } from "react";
import { GameOverlay } from "@/components/game-overlay";
import { TouchControls } from "@/components/touch-controls";
import { createGame, type Game } from "@/game/engine";
import { useGameStore } from "@/game/store";

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 700;
    useGameStore.setState({ isCoarse: coarse });
    const game = createGame(canvas);
    gameRef.current = game;
    game.applySettings();
    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  const onTouch = useCallback((roll: number, pitch: number, flare: boolean) => {
    gameRef.current?.setTouch(roll, pitch, flare);
  }, []);

  return (
    <div className="game-root">
      <canvas ref={canvasRef} className="game-canvas" />
      <GameOverlay />
      <TouchControls onChange={onTouch} />
    </div>
  );
}
