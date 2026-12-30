import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Game } from "@/game/Game";
import { TitleScreen } from "@/game/TitleScreen";
import { loadingAnimation } from "@/game/assets";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Elise Quest" },
      { name: "description", content: "Walk around a cosy bedroom as Elise in this small 3D game." },
      { property: "og:title", content: "Elise Quest" },
      { property: "og:description", content: "Walk around a cosy bedroom as Elise in this small 3D game." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const [playing, setPlaying] = useState(false);
  // Fetch the loading animation while the title shows, so it plays the moment Play is pressed.
  useEffect(() => {
    const img = new Image();
    img.src = loadingAnimation.url;
  }, []);
  return playing ? <Game /> : <TitleScreen onPlay={() => setPlaying(true)} />;
}
