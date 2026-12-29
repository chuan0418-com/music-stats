importScripts('t2s.js', 'core.js', 'engine.js');
const handle = Engine.create((m) => postMessage(m));
let queue = Promise.resolve();
onmessage = (e) => { queue = queue.then(() => handle(e.data)); };
