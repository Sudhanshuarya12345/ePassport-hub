import Queue from "bull";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// Setup Email Queue using Bull (Redis dependency simulated or connected)
// In production, configure redis connection details via process.env.REDIS_URL
const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const emailQueue = new Queue("email-notifications", redisUrl);
const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpFrom = process.env.SMTP_FROM;

const sendEmailWithSmtp = async ({ to, subject, body }) => {
  if (!smtpHost || !smtpPort || !smtpUser || !smtpPass || !smtpFrom) {
    throw new Error("SMTP settings are not fully configured.");
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: smtpFrom,
    to,
    subject,
    text: body,
  });
};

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

/**
 * Pushes an email to the queue for background processing.
 */
export const queueEmail = async (to, subject, body) => {
  // If Redis queue is unavailable, fallback to direct SMTP call.
  try {
     const isReady = emailQueue.client.status === 'ready';
     if (isReady) {
        await emailQueue.add(
          { to, subject, body },
          { attempts: 3, backoff: 5000, removeOnComplete: true }
        );
     } else {
      await sendEmailWithSmtp({ to, subject, body });
     }
  } catch (err) {
    throw err;
  }
};

export default emailQueue;
