// Keyboard + touch input. Touch buttons are DOM elements created by the UI.
export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false };
    this.pressed = new Set(); // one-shot actions consumed each frame
    this.listeners = [];
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if ([' ', 'e', 'enter', 'arrowup', 'w'].includes(k)) this.pressed.add('act');
      if (['escape', 'p'].includes(k)) this.pressed.add('pause');
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      this.listeners.forEach((f) => f(k));
      if (this.offKey) this.offKey(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.touch.left = this.touch.right = false;
    });
  }
  get dir() {
    let d = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a') || this.touch.left) d -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d') || this.touch.right) d += 1;
    return d;
  }
  take(action) {
    const had = this.pressed.has(action);
    this.pressed.delete(action);
    return had;
  }
  clear() {
    this.pressed.clear();
  }
  onKey(f) {
    this.listeners.push(f);
  }
}
