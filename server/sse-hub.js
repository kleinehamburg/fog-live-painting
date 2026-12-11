export function createSseHub({ heartbeatMs = 15000 } = {}) {
  const clients = new Map();
  let eventId = 0;

  const timer = setInterval(() => {
    for (const res of clients.keys()) {
      if (!res.writableEnded) res.write(': ping\n\n');
    }
  }, heartbeatMs);
  timer.unref?.();

  function send(res, event, payload, id) {
    const nextId = id ?? ++eventId;
    res.write(`id: ${nextId}\nevent: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    return nextId;
  }

  return {
    add(req, res, { snapshot = null } = {}) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no'
      });
      res.write(': connected\n\n');
      clients.set(res, req);
      if (snapshot) send(res, 'snapshot', snapshot);
      req.on('close', () => clients.delete(res));
    },

    broadcast(event, payload, id = ++eventId) {
      for (const res of clients.keys()) {
        if (!res.writableEnded) send(res, event, payload, id);
      }
    },

    close() {
      clearInterval(timer);
      for (const res of clients.keys()) res.end();
      clients.clear();
    }
  };
}
