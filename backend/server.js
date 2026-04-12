import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import exportRoutes from "./routes/exportRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import officerRoutes from "./routes/officerRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

dotenv.config();
connectDB();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CLIENT_ORIGINS = [
  "http://localhost:5173",
  "https://e-passport-hub.vercel.app",
  "https://epassport-hub.vercel.app",
];

const normalizeOrigin = (origin = "") => String(origin).trim().replace(/\/+$/, "");
const toLower = (value = "") => String(value).toLowerCase();
const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  const normalized = String(value).trim().toLowerCase();
  return ["1", "true", "yes", "on"].includes(normalized);
};

const shouldTrustProxy = parseBoolean(process.env.TRUST_PROXY, process.env.NODE_ENV === "production");
if (shouldTrustProxy) {
  app.set("trust proxy", 1);
}

const normalizeConfiguredOrigin = (origin = "") => {
  const normalized = normalizeOrigin(origin);
  if (!normalized || normalized === "*" || normalized.startsWith("*.") || /^https?:\/\/\*\./i.test(normalized)) {
    return normalized;
  }

  if (/^https?:\/\//i.test(normalized)) {
    return normalized;
  }

  // Deployment UIs sometimes store hostnames without protocol.
  const isLocalhost = /^localhost(?::\d+)?$/i.test(normalized) || /^127\.0\.0\.1(?::\d+)?$/i.test(normalized);
  return `${isLocalhost ? "http" : "https"}://${normalized}`;
};

const isWildcardOriginPattern = (origin = "") => {
  const normalized = normalizeOrigin(origin);
  return normalized.startsWith("*.") || /^https?:\/\/\*\./i.test(normalized);
};

const getWildcardRule = (origin = "") => {
  const normalized = normalizeOrigin(origin);

  if (normalized.startsWith("*.")) {
    return { protocol: null, domain: normalized.slice(2) };
  }

  const wildcardMatch = normalized.match(/^(https?):\/\/\*\.(.+)$/i);
  if (wildcardMatch) {
    return {
      protocol: toLower(wildcardMatch[1]),
      domain: toLower(wildcardMatch[2]),
    };
  }

  return null;
};

const isWildcardMatch = (allowedOrigin, requestOrigin) => {
  const wildcardRule = getWildcardRule(allowedOrigin);
  if (!wildcardRule) {
    return false;
  }

  try {
    const requestUrl = new URL(normalizeOrigin(requestOrigin));
    const requestProtocol = toLower(requestUrl.protocol).replace(":", "");
    const requestHost = toLower(requestUrl.hostname);
    const expectedSuffix = `.${wildcardRule.domain}`;

    if (wildcardRule.protocol && requestProtocol !== wildcardRule.protocol) {
      return false;
    }

    return requestHost.endsWith(expectedSuffix);
  } catch {
    return false;
  }
};

const parseAllowedOrigins = (rawOrigins) => {
  return String(rawOrigins || "")
    .split(",")
    .map((origin) => normalizeConfiguredOrigin(origin))
    .filter(Boolean);
};

const defaultAllowedOrigins = parseAllowedOrigins(DEFAULT_CLIENT_ORIGINS.join(","));
const configuredAllowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL || "");
const allowedOrigins = Array.from(new Set([...defaultAllowedOrigins, ...configuredAllowedOrigins]));

if (process.env.NODE_ENV === "production" && configuredAllowedOrigins.length === 0) {
  console.warn("CLIENT_URL is not set or empty. Using built-in frontend origin defaults.");
}

const isOriginAllowed = (origin) => {
  const normalizedOrigin = normalizeOrigin(origin);

  return allowedOrigins.some((allowedOrigin) => {
    if (allowedOrigin === "*") {
      return true;
    }

    if (isWildcardMatch(allowedOrigin, normalizedOrigin)) {
      return true;
    }

    return toLower(allowedOrigin) === toLower(normalizedOrigin);
  });
};

const cspConnectSources = Array.from(
  new Set([
    "'self'",
    ...allowedOrigins.filter((origin) => origin !== "*" && !isWildcardOriginPattern(origin)),
  ])
);

if (cspConnectSources.length === 1) {
  cspConnectSources.push("http://localhost:5173");
}

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || isOriginAllowed(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: true,
  optionsSuccessStatus: 204,
};

/* ── Security Middleware ─────────────────────────────────────────────────── */
// Helmet: sets secure HTTP headers (HSTS, X-Frame-Options, CSP, etc.)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: cspConnectSources,
      },
    },
    crossOriginEmbedderPolicy: false, // Allow cross-origin for fonts
  })
);

// Prevent NoSQL injection attacks (sanitize $, . operators from req)
app.use(mongoSanitize());

// Prevent HTTP parameter pollution
app.use(hpp());

// CORS — locked to frontend origin only
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Logging — only in development
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
  app.use("/uploads", express.static(path.join(__dirname, "uploads")));
}

/* ── Rate Limiters ───────────────────────────────────────────────────────── */
const authLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5-minute window
  max: 15, // 15 attempts per window per IP
  message: {
    success: false,
    message: "Request limit reached within 5 minutes. Please wait for 5 minutes and try again.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    message: "Too many requests. Please slow down.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply general limiter to all API routes
app.use("/api", generalLimiter);

/* ── Health Check ────────────────────────────────────────────────────────── */
app.get("/api/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "PassFlow API" });
});

/* ── API Routes ──────────────────────────────────────────────────────────── */
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/application", applicationRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/appointment", appointmentRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/officer", officerRoutes);
app.use("/api/notifications", notificationRoutes);

/* ── Error Handling ──────────────────────────────────────────────────────── */
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`PassFlow API running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
});

export default app;