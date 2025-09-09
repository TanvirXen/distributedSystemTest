import express from "express";
import morgan from "morgan";
import cors from "cors";

const app = express();
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.HEAVY_PORT || 4001;

// --- Overload controls (tweak for your demo) ---
const MAX_ACTIVE = Number(process.env.HEAVY_MAX_ACTIVE || 4);     // max concurrent heavy ops
const LAG_THRESHOLD_MS = Number(process.env.LAG_THRESHOLD_MS || 200); // fail if event-loop lag too high

let active = 0;
let lagMs = 0;

// crude event-loop lag monitor via timer drift
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  // expected interval ≈ 100ms; anything beyond is lag
  const drift = now - last - 100;
  lagMs = drift > 0 ? drift : 0;
  last = now;
}, 100).unref();

// Helpers
function spinCpu(ms = 1000) {
  const end = Date.now() + Number(ms);
  while (Date.now() < end) Math.sqrt(Math.random());
}

function fib(n) {
  n = Number(n);
  if (n <= 1) return n;
  return fib(n - 1) + fib(n - 2);
}

// Fail-fast guard when overloaded
function isOverloaded() {
  return active >= MAX_ACTIVE || lagMs >= LAG_THRESHOLD_MS;
}
function maybeReject(res) {
  if (isOverloaded()) {
    res.status(503).json({
      ok: false,
      reason: "overloaded",
      active,
      maxActive: MAX_ACTIVE,
      lagMs,
      lagThreshold: LAG_THRESHOLD_MS,
      pid: process.pid,
    });
    return true;
  }
  return false;
}

// Routes
app.get("/spin", (req, res) => {
  if (maybeReject(res)) return;
  active++;
  try {
    const ms = Number(req.query.ms || 2000);
    spinCpu(ms);
    res.json({ ok: true, type: "spin", ms, service: "heavy", pid: process.pid });
  } finally {
    active--;
  }
});

app.get("/fib", (req, res) => {
  if (maybeReject(res)) return;
  active++;
  try {
    const n = Number(req.query.n || 40); // 40 is heavy
    const result = fib(n);
    res.json({ ok: true, type: "fib", n, result, service: "heavy", pid: process.pid });
  } finally {
    active--;
  }
});

// Status endpoint for dashboards
app.get("/status", (_req, res) => {
  res.json({
    service: "heavy",
    active,
    maxActive: MAX_ACTIVE,
    lagMs,
    lagThreshold: LAG_THRESHOLD_MS,
    pid: process.pid,
  });
});

app.get("/", (_req, res) => res.send("Heavy service: /spin?ms=2000 /fib?n=40 /status"));

app.listen(PORT, () => {
  console.log(`Heavy service listening on http://localhost:${PORT}`);
  console.log(`MAX_ACTIVE=${MAX_ACTIVE}  LAG_THRESHOLD_MS=${LAG_THRESHOLD_MS}`);
});
