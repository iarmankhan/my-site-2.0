/** A value that is pulled towards `to` and overshoots a little. */
export class Spring {
  x = 0;
  v = 0;
  to = 0;

  constructor(
    private readonly stiffness: number,
    private readonly damping: number,
  ) {}

  step(dt: number) {
    this.v +=
      ((this.to - this.x) * this.stiffness - this.v * this.damping) * dt;
    this.x += this.v * dt;
  }

  /** Puts it somewhere at rest. */
  set(x = 0) {
    this.x = x;
    this.to = x;
    this.v = 0;
  }
}
