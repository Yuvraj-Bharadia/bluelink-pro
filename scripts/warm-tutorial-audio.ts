// Prepares every tutorial read-aloud clip ahead of time, so nobody waits for one to be generated.
// Run after changing captions: bun scripts/warm-tutorial-audio.ts [site address, default http://localhost:8080]
import { TUTORIAL_LANGS, TUTORIAL_TOURS } from "../src/lib/tutorial-content";

const base = process.argv[2] ?? "http://localhost:8080";
const jobs: string[] = [];
for (const [tour, steps] of Object.entries(TUTORIAL_TOURS))
  for (const step of steps)
    for (const lang of TUTORIAL_LANGS) jobs.push(new URLSearchParams({ tour, step: step.id, lang: lang.code }).toString());

const failed: string[] = [];
let done = 0;
async function worker() {
  for (let job = jobs.pop(); job; job = jobs.pop()) {
    let ok = false;
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        const response = await fetch(`${base}/api/tutorial-audio?${job}`);
        await response.arrayBuffer();
        ok = response.ok;
      } catch {
        ok = false;
      }
    }
    if (!ok) failed.push(job);
    done += 1;
    if (done % 25 === 0) console.log(`${done} clips checked`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`${done} clips checked, ${failed.length} failed`);
for (const job of failed) console.log(`failed: ${job}`);
if (failed.length) process.exit(1);
