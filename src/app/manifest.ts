import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KineHSK · Tiếng Trung cho người Việt",
    short_name: "KineHSK",
    lang: "vi",
    start_url: "/",
    display: "standalone",
    theme_color: "#0f766e",
    background_color: "#f8fafc",
    icons: [{ src: "/kine.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
