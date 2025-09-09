// micro/gateway.js
import express from "express";
import morgan from "morgan";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.GATEWAY_PORT || 4000;

// Multiple heavy targets, comma-separated
// e.g. "http://serverB:4001,http://serverA:5001"
const HEAVY_URLS = (process.env.HEAVY_URLS || "http://localhost:4001","http://localhost:5001","http://localhost:5002").split(",").map(s => s.trim());

// Single light target
const LIGHT_URL = process.env.LIGHT_URL || "http://localhost:4002";

// Simple round-robin picker
let idx = 0;
function pickHeavy() {
  const url = HEAVY_URLS[idx++ % HEAVY_URLS.length];
  return url;
}

// Shared proxy options (timeouts + error mapping)
const baseProxy = {
  changeOrigin: true,
  timeout: Number(process.env.GW_TIMEOUT_MS || 10000),
  proxyTimeout: Number(process.env.GW_PROXY_TIMEOUT_MS || 10000),
  onError(err, req, res) {
    if (!res.headersSent) {
      res.status(504).json({ ok: false, error: "gateway_timeout_or_error", detail: String(err) });
    }
  },
};

// /heavy/* -> any heavy instance (round-robin)
app.use(
  "/heavy",
  createProxyMiddleware({
    ...baseProxy,
    router: () => pickHeavy(),          // pick a heavy per-request
    pathRewrite: { "^/heavy": "" },     // /heavy/spin -> /spin
  })
);

// /light and /io -> light service
app.use("/light", createProxyMiddleware({ target: LIGHT_URL, ...baseProxy }));
app.use("/io",    createProxyMiddleware({ target: LIGHT_URL, ...baseProxy }));

app.get("/", (_req, res) => {
  res.send(
    `Gateway up.
     /light       -> ${LIGHT_URL}
     /io          -> ${LIGHT_URL}
     /heavy/*     -> ${HEAVY_URLS.join(", ")}`
  );
});

app.listen(PORT, () => {
  console.log(`Gateway listening on http://localhost:${PORT}`);
  console.log(`HEAVY_URLS=${HEAVY_URLS.join(", ")}  LIGHT_URL=${LIGHT_URL}`);
});
