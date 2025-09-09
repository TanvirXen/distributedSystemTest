// Usage: node load.js http://localhost:3000/heavy/spin?ms=2000 50 20
//        (targetURL concurrency durationSeconds)

const target = process.argv[2] || "http://localhost:3000/heavy/spin?ms=2000";
const concurrency = Number(process.argv[3] || 50);
const durationSec = Number(process.argv[4] || 20);

if (!global.fetch) {
  // Node 18+ has global fetch; if not, tell user.
  console.error("This script requires Node 18+ (global fetch).");
  process.exit(1);
}

let stop = false;
let completed = 0, failed = 0;

async function worker() {
  while (!stop) {
    const t0 = performance.now();
    try {
      const res = await fetch(target);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.text(); // drain
      completed++;
    } catch (e) {
      failed++;
    } finally {
      const t1 = performance.now();
      // tiny pause to avoid maxing socket pool
      if (t1 - t0 < 5) await new Promise(r => setTimeout(r, 5));
    }
  }
}

async function main() {
  console.log(`Hitting ${target} with concurrency=${concurrency} for ${durationSec}s`);
  const workers = Array.from({ length: concurrency }, () => worker());
  const end = Date.now() + durationSec * 1000;

  const reporter = setInterval(() => {
    console.log(`progress: completed=${completed} failed=${failed}`);
  }, 2000);

  while (Date.now() < end) await new Promise(r => setTimeout(r, 250));
  stop = true;
  await Promise.all(workers);
  clearInterval(reporter);
  console.log(`DONE. completed=${completed} failed=${failed}`);
}
main();
