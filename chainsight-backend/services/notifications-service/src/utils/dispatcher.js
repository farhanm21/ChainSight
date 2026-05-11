const { logger } = require('./logger');

/**
 * dispatcher.js
 * 
 * Extensible alert dispatcher. Currently logs all notifications.
 * In production, wire up:
 *   - AWS SES for email
 *   - AWS SNS SMS for critical cold chain alerts
 *   - Slack webhook for ops team
 *   - PagerDuty for CRITICAL severity
 */

async function dispatch(notification) {
  const { eventType, severity, title, message } = notification;

  // Always log
  const logFn = severity === 'CRITICAL' ? logger.error : severity === 'WARNING' ? logger.warn : logger.info;
  logFn.call(logger, `[DISPATCH] ${title}: ${message}`);

  // Route by severity
  if (severity === 'CRITICAL') {
    await dispatchCritical(notification);
  } else if (severity === 'WARNING') {
    await dispatchWarning(notification);
  } else {
    await dispatchInfo(notification);
  }
}

async function dispatchCritical(notification) {
  logger.warn(`CRITICAL ALERT → would page on-call engineer: ${notification.title}`);
  // TODO: await sendPagerDuty(notification);
  // TODO: await sendSMS(notification, process.env.ON_CALL_PHONE);
}

async function dispatchWarning(notification) {
  logger.info(`WARNING ALERT → would notify ops channel: ${notification.title}`);
  // TODO: await sendSlackWebhook(process.env.SLACK_OPS_WEBHOOK, notification);
  // TODO: await sendEmail(process.env.OPS_EMAIL, notification);
}

async function dispatchInfo(notification) {
  // Info events — dashboard only, no external channel needed
}

module.exports = { dispatch };
