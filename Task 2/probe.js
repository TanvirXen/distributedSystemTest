// Usage: node probe.js http://localhost:3000/light 200
//        (url intervalMs)
const url = process.argv[2] || "http://localhost:3000/light";
const interval = Number(process.argv[3] || 200);

if (!global.fetch) {
  console.error("This script requires Node 18+ (global fetch).");
  process.exit(1);
}

async function once() {
  const t0 = performance.now();
  try {
    const res = await fetch(url, { cache: "no-store" });
    const t1 = performance.now();
    process.stdout.write(`ok ${Math.round(t1 - t0)}ms  `);
  } catch {
    process.stdout.write(`ERR  `);
  }
}

(async function loop() {
  // eslint-disable-next-line no-constant-condition
  while (true) {
    await once();
    await new Promise(r => setTimeout(r, interval));
  }
})();
