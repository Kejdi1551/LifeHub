import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LifeHub",
    short_name: "LifeHub",
    description: "Your life, thoughtfully organized.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d100f",
    theme_color: "#0d100f",
    orientation: "any"
  };
}
