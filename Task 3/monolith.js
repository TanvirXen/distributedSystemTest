import express from "express";
import morgan from "morgan";
import cors from "cors";

const app = express();
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.PORT || 3000;

// Busy-loop CPU for `ms` milliseconds
function spinCpu(ms = 1000) {
  const end = Date.now() + Number(ms);
  // do some meaningless math to burn CPU
  while (Date.now() < end) Math.sqrt(Math.random());
}

// A slow Fibonacci (CPU-bound) for demonstration
function fib(n) {
  n = Number(n);
  if (n <= 1) return n;
  return fib(n - 1) + fib(n - 2);
}

// Lightweight route: should be instant
app.get("/light", (req, res) => {
  res.json({ ok: true, now: Date.now(), pid: process.pid });
});

// Simulated async I/O (non-blocking)
app.get("/io", async (req, res) => {
  await new Promise(r => setTimeout(r, 100)); // pretend DB call
  res.json({ ok: true, type: "io", delayMs: 100, pid: process.pid });
});

// HEAVY CPU (blocks event loop)
app.get("/heavy/spin", (req, res) => {
  const ms = Number(req.query.ms || 2000);
  spinCpu(ms);
  res.json({ ok: true, type: "spin", ms, pid: process.pid });
});

app.get("/heavy/fib", (req, res) => {
  const n = Number(req.query.n || 40); // 40 is heavy
  const result = fib(n);
  res.json({ ok: true, type: "fib", n, result, pid: process.pid });
});

app.get("/", (_req, res) => {
  res.send("Monolith up. Routes: /light /io /heavy/spin?ms=2000 /heavy/fib?n=40");
});

app.listen(PORT, () => {
  console.log(`Monolith listening on http://localhost:${PORT}`);
});
