// The model sends text in uneven blocks. This releases it word by word.
export function createTypewriter(onText) {
  const queue = [];
  let shown = "";
  let timer = null;
  let waiting = [];

  const tick = () => {
    // Speed up when far behind; dump everything in a background tab.
    const count = document.hidden ? queue.length : Math.max(1, Math.ceil(queue.length / 40));
    shown += queue.splice(0, count).join("");
    onText(shown);

    if (queue.length === 0) {
      clearInterval(timer);
      timer = null;
      waiting.forEach((resolve) => resolve());
      waiting = [];
    }
  };

  return {
    push(text) {
      queue.push(...(text.match(/\s*\S+\s*|\s+/g) || []));
      if (queue.length) timer ??= setInterval(tick, 30);
    },
    // Resolves once every received word is on screen.
    drain() {
      return queue.length ? new Promise((resolve) => waiting.push(resolve)) : Promise.resolve();
    },
  };
}