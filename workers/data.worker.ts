self.addEventListener('message', (e: MessageEvent) => {
  console.log('Worker stub received message:', e.data);
});
