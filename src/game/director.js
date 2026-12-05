// Tiny coroutine runner. Scripts are generator functions that yield:
//   number   -> wait that many seconds
//   function -> wait until it returns true
//   Promise  -> wait until it resolves (its value is sent back into the script)
export class Director {
  constructor() {
    this.tasks = [];
  }
  run(gen) {
    const task = { gen, wait: null, done: false, value: undefined };
    this.tasks.push(task);
    this.step(task);
    return task;
  }
  step(task) {
    let res;
    try {
      res = task.gen.next(task.value);
    } catch (e) {
      console.error(e);
      task.done = true;
      return;
    }
    task.value = undefined;
    if (res.done) {
      task.done = true;
      return;
    }
    const y = res.value;
    if (typeof y === 'number') task.wait = { t: y };
    else if (typeof y === 'function') task.wait = { fn: y };
    else if (y && typeof y.then === 'function') {
      task.wait = { pending: true };
      y.then((v) => {
        task.value = v;
        task.wait = null;
      });
    } else task.wait = null;
  }
  update(dt) {
    for (const task of this.tasks) {
      if (task.done) continue;
      let guard = 0;
      while (!task.done && guard++ < 20) {
        const w = task.wait;
        if (w) {
          if (w.pending) break;
          if (w.t !== undefined) {
            w.t -= dt;
            if (w.t > 0) break;
            dt = 0;
          } else if (w.fn && !w.fn()) break;
        }
        this.step(task);
      }
    }
    this.tasks = this.tasks.filter((t) => !t.done);
  }
  clear() {
    this.tasks = [];
  }
}
