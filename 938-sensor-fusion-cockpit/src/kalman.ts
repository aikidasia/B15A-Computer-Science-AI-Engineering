/**
 * Lightweight 2D Constant-Velocity Kalman Filter for educational sensor fusion.
 * Tracks [x, y, vx, vy] and scalar position/velocity uncertainty variance.
 */
export class KalmanTrack2D {
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  /** Position uncertainty radius in world pixels */
  public uncertaintyPx: number;
  /** Velocity uncertainty */
  public velUncertainty: number;

  constructor(x: number, y: number, vx: number, vy: number) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.uncertaintyPx = 38;
    this.velUncertainty = 40;
  }

  /**
   * Predict next state forward by dt seconds.
   * smoothing01: 0 (low smoothing / high process noise) .. 1 (high smoothing / sluggish trust in model)
   */
  public predict(dt: number, smoothing01: number): void {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Process noise grows faster when smoothing is low; stays small when smoothing is high
    const processQ = (1.15 - smoothing01 * 0.92) * 32;
    this.uncertaintyPx = Math.min(95, Math.sqrt(this.uncertaintyPx * this.uncertaintyPx + processQ * dt * 28));
    this.velUncertainty = Math.min(120, this.velUncertainty + processQ * dt * 0.8);
  }

  /**
   * Fuse a weighted noisy measurement (measX, measY, measVx, measVy) with measurement noise R.
   * smoothing01 controls the Kalman Gain balance between trusting the prediction vs. new measurements.
   */
  public update(
    measX: number,
    measY: number,
    measVx: number,
    measVy: number,
    measNoisePx: number,
    hasVelocityMeasurement: boolean,
    smoothing01: number,
  ): void {
    // Effective measurement variance scales with noise and player smoothing slider
    const rPos = Math.max(4, measNoisePx * (0.45 + smoothing01 * 1.45));
    const pPos = this.uncertaintyPx;

    // Scalar Kalman gain K in [0.06, 0.92]
    const rawK = pPos / (pPos + rPos);
    const kPos = Math.max(0.05, Math.min(0.92, rawK * (1.28 - smoothing01 * 0.92)));

    const innovX = measX - this.x;
    const innovY = measY - this.y;

    this.x += kPos * innovX;
    this.y += kPos * innovY;

    // Velocity fusion: stronger when Radar contributes velocity directly
    const kVel = hasVelocityMeasurement
      ? Math.max(0.08, Math.min(0.85, (1.1 - smoothing01 * 0.78) * 0.65))
      : Math.max(0.03, Math.min(0.45, (1.0 - smoothing01 * 0.72) * 0.28));

    this.vx += kVel * (measVx - this.vx);
    this.vy += kVel * (measVy - this.vy);

    // Posterior uncertainty shrinks when measurement noise is low and Kalman gain is balanced
    const updatedP = (1 - kPos * 0.75) * pPos + measNoisePx * 0.14;
    this.uncertaintyPx = Math.max(10, Math.min(92, updatedP));
    this.velUncertainty = Math.max(6, (1 - kVel * 0.65) * this.velUncertainty);
  }

  /**
   * Predict future positions along the estimated velocity vector for trajectory visualization.
   */
  public getPredictedPath(steps = 5, stepSec = 0.35): Array<{ x: number; y: number }> {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 1; i <= steps; i++) {
      const t = i * stepSec;
      pts.push({
        x: this.x + this.vx * t,
        y: this.y + this.vy * t,
      });
    }
    return pts;
  }
}
