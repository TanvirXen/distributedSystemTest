import express from "express";
import morgan from "morgan";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();
app.use(cors());
app.use(morgan("dev"));

const PORT = process.env.GATEWAY_PORT || 4000;
const HEAVY_URL = process.env.HEAVY_URL || "http://localhost:4001";
const LIGHT_URL = process.env.LIGHT_URL || "http://localhost:4002";

// Proxy to the heavy service
app.use(
  "/heavy",
  createProxyMiddleware({
    target: HEAVY_URL,
    changeOrigin: true,
    pathRewrite: { "^/heavy": "" } // /heavy/spin -> /spin
  })
);

// Proxy to the light service
app.use(
  "/light",
  createProxyMiddleware({
    target: LIGHT_URL,
    changeOrigin: true
  })
);

app.use(
  "/io",
  createProxyMiddleware({
    target: LIGHT_URL,
    changeOrigin: true
  })
);

app.get("/", (_req, res) => {
  res.send(
    `Gateway up. Routes:
     /light       -> light service
     /io          -> light service
     /heavy/spin  -> heavy service
     /heavy/fib   -> heavy service`
  );
});

app.listen(PORT, () => {
  console.log(`Gateway listening on http://localhost:${PORT}`);
  console.log(`Using HEAVY_URL=${HEAVY_URL}  LIGHT_URL=${LIGHT_URL}`);
});
