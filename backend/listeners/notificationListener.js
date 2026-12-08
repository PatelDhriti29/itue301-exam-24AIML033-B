const parcelEvents = require('../events/parcelEvents');

/**
 * Simulated asynchronous SMS notification delay (2 seconds).
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Listener for 'parcel-booked' events.
 * Runs asynchronously in the background without blocking the HTTP response.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS/email confirmation for ${trackingId} -> ${destinationCity} (${customerEmail || 'unknown'})`
    );

    await wait(2000);

    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | Notification delivered for ${trackingId}`
    );
  } catch (err) {
    console.error(
      `[NOTIFY] error | ${new Date().toISOString()} | Failed notification for ${trackingId}:`,
      err.message
    );
  }
});
