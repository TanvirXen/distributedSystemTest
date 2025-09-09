import express from "express";
import morgan from "morgan";
import cors from "cors";

const app = express();
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.LIGHT_PORT || 4002;

app.get("/light", (req, res) => {
  res.json({ ok: true, now: Date.now(), service: "light", pid: process.pid });
});

app.get("/io", async (req, res) => {
  await new Promise(r => setTimeout(r, 100));
  res.json({ ok: true, type: "io", delayMs: 100, service: "light", pid: process.pid });
});

app.get("/", (_req, res) => res.send("Light service: /light /io"));

app.listen(PORT, () => {
  console.log(`Light service listening on http://localhost:${PORT}`);
});
