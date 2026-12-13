const {EventEmitter}=require("node:events")
function connectPipe(input, output) {
  const pending = new Map();
  const events = new EventEmitter();
  let id = 0;
  let failure;
  let buffer = '';
  const close = () => {
    if (failure) return;
    failure = new Error('Antigravity 的本地调试连接已关闭。');
    for (const finish of pending.values()) finish(failure);
    events.emit('disconnect', failure);
  };
  input.on('error', close);
  output.on('error', close);
  output.once('end', close);
  output.setEncoding('utf8').on('data', data => {
    if (failure) return;
    buffer += data;
    let boundary;
    while ((boundary = buffer.indexOf('\0')) !== -1) {
      const message = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 1);
      let reply;
      try { reply = JSON.parse(message); } catch (_) { close(); return; }
      if (reply.id !== undefined) {
        pending.get(reply.id)?.(reply.error && new Error(reply.error.message), reply.result);
      } else if (reply.method) {
        events.emit('message', reply);
      }
    }
    if (buffer.length > 8 * 1024 * 1024) close();
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (failure) return reject(failure);
    const request = ++id;
    const finish = (error, result) => {
      clearTimeout(timer);
      pending.delete(request);
      if (error) reject(error);
      else resolve(result);
    };
    const timer = setTimeout(() => finish(new Error('连接 Codex 超时。')), 30000);
    pending.set(request, finish);
    input.write(JSON.stringify({ id: request, method, params, sessionId }) + '\0');
  });
  return { send, events, close };
}

module.exports=connectPipe
