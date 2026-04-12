import Queue from "bull";
import nodemailer from "nodemailer";
import dns from "node:dns";
import dotenv from "dotenv";

dotenv.config();

const env = (key, fallback = "") => {
  const value = process.env[key];
  if (value === undefined || value === null) {
    return fallback;
  }

  const normalized = String(value).trim();
  return normalized === "" ? fallback : normalized;
};

const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  const normalized = String(value).trim().toLowerCase();
  return ["1", "true", "yes", "on"].includes(normalized);
};

const parseNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const smtpDnsResultOrder = env("SMTP_DNS_RESULT_ORDER", "ipv4first").toLowerCase();
if (typeof dns.setDefaultResultOrder === "function") {
  if (smtpDnsResultOrder === "ipv4first" || smtpDnsResultOrder === "verbatim") {
    dns.setDefaultResultOrder(smtpDnsResultOrder);
  }
}

// Setup Email Queue using Bull (Redis dependency simulated or connected)
// REDIS_URL is optional. If absent, emails are sent directly via SMTP.
const redisUrl = env("REDIS_URL");
const configuredDeliveryMode = env("EMAIL_DELIVERY_MODE", "direct").toLowerCase();
const emailDeliveryMode = configuredDeliveryMode === "redis" ? "redis" : "direct";
const useRedisQueue = emailDeliveryMode === "redis" && Boolean(redisUrl);
const emailQueue = useRedisQueue ? new Queue("email-notifications", redisUrl) : null;
const smtpPort = parseNumber(env("SMTP_PORT", "587"), 587);
const smtpService = env("SMTP_SERVICE");
const smtpHostFallbackByService = {
  gmail: "smtp.gmail.com",
  outlook: "smtp.office365.com",
  hotmail: "smtp.office365.com",
  yahoo: "smtp.mail.yahoo.com",
  icloud: "smtp.mail.me.com",
};
const resolvedSmtpHost = env("SMTP_HOST") || smtpHostFallbackByService[smtpService.toLowerCase()] || "";
const smtpSecureEnv = process.env.SMTP_SECURE;
let smtpSecure = smtpSecureEnv === undefined || smtpSecureEnv === null || String(smtpSecureEnv).trim() === ""
  ? smtpPort === 465
  : parseBoolean(smtpSecureEnv, smtpPort === 465);

if (smtpPort === 465 && smtpSecure === false) {
  // Port 465 requires TLS; override risky misconfiguration.
  smtpSecure = true;
}

const smtpConfig = {
  host: resolvedSmtpHost,
  port: smtpPort,
  secure: smtpSecure,
  user: env("SMTP_USER"),
  pass: env("SMTP_PASS"),
  from: env("SMTP_FROM") || env("SMTP_USER"),
  service: smtpService,
  family: parseNumber(env("SMTP_DNS_FAMILY", "4"), 4),
  connectionTimeout: parseNumber(env("SMTP_CONNECTION_TIMEOUT_MS", "5000"), 5000),
  greetingTimeout: parseNumber(env("SMTP_GREETING_TIMEOUT_MS", "5000"), 5000),
  socketTimeout: parseNumber(env("SMTP_SOCKET_TIMEOUT_MS", "10000"), 10000),
};

const isSmtpConfigured = () => {
  const hasTransportTarget = Boolean(smtpConfig.service || smtpConfig.host);

  return Boolean(
    hasTransportTarget &&
      smtpConfig.port &&
      smtpConfig.user &&
      smtpConfig.pass &&
      smtpConfig.from
  );
};

let smtpTransporter;

const buildTransportOptions = (config) => {
  const options = {
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: config.connectionTimeout,
    greetingTimeout: config.greetingTimeout,
    socketTimeout: config.socketTimeout,
  };

  if (config.family === 4 || config.family === 6) {
    options.family = config.family;
  }

  if (config.host) {
    options.host = config.host;
  } else if (config.service) {
    options.service = config.service;
  }

  return options;
};

const getFallbackConfigs = () => {
  const fallbacks = [];
  const host = (smtpConfig.host || "").toLowerCase();
  const isGmail = smtpConfig.service.toLowerCase() === "gmail" || host.includes("gmail.com");

  const addFallback = (config) => {
    const signature = `${config.service || config.host}|${config.port}|${config.secure}|${config.family || 0}`;
    const exists = fallbacks.some((item) => `${item.service || item.host}|${item.port}|${item.secure}|${item.family || 0}` === signature);
    if (!exists) {
      fallbacks.push(config);
    }
  };

  // First fallback: force IPv4 in environments where IPv6 route is unavailable.
  if (smtpConfig.family !== 4) {
    addFallback({
      ...smtpConfig,
      family: 4,
    });
  }

  const variants = isGmail
    ? [
        { port: 587, secure: false },
        { port: 465, secure: true },
      ]
    : [
        { port: 587, secure: false },
        { port: 465, secure: true },
        { port: 2525, secure: false },
      ];

  for (const variant of variants) {
    if (variant.port === smtpConfig.port && variant.secure === smtpConfig.secure) {
      continue;
    }

    addFallback({
      ...smtpConfig,
      ...variant,
    });

    if (smtpConfig.family !== 4) {
      addFallback({
        ...smtpConfig,
        ...variant,
        family: 4,
      });
    }
  }

  return fallbacks;
};

