import { createFileRoute } from "@tanstack/react-router";
import { GameCanvas } from "@/components/game-canvas";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <GameCanvas />;
}
