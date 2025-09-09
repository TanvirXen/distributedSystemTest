const target = process.argv[2] || "http://localhost:4000/heavy/spin?ms=1200";
const concurrency = Number(process.argv[3] || 40);
const durationSec = Number(process.argv[4] || 25);

if (!global.fetch) { console.error("Requires Node 18+"); process.exit(1); }

let stop = false;
const statusCounts = new Map(); // e.g., 200, 429, 503
let netErr = 0;

async function worker() {
  while (!stop) {
    try {
      const res = await fetch(target, { cache: "no-store" });
      const k = res.status;
      statusCounts.set(k, (statusCounts.get(k) || 0) + 1);
      await res.text();
    } catch {
      netErr++;
    }
  }
}

(async () => {
  console.log(`Hitting ${target} concurrency=${concurrency} for ${durationSec}s`);
  const workers = Array.from({ length: concurrency }, () => worker());
  const end = Date.now() + durationSec * 1000;

  const reporter = setInterval(() => {
    const parts = [...statusCounts.entries()].map(([s, c]) => `${s}:${c}`).join(" ");
    console.log(`status ${parts}  netErr:${netErr}`);
  }, 2000);

  while (Date.now() < end) await new Promise(r => setTimeout(r, 250));
  stop = true;
  await Promise.all(workers);
  clearInterval(reporter);
  const parts = [...statusCounts.entries()].map(([s, c]) => `${s}:${c}`).join(" ");
  console.log(`DONE  status ${parts}  netErr:${netErr}`);
})();
