import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      include: ["src/engine/**", "src/ui/**", "src/render/art.ts", "src/render/project3d.ts"],
      // Canvas, audio and DOM shells are exercised by the browser tests instead.
      exclude: [
        "src/ui/audio.ts",
        "src/ui/cabinet.ts",
        "src/ui/hud.ts",
        "src/ui/listeners.ts",
        "src/ui/screens.ts",
        "src/**/*.css",
      ],
      thresholds: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
  },
});
