// Fails when a PR touches files outside its lane (AGENTS.md §3.1). Lane = branch prefix `<lane>/...`.
// Usage: node scripts/check-lane-paths.mjs <branch> <base-ref>   (self-test: node scripts/check-lane-paths.mjs --test)
import { execFileSync } from "node:child_process";

const BUSOLA = /^apps\/android\/app\/src\/(main|test|androidTest)\/java\/ro\/hermes\/busola\//;
const ANDROID_PLATFORM = (f) =>
  /^apps\/android\/(docs\/|app\/src\/main\/(res\/|AndroidManifest\.xml))/.test(f) ||
  (BUSOLA.test(f) && /\/(platform|presentation|di)\/|\/(MainActivity|BusolaApplication)\.kt$/.test(f));

export const LANES = {
  engine: (f) =>
    (f.startsWith("packages/engine/") && !/^packages\/engine\/src\/(types|constants)\.ts$/.test(f)) ||
    f === "tasks/01-engine.md",
  server: (f) => f.startsWith("apps/server/") || f === "tasks/02-server.md",
  "web-scene": (f) => f.startsWith("apps/web/src/scene/") || f === "tasks/03-web-scene.md",
  "web-app": (f) =>
    (f.startsWith("apps/web/") && !f.startsWith("apps/web/src/scene/")) || f === "tasks/04-web-app.md",
  "android-core": (f) =>
    (f.startsWith("apps/android/") && !ANDROID_PLATFORM(f)) || f === "tasks/05-android-core.md",
  "android-platform": (f) => ANDROID_PLATFORM(f) || f === "tasks/06-android-platform.md",
};

/** Returns the files that lane `lane` may not touch; `lead` may touch everything. */
export function violations(lane, files) {
  if (lane === "lead") return [];
  const ok = LANES[lane];
  if (!ok)
    return [
      `unknown lane "${lane}" (branch must be <lane>/<topic>; lanes: lead, ${Object.keys(LANES).join(", ")})`,
    ];
  return files.filter((f) => !ok(f));
}

if (process.argv[2] === "--test") {
  const assert = (await import("node:assert/strict")).default;
  const A = "apps/android/app/src/main/java/ro/hermes/busola/";
  assert.deepEqual(violations("engine", ["packages/engine/src/city.ts", "tasks/01-engine.md"]), []);
  assert.deepEqual(violations("engine", ["packages/engine/src/types.ts"]), ["packages/engine/src/types.ts"]);
  assert.deepEqual(violations("web-app", ["apps/web/src/scene/Terrain.tsx"]), [
    "apps/web/src/scene/Terrain.tsx",
  ]);
  assert.deepEqual(violations("web-scene", ["apps/web/src/scene/Terrain.tsx"]), []);
  assert.deepEqual(
    violations("android-core", [A + "domain/SessionTracker.kt", "apps/android/build.gradle.kts"]),
    [],
  );
  assert.deepEqual(violations("android-core", [A + "platform/X.kt"]), [A + "platform/X.kt"]);
  assert.deepEqual(violations("android-platform", [A + "MainActivity.kt", A + "di/AppContainer.kt"]), []);
  assert.deepEqual(violations("lead", ["pnpm-lock.yaml"]), []);
  assert.equal(violations("nope", ["a"]).length, 1);
  console.log("check-lane-paths: ok");
} else {
  const [branch, base] = process.argv.slice(2);
  const lane = branch.split("/")[0];
  const files = execFileSync("git", ["diff", "--name-only", `${base}...HEAD`], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean);
  const bad = violations(lane, files);
  if (bad.length) {
    console.error(`Lane "${lane}" touched files outside its paths (AGENTS.md §3.1):\n  ${bad.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`lane "${lane}": ${files.length} files, all in its paths`);
}
