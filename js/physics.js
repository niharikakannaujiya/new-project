/**
 * Double Pendulum RK4 Physics Engine (dt = 0.001 s)
 * Tracks primary trajectory and perturbed twin (+0.001 rad in theta1)
 * for phase space analysis, energy conservation checks, and Lyapunov exponent estimation.
 */
(function (global) {
  'use strict';

  const DT = 0.001; // Fixed RK4 integration step in seconds
  const TWIN_OFFSET_RAD = 0.001;

  function wrapAngle(theta) {
    let a = (theta + Math.PI) % (2 * Math.PI);
    if (a < 0) a += 2 * Math.PI;
    return a - Math.PI;
  }

  function shortestAngleDiff(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  class DoublePendulumSimulation {
    constructor(params) {
      this.params = {
        m1: 1.0,
        m2: 1.0,
        L1: 1.0,
        L2: 1.0,
        g: 9.81,
        theta1_0: (10 * Math.PI) / 180,
        theta2_0: (10 * Math.PI) / 180,
        omega1_0: 0.0,
        omega2_0: 0.0,
        ...params
      };

      this.dt = DT;
      this.reset();
    }

    setParams(newParams, shouldReset = true) {
      this.params = { ...this.params, ...newParams };
      if (shouldReset) {
        this.reset();
      }
    }

    reset() {
      const p = this.params;
      this.time = 0.0;
      this.stepCount = 0;

      // State: [theta1, omega1, theta2, omega2]
      this.state = [p.theta1_0, p.omega1_0, p.theta2_0, p.omega2_0];
      this.twinState = [p.theta1_0 + TWIN_OFFSET_RAD, p.omega1_0, p.theta2_0, p.omega2_0];

      const e0 = this.computeEnergies(this.state);
      this.E0 = e0.total;
      this.maxDriftPct = 0.0;

      // Trail buffer for pendulum animation (x2, y2 in world meters)
      this.trail = [];
      this.maxTrailLength = 350;

      // History sampled every 10 RK4 steps (0.01 s = 100 Hz) for plotting & CSV
      this.history = [];
      this.maxHistoryLength = 8000; // 80 seconds at 100 Hz

      // Lyapunov saturation tracking
      this.saturationIndex = -1;
      this.lyapunovEstimate = { slope: 0.0, intercept: 0.0, fitEndTime: 0.0 };

      this.recordSample();
    }

    derivatives(s) {
      const { m1, m2, L1, L2, g } = this.params;
      const theta1 = s[0];
      const omega1 = s[1];
      const theta2 = s[2];
      const omega2 = s[3];

      const delta = theta1 - theta2;
      const sinDelta = Math.sin(delta);
      const cosDelta = Math.cos(delta);
      const D = 2 * m1 + m2 - m2 * Math.cos(2 * theta1 - 2 * theta2);

      const alpha1 =
        (-g * (2 * m1 + m2) * Math.sin(theta1) -
          m2 * g * Math.sin(theta1 - 2 * theta2) -
          2 * sinDelta * m2 * (omega2 * omega2 * L2 + omega1 * omega1 * L1 * cosDelta)) /
        (L1 * D);

      const alpha2 =
        (2 *
          sinDelta *
          (omega1 * omega1 * L1 * (m1 + m2) +
            g * (m1 + m2) * Math.cos(theta1) +
            omega2 * omega2 * L2 * m2 * cosDelta)) /
        (L2 * D);

      return [omega1, alpha1, omega2, alpha2];
    }

    rk4Step(s) {
      const dt = this.dt;
      const k1 = this.derivatives(s);

      const s2 = [
        s[0] + 0.5 * dt * k1[0],
        s[1] + 0.5 * dt * k1[1],
        s[2] + 0.5 * dt * k1[2],
        s[3] + 0.5 * dt * k1[3]
      ];
      const k2 = this.derivatives(s2);

      const s3 = [
        s[0] + 0.5 * dt * k2[0],
        s[1] + 0.5 * dt * k2[1],
        s[2] + 0.5 * dt * k2[2],
        s[3] + 0.5 * dt * k2[3]
      ];
      const k3 = this.derivatives(s3);

      const s4 = [
        s[0] + dt * k3[0],
        s[1] + dt * k3[1],
        s[2] + dt * k3[2],
        s[3] + dt * k3[3]
      ];
      const k4 = this.derivatives(s4);

      return [
        s[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        s[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
        s[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
        s[3] + (dt / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3])
      ];
    }

    computeEnergies(s) {
      const { m1, m2, L1, L2, g } = this.params;
      const theta1 = s[0];
      const omega1 = s[1];
      const theta2 = s[2];
      const omega2 = s[3];

      const T =
        0.5 * (m1 + m2) * L1 * L1 * omega1 * omega1 +
        0.5 * m2 * L2 * L2 * omega2 * omega2 +
        m2 * L1 * L2 * omega1 * omega2 * Math.cos(theta1 - theta2);

      // Reference V = 0 at downward vertical equilibrium (theta1 = 0, theta2 = 0)
      const V =
        (m1 + m2) * g * L1 * (1 - Math.cos(theta1)) +
        m2 * g * L2 * (1 - Math.cos(theta2));

      return { kinetic: T, potential: V, total: T + V };
    }

    computePositions(s) {
      const { L1, L2 } = this.params;
      const x1 = L1 * Math.sin(s[0]);
      const y1 = -L1 * Math.cos(s[0]);
      const x2 = x1 + L2 * Math.sin(s[2]);
      const y2 = y1 - L2 * Math.cos(s[2]);
      return { x1, y1, x2, y2 };
    }

    computePhaseSeparation() {
      const dTheta1 = shortestAngleDiff(this.twinState[0], this.state[0]);
      const dOmega1 = this.twinState[1] - this.state[1];
      const dTheta2 = shortestAngleDiff(this.twinState[2], this.state[2]);
      const dOmega2 = this.twinState[3] - this.state[3];

      const sep = Math.sqrt(
        dTheta1 * dTheta1 + dOmega1 * dOmega1 + dTheta2 * dTheta2 + dOmega2 * dOmega2
      );
      return Math.max(sep, 1e-12);
    }

    getCurrentMetrics() {
      const energies = this.computeEnergies(this.state);
      const driftPct =
        this.E0 > 1e-12 ? (Math.abs(energies.total - this.E0) / this.E0) * 100 : 0.0;
      if (driftPct > this.maxDriftPct) {
        this.maxDriftPct = driftPct;
      }
      const sep = this.computePhaseSeparation();
      const logSep = Math.log(sep / TWIN_OFFSET_RAD);

      return {
        time: this.time,
        theta1: wrapAngle(this.state[0]),
        omega1: this.state[1],
        theta2: wrapAngle(this.state[2]),
        omega2: this.state[3],
        theta1Raw: this.state[0],
        theta2Raw: this.state[2],
        twinTheta1: wrapAngle(this.twinState[0]),
        twinTheta2: wrapAngle(this.twinState[2]),
        kinetic: energies.kinetic,
        potential: energies.potential,
        totalEnergy: energies.total,
        driftPct,
        separation: sep,
        logSep
      };
    }

    recordSample() {
      const m = this.getCurrentMetrics();
      const pos = this.computePositions(this.state);

      this.trail.push({ x: pos.x2, y: pos.y2 });
      if (this.trail.length > this.maxTrailLength) {
        this.trail.shift();
      }

      if (this.history.length < this.maxHistoryLength) {
        this.history.push(m);
        if (this.saturationIndex === -1 && m.separation >= 1.2) {
          this.saturationIndex = this.history.length - 1;
        }
        this.updateLyapunovEstimate();
      }
    }

    updateLyapunovEstimate() {
      const n = this.history.length;
      if (n < 15) {
        this.lyapunovEstimate = { slope: 0.0, intercept: 0.0, fitEndTime: this.time };
        return;
      }

      // Fit OLS slope over the pre-saturation window [0, saturationIndex]
      const endIdx = this.saturationIndex > 10 ? this.saturationIndex : n - 1;
      let sumT = 0;
      let sumY = 0;
      let count = 0;

      for (let i = 0; i <= endIdx; i++) {
        sumT += this.history[i].time;
        sumY += this.history[i].logSep;
        count++;
      }

      const meanT = sumT / count;
      const meanY = sumY / count;
      let num = 0;
      let den = 0;

      for (let i = 0; i <= endIdx; i++) {
        const dt = this.history[i].time - meanT;
        num += dt * (this.history[i].logSep - meanY);
        den += dt * dt;
      }

      const slope = den > 1e-12 ? num / den : 0.0;
      const intercept = meanY - slope * meanT;
      this.lyapunovEstimate = {
        slope,
        intercept,
        fitEndTime: this.history[endIdx].time
      };
    }

    /**
     * Advances simulation by numSteps RK4 steps (each dt = 0.001 s).
     * Samples history every 10 steps (0.01 s).
     */
    advanceSteps(numSteps) {
      for (let i = 0; i < numSteps; i++) {
        this.state = this.rk4Step(this.state);
        this.twinState = this.rk4Step(this.twinState);
        this.stepCount++;
        this.time = this.stepCount * this.dt;

        if (this.stepCount % 10 === 0) {
          this.recordSample();
        }
      }
    }
  }

  global.DoublePendulumSimulation = DoublePendulumSimulation;
  global.DOUBLE_PENDULUM_DT = DT;
})(window);
