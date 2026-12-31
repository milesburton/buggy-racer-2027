// @ts-check
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [
    starlight({
      title: "Buggy Racer 2027",
      description: "A mid-80s style pixel-art off-road racer.",
      sidebar: [
        { label: "Overview", slug: "index" },
        { label: "Design", items: [{ slug: "design/game" }, { slug: "design/courses" }] },
        { label: "Guides", items: [{ slug: "guides/developing" }] },
        {
          label: "Reference",
          items: [{ slug: "reference/architecture" }, { slug: "reference/roadmap" }],
        },
      ],
    }),
  ],
});
