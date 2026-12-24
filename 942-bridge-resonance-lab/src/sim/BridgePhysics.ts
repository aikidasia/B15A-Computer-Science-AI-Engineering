import { BridgeControlState, ScenarioConfig, SimulationTelemetry } from '../types';

export class BridgePhysics {
  private x = 0;
  private v = 0;
  private phaseVortex = 0;
  private phaseNatural = 0;
  private smoothedAmp = 0.08;
  private stress = 0;
  private stableSeconds = 0;
  private elapsed = 0;
  private failed = false;

  /** Expose wave phases for synchronized oscilloscope rendering */
  public get vortexPhase(): number {
    return this.phaseVortex;
  }

  public get naturalPhase(): number {
    return this.phaseNatural;
  }

  public reset(): void {
    this.x = 0.04;
    this.v = 0;
    this.phaseVortex = 0;
    this.phaseNatural = 0;
    this.smoothedAmp = 0.06;
    this.stress = 0;
    this.stableSeconds = 0;
    this.elapsed = 0;
    this.failed = false;
  }

  /** Map stiffness slider (0..100) to bridge natural frequency in Hz (0.45..1.95 Hz) */
  public static stiffnessToHz(stiffness: number): number {
    const clamped = Math.max(0, Math.min(100, stiffness));
    return 0.45 + (clamped / 100) * 1.5;
  }

  /** Map wind speed (mph) to Strouhal vortex shedding frequency in Hz */
  public static windToVortexHz(windMph: number): number {
    return Math.max(0.35, windMph * 0.025);
  }

  public step(
    dt: number,
    controls: BridgeControlState,
    scenario: ScenarioConfig,
    options?: { protectTutorial?: boolean; isTitleDemo?: boolean }
  ): SimulationTelemetry {
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    const subSteps = Math.max(1, Math.ceil(safeDt / (1 / 120)));
    const h = safeDt / subSteps;

    const naturalFreqHz = BridgePhysics.stiffnessToHz(controls.stiffness);
    const windMph = scenario.windProfile(this.elapsed, controls.sandboxWindMph);
    const vortexFreqHz = BridgePhysics.windToVortexHz(windMph);
    const freqSeparationHz = Math.abs(naturalFreqHz - vortexFreqHz);

    // Resonance proximity: 1.0 at exact match, falls off cleanly past 0.28 Hz
    const resonanceProximity = Math.exp(-Math.pow(freqSeparationHz / 0.17, 2));

    // Aerodynamic wind-vents reduce vortex excitation force (up to 58% reduction)
    const ventFactor = 1 - (controls.vents / 100) * 0.58;

    // Hydraulic dampers increase structural damping ratio zeta (0.028 .. 0.30)
    const dampingRatio = 0.028 + (controls.dampers / 100) * 0.272;

    // Wind energy scales gently with wind speed
    const windScale = Math.pow(windMph / 42, 1.35);

    const omegaN = 2 * Math.PI * naturalFreqHz;
    const omegaV = 2 * Math.PI * vortexFreqHz;

    if (!this.failed) {
      for (let i = 0; i < subSteps; i++) {
        this.elapsed += h;
        this.phaseVortex += omegaV * h;
        this.phaseNatural += omegaN * h;

        // Aeroelastic flutter reduces effective damping when near resonance with closed vents
        const flutterNegativeDamping =
          resonanceProximity * ventFactor * 0.075 * Math.min(windScale, 1.8);
        const effectiveZeta = Math.max(0.012, dampingRatio - flutterNegativeDamping);

        // Driven harmonic force from vortex shedding
        const driveForce =
          0.38 * windScale * ventFactor * (0.45 + 1.55 * resonanceProximity) * Math.sin(this.phaseVortex);

        // Second-order ODE: x'' + 2*zeta*wn*x' + wn^2*x = wn^2 * driveForce
        const acc =
          omegaN * omegaN * (driveForce - this.x) - 2 * effectiveZeta * omegaN * this.v;

        this.v += acc * h;
        this.x += this.v * h;

        // Soft nonlinear cable tension clamp so motion stays physical
        if (Math.abs(this.x) > 1.45) {
          this.x = Math.sign(this.x) * 1.45;
          this.v *= 0.85;
        }
      }

      // Compute envelope amplitude from energy E = x^2 + (v/wn)^2
      const instantAmp = Math.sqrt(this.x * this.x + Math.pow(this.v / omegaN, 2));
      this.smoothedAmp += (instantAmp - this.smoothedAmp) * Math.min(1, safeDt * 5.5);

      const isDanger = this.smoothedAmp > 0.44 || (resonanceProximity > 0.62 && this.smoothedAmp > 0.3);
      const isStable = this.smoothedAmp < 0.36 && resonanceProximity < 0.55;

      if (!options?.isTitleDemo) {
        if (this.smoothedAmp > 0.42) {
          const excess = this.smoothedAmp - 0.42;
          const stressRate = (14 + excess * 46) * (0.65 + 0.35 * windScale);
          this.stress = Math.min(100, this.stress + stressRate * safeDt);
        } else if (this.smoothedAmp < 0.34) {
          this.stress = Math.max(0, this.stress - 11 * safeDt);
        } else {
          this.stress = Math.max(0, this.stress - 3 * safeDt);
        }

        // During interactive tutorial steps, cap stress at 72% so the student can learn safely
        if (options?.protectTutorial) {
          this.stress = Math.min(72, this.stress);
        }

        if (this.stress >= 100 && !scenario.isSandbox) {
          this.failed = true;
        } else if (scenario.targetSeconds > 0 && !options?.protectTutorial) {
          if (isStable) {
            this.stableSeconds = Math.min(
              scenario.targetSeconds,
              this.stableSeconds + safeDt
            );
          } else if (isDanger) {
            this.stableSeconds = Math.max(0, this.stableSeconds - safeDt * 0.45);
          }
        }
      }
    }

    const isDanger = this.smoothedAmp > 0.44 || (resonanceProximity > 0.62 && this.smoothedAmp > 0.3);
    const isStable = !this.failed && this.smoothedAmp < 0.36 && resonanceProximity < 0.55;

    return {
      windMph,
      vortexFreqHz,
      naturalFreqHz,
      freqSeparationHz,
      resonanceProximity,
      displacement: this.x,
      amplitude: this.smoothedAmp,
      twistRad: this.x * 0.24 * (0.6 + 0.6 * resonanceProximity),
      stress: this.stress,
      stableSeconds: this.stableSeconds,
      targetSeconds: scenario.targetSeconds,
      isStable,
      isDanger,
      failed: this.failed,
      elapsed: this.elapsed,
      dampingRatio,
    };
  }
}
