const WINDOW_MS = 10_000;
const MAX_EVENTS = 40;

function allowSocketEvent(socket) {
  const now = Date.now();
  const bucket = socket.data.rateLimit || { start: now, count: 0 };
  if (now - bucket.start > WINDOW_MS) {
    bucket.start = now;
    bucket.count = 0;
  }
  bucket.count += 1;
  socket.data.rateLimit = bucket;
  return bucket.count <= MAX_EVENTS;
}

module.exports = { allowSocketEvent };
