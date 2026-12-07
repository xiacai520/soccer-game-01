export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 900, y: 416, down: false, rightDown: false, clicked: false, rightReleased: false };

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointermove', (event) => this.updateMouse(event));
    canvas.addEventListener('pointerdown', (event) => {
      this.updateMouse(event);
      canvas.setPointerCapture?.(event.pointerId);
      if (event.button === 2) this.mouse.rightDown = true;
      else {
        this.mouse.down = true;
        this.mouse.clicked = true;
      }
    });
    canvas.addEventListener('pointerup', (event) => {
      this.updateMouse(event);
      if (event.button === 2) {
        this.mouse.rightDown = false;
        this.mouse.rightReleased = true;
      } else this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  updateMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
  }

  axis() {
    const x = Number(this.keys.has('d') || this.keys.has('arrowright')) - Number(this.keys.has('a') || this.keys.has('arrowleft'));
    const y = Number(this.keys.has('s') || this.keys.has('arrowdown')) - Number(this.keys.has('w') || this.keys.has('arrowup'));
    const size = Math.hypot(x, y) || 1;
    return { x: x / size, y: y / size, active: x !== 0 || y !== 0 };
  }

  wasPressed(...keys) {
    return keys.some((key) => this.pressed.has(key));
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.mouse.rightReleased = false;
  }
}
