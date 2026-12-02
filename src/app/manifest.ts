import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ThankZ English",
    short_name: "ThankZ",
    description: "Học từ vựng tiếng Anh theo chủ đề bằng flashcard và AI.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0e1f19",
    theme_color: "#0e1f19",
    lang: "vi",
    categories: ["education", "productivity"],
    // Shows the app in the phone's share sheet; /translate reads these params (sharedText).
    share_target: {
      action: "/translate",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Học từ mới",
        short_name: "Học từ",
        description: "Sinh và luyện một bộ từ mới.",
        url: "/",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Lịch sử học",
        short_name: "Lịch sử",
        description: "Xem lại các từ đã lưu.",
        url: "/history",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
