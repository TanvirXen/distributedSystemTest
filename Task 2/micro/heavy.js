import express from "express";
import morgan from "morgan";
import cors from "cors";

const app = express();
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.HEAVY_PORT || 4001;

function spinCpu(ms = 1000) {
  const end = Date.now() + Number(ms);
  while (Date.now() < end) Math.sqrt(Math.random());
}

function fib(n) {
  n = Number(n);
  if (n <= 1) return n;
  return fib(n - 1) + fib(n - 2);
}

app.get("/spin", (req, res) => {
  const ms = Number(req.query.ms || 2000);
  spinCpu(ms);
  res.json({ ok: true, type: "spin", ms, service: "heavy", pid: process.pid });
});

app.get("/fib", (req, res) => {
  const n = Number(req.query.n || 40);
  const result = fib(n);
  res.json({ ok: true, type: "fib", n, result, service: "heavy", pid: process.pid });
});

app.get("/", (_req, res) => res.send("Heavy service: /spin?ms=2000 /fib?n=40"));

app.listen(PORT, () => {
  console.log(`Heavy service listening on http://localhost:${PORT}`);
});
