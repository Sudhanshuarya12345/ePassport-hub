import Queue from "bull";
import nodemailer from "nodemailer";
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

// Setup Email Queue using Bull (Redis dependency simulated or connected)
// REDIS_URL is optional. If absent, emails are sent directly via SMTP.
const redisUrl = env("REDIS_URL");
const emailQueue = redisUrl ? new Queue("email-notifications", redisUrl) : null;
const smtpPort = parseNumber(env("SMTP_PORT", "587"), 587);
const smtpSecureEnv = process.env.SMTP_SECURE;
let smtpSecure = smtpSecureEnv === undefined || smtpSecureEnv === null || String(smtpSecureEnv).trim() === ""
  ? smtpPort === 465
  : parseBoolean(smtpSecureEnv, smtpPort === 465);

if (smtpPort === 465 && smtpSecure === false) {
  // Port 465 requires TLS; override risky misconfiguration.
  smtpSecure = true;
}

const smtpConfig = {
  host: env("SMTP_HOST"),
  port: smtpPort,
  secure: smtpSecure,
  user: env("SMTP_USER"),
  pass: env("SMTP_PASS"),
  from: env("SMTP_FROM") || env("SMTP_USER"),
  service: env("SMTP_SERVICE"),
  family: parseNumber(env("SMTP_DNS_FAMILY"), undefined),
  connectionTimeout: parseNumber(env("SMTP_CONNECTION_TIMEOUT_MS", "15000"), 15000),
  greetingTimeout: parseNumber(env("SMTP_GREETING_TIMEOUT_MS", "15000"), 15000),
  socketTimeout: parseNumber(env("SMTP_SOCKET_TIMEOUT_MS", "25000"), 25000),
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

  if (config.service) {
    options.service = config.service;
  } else {
    options.host = config.host;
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

  if (isGmail) {
    const variants = [
      { port: 587, secure: false },
      { port: 465, secure: true },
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

const sendEmailWithSmtp = async ({ to, subject, body }) => {
  if (!isSmtpConfigured()) {
    throw new Error("SMTP settings are not fully configured.");
  }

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
  console.log("REDIS_URL not configured. OTP emails will be sent directly via SMTP.");
}

/**
 * Pushes an email to the queue for background processing.
 */
export const queueEmail = async (to, subject, body) => {
  // If Redis queue is unavailable, fallback to direct SMTP call.
  const isReady = emailQueue && emailQueue.client && emailQueue.client.status === "ready";

  if (isReady) {
    try {
        const job = await emailQueue.add(
          { to, subject, body },
          { attempts: 3, backoff: 5000, removeOnComplete: true }
        );
        await job.finished();
        return;
    } catch (error) {
      console.error("Failed to enqueue email job, falling back to direct SMTP send:", error.message);
    }
  }

  await sendEmailWithSmtp({ to, subject, body });
};

export default emailQueue;
