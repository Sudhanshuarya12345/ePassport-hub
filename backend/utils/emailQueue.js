import Queue from "bull";

// Setup Email Queue using Bull (Redis dependency simulated or connected)
// In production, configure redis connection details via process.env.REDIS_URL
const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const emailQueue = new Queue("email-notifications", redisUrl);

// Process Queue
emailQueue.process(async (job, done) => {
  try {
    const { to, subject, body } = job.data;
    
    // Simulate real SMTP provider (e.g. Resend, SendGrid) execution
    console.log(`\n[EMAIL QUEUED & SENT via Bull]`);
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}\n`);

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500));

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
  // If Redis is not available locally for demo execution, we fallback to direct console log
  try {
     const isReady = emailQueue.client.status === 'ready';
     if (isReady) {
        await emailQueue.add(
          { to, subject, body },
          { attempts: 3, backoff: 5000, removeOnComplete: true }
        );
     } else {
        // Fallback for missing local Redis setup
        console.log(`[DEV EMAIL FALLBACK] To: ${to} | Subj: ${subject} | Wait: 3s`);
     }
  } catch (err) {
     console.log(`[DEV EMAIL FALLBACK] Failed to push to queue. Message: To: ${to} | Subj: ${subject}`);
  }
};

export default emailQueue;