const getSmtpTransporter = () => {
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport(buildTransportOptions(smtpConfig));
  }

  return smtpTransporter;
};

const isRetryableNetworkError = (error) => {
  const message = (error?.message || "").toLowerCase();
  const code = String(error?.code || "").toUpperCase();
  return (
    message.includes("timeout") ||
    message.includes("unreach") ||
    error?.code === "ETIMEDOUT" ||
    error?.code === "ESOCKET" ||
    code === "ENETUNREACH" ||
    code === "EHOSTUNREACH" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED"
  );
};

const SEND_TIMEOUT_MS = 20000; // Hard cap: entire SMTP flow must finish in 20s

const sendEmailWithSmtp = async ({ to, subject, body }) => {
  if (!isSmtpConfigured()) {
    throw new Error(
      "SMTP settings are not fully configured. Check SMTP_HOST (or SMTP_SERVICE), SMTP_USER, SMTP_PASS, and SMTP_FROM in your environment."
    );
  }

  // Wrap the entire primary + fallback flow in a hard timeout so the API
  // never hangs for minutes waiting on unreachable SMTP servers.
  return Promise.race([
    _sendWithFallbacks({ to, subject, body }),
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Email delivery timed out. Please verify your SMTP configuration (host, port, credentials, DNS family).")),
        SEND_TIMEOUT_MS
      )
    ),
  ]);
};

const _sendWithFallbacks = async ({ to, subject, body }) => {
  const sendPayload = {
    from: smtpConfig.from,
    to,
    subject,
    text: body,
  };

  const transporter = getSmtpTransporter();

  try {
    await transporter.sendMail(sendPayload);
  } catch (primaryError) {
    console.error("Primary SMTP send failed:", primaryError.code || primaryError.message);

    if (!isRetryableNetworkError(primaryError)) {
      throw primaryError;
    }

    const fallbacks = getFallbackConfigs();
    for (const fallbackConfig of fallbacks) {
      try {
        const fallbackTransporter = nodemailer.createTransport(buildTransportOptions(fallbackConfig));
        await fallbackTransporter.sendMail(sendPayload);
        smtpTransporter = fallbackTransporter;
        return;
      } catch (fallbackError) {
        console.error("  Fallback SMTP failed:", fallbackError.code || fallbackError.message);
        if (!isRetryableNetworkError(fallbackError)) {
          throw fallbackError;
        }
      }
    }

    throw primaryError;
  }
};

if (emailQueue) {
  let hasLoggedRedisConnectionError = false;

  emailQueue.on("error", (error) => {
    if (hasLoggedRedisConnectionError) {
      return;
    }

    hasLoggedRedisConnectionError = true;
    console.error("Email queue Redis connection error:", error.message);
    console.error("Falling back to direct SMTP delivery while Redis is unavailable.");
  });

  emailQueue.on("ready", () => {
    if (hasLoggedRedisConnectionError) {
      console.log("Email queue Redis connection restored.");
      hasLoggedRedisConnectionError = false;
    }
  });

  // Process Queue
  emailQueue.process(async (job, done) => {
    try {
      const { to, subject, body } = job.data;
      await sendEmailWithSmtp({ to, subject, body });

      done();
    } catch (error) {
      console.error(`Email sending failed for job ${job.id}:`, error);
      done(error);
    }
  });
} else if (process.env.NODE_ENV !== "test") {
  if (emailDeliveryMode === "redis" && !redisUrl) {
    console.warn("EMAIL_DELIVERY_MODE is set to redis but REDIS_URL is missing. Falling back to direct SMTP delivery.");
  } else if (redisUrl && emailDeliveryMode !== "redis") {
    console.log("EMAIL_DELIVERY_MODE is direct. Redis queue is disabled and OTP emails will be sent directly via SMTP.");
  } else {
    console.log("Redis queue disabled. OTP emails will be sent directly via SMTP.");
  }
}

/**
 * Hard timeout for the entire email send flow. This is a safety net above the
 * SEND_TIMEOUT_MS inside sendEmailWithSmtp to guarantee the caller never hangs.
 */
const QUEUE_EMAIL_TIMEOUT_MS = 25000;

/**
 * Pushes an email to the queue for background processing.
 */
export const queueEmail = async (to, subject, body) => {
  // Wrap everything in a hard timeout so the calling controller NEVER hangs.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), QUEUE_EMAIL_TIMEOUT_MS);

  try {
    await Promise.race([
      _doQueueEmail(to, subject, body),
      new Promise((_, reject) => {
        controller.signal.addEventListener("abort", () => {
          reject(new Error("Email delivery timed out after 25 seconds. Check SMTP configuration."));
        });
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

const _doQueueEmail = async (to, subject, body) => {
  console.log(`[Email] Sending to ${to} | SMTP configured: ${isSmtpConfigured()}`);

  // Always use direct SMTP for transactional emails (OTP, etc.).
  // The Bull/Redis queue is kept for future background batch emails,
  // but for user-facing OTP flow, direct SMTP with timeout is more reliable.
  console.log("[Email] Attempting direct SMTP send...");
  await sendEmailWithSmtp({ to, subject, body });
  console.log("[Email] Sent via direct SMTP successfully.");
};

export default emailQueue;
