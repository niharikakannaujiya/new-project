/**
 * Canvas Visualization, Live Phase Space Plots, and PNG/CSV Export
 */
(function (global) {
  'use strict';

  function formatTick(val) {
    if (Math.abs(val) < 1e-9) return '0';
    if (Math.abs(val) >= 100 || Math.abs(val) < 0.01) return val.toFixed(1);
    return Number(val.toFixed(2)).toString();
  }

  function drawPendulumCanvas(canvas, sim, showTwin) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const { m1, m2, L1, L2 } = sim.params;

    ctx.clearRect(0, 0, w, h);

    // Subtle background & grid
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#eef2f7';
    ctx.lineWidth = 1;
    const gridStep = 36;
    for (let x = 0; x < w; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const totalLen = Math.max(L1 + L2, 1.0);
    const maxRadiusPx = Math.min(w, h) * 0.41;
    const scale = maxRadiusPx / totalLen;
    const pivotX = w * 0.5;
    const pivotY = h * 0.48;

    // Vertical reference line
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX, pivotY + maxRadiusPx + 12);
    ctx.stroke();
    ctx.restore();

    // Primary bob-2 trail
    const trail = sim.trail;
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const alpha = (i / trail.length) * 0.65;
        ctx.strokeStyle = `rgba(59, 130, 246, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(pivotX + trail[i - 1].x * scale, pivotY - trail[i - 1].y * scale);
        ctx.lineTo(pivotX + trail[i].x * scale, pivotY - trail[i].y * scale);
        ctx.stroke();
      }
    }

    const r1 = 7 + Math.min(m1, 5) * 1.8;
    const r2 = 7 + Math.min(m2, 5) * 1.8;

    // Draw Twin (+0.001 rad) pendulum if enabled
    if (showTwin) {
      const twinPos = sim.computePositions(sim.twinState);
      const tx1 = pivotX + twinPos.x1 * scale;
      const ty1 = pivotY - twinPos.y1 * scale;
      const tx2 = pivotX + twinPos.x2 * scale;
      const ty2 = pivotY - twinPos.y2 * scale;

      ctx.save();
      ctx.strokeStyle = 'rgba(243, 111, 33, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(243, 111, 33, 0.85)';
      ctx.beginPath();
      ctx.arc(tx1, ty1, r1 * 0.85, 0, 2 * Math.PI);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tx2, ty2, r2 * 0.85, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }

    // Draw Primary pendulum
    const pos = sim.computePositions(sim.state);
    const px1 = pivotX + pos.x1 * scale;
    const py1 = pivotY - pos.y1 * scale;
    const px2 = pivotX + pos.x2 * scale;
    const py2 = pivotY - pos.y2 * scale;

    ctx.strokeStyle = '#0f3b66';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.stroke();

    // Pivot mount
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5, 0, 2 * Math.PI);
    ctx.fill();

    // Mass 1
    ctx.fillStyle = '#0f3b66';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px1, py1, r1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    // Mass 2
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(px2, py2, r2, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    // Status overlay
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.fillRect(10, 10, 174, 46);
    ctx.strokeRect(10, 10, 174, 46);

    ctx.fillStyle = '#0f3b66';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(`t = ${sim.time.toFixed(2)} s`, 18, 28);
    ctx.fillStyle = '#475569';
    ctx.font = '11.5px "Segoe UI", sans-serif';
    ctx.fillText(
      `θ₁=${((sim.state[0] * 180) / Math.PI).toFixed(1)}°  θ₂=${((sim.state[2] * 180) / Math.PI).toFixed(1)}°`,
      18,
      46
    );
  }

  function computeBounds(values, minSpan = 0.2, symmetric = false) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return { min: -1, max: 1 };
    }
    if (symmetric) {
      const absMax = Math.max(Math.abs(min), Math.abs(max), minSpan * 0.5);
      return { min: -absMax * 1.12, max: absMax * 1.12 };
    }
    let span = max - min;
    if (span < minSpan) {
      const mid = 0.5 * (min + max);
      return { min: mid - minSpan * 0.5, max: mid + minSpan * 0.5 };
    }
    const pad = span * 0.1;
    return { min: min - pad, max: max + pad };
  }

  function drawAxes(ctx, w, h, pad, xBounds, yBounds, xLabel, yLabel) {
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Gridlines (4x4)
    ctx.strokeStyle = '#eef2f7';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748b';
    ctx.font = '10.5px "Segoe UI", sans-serif';

    for (let i = 0; i <= 4; i++) {
      const frac = i / 4;
      const gx = pad.left + frac * plotW;
      const gy = pad.top + frac * plotH;

      ctx.beginPath();
      ctx.moveTo(gx, pad.top);
      ctx.lineTo(gx, pad.top + plotH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(pad.left + plotW, gy);
      ctx.stroke();

      const xVal = xBounds.min + frac * (xBounds.max - xBounds.min);
      ctx.textAlign = 'center';
      ctx.fillText(formatTick(xVal), gx, pad.top + plotH + 14);

      const yVal = yBounds.max - frac * (yBounds.max - yBounds.min);
      ctx.textAlign = 'right';
      ctx.fillText(formatTick(yVal), pad.left - 6, gy + 3.5);
    }

    // Plot border
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Axis titles
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, pad.left + plotW * 0.5, h - 6);

    ctx.save();
    ctx.translate(13, pad.top + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }

  function mapPoint(val, bounds, pxStart, pxSpan, invert = false) {
    const t = (val - bounds.min) / (bounds.max - bounds.min || 1);
    return invert ? pxStart + (1 - t) * pxSpan : pxStart + t * pxSpan;
  }

  function drawSeries(ctx, history, xGetter, yGetter, xBounds, yBounds, pad, plotW, plotH, color, breakWrapX = false, breakWrapY = false) {
    if (history.length === 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();

    let prevX = null;
    let prevY = null;

    for (let i = 0; i < history.length; i++) {
      const xv = xGetter(history[i]);
      const yv = yGetter(history[i]);
      const px = mapPoint(xv, xBounds, pad.left, plotW, false);
      const py = mapPoint(yv, yBounds, pad.top, plotH, true);

      const jumped =
        i === 0 ||
        (breakWrapX && Math.abs(xv - prevX) > Math.PI) ||
        (breakWrapY && Math.abs(yv - prevY) > Math.PI);

      if (jumped) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }

      prevX = xv;
      prevY = yv;
    }

    ctx.stroke();

    // Current head marker
    const last = history[history.length - 1];
    const hx = mapPoint(xGetter(last), xBounds, pad.left, plotW, false);
    const hy = mapPoint(yGetter(last), yBounds, pad.top, plotH, true);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(hx, hy, 3.2, 0, 2 * Math.PI);
    ctx.fill();

    ctx.restore();
  }

  function drawAllPlots(canvases, sim) {
    const history = sim.history;
    const pad = { top: 18, right: 16, bottom: 34, left: 52 };

    // 1. Phase Space: theta1 vs omega1
    if (canvases.phase1) {
      const c = canvases.phase1;
      const ctx = c.getContext('2d');
      const plotW = c.width - pad.left - pad.right;
      const plotH = c.height - pad.top - pad.bottom;
      const xVals = history.map((d) => d.theta1);
      const yVals = history.map((d) => d.omega1);
      const xBounds = computeBounds(xVals, 0.5, true);
      const yBounds = computeBounds(yVals, 1.0, true);
      drawAxes(ctx, c.width, c.height, pad, xBounds, yBounds, 'θ₁ (rad)', 'ω₁ (rad/s)');
      drawSeries(ctx, history, (d) => d.theta1, (d) => d.omega1, xBounds, yBounds, pad, plotW, plotH, '#0f3b66', true, false);
    }

    // 2. Phase Space: theta2 vs omega2
    if (canvases.phase2) {
      const c = canvases.phase2;
      const ctx = c.getContext('2d');
      const plotW = c.width - pad.left - pad.right;
      const plotH = c.height - pad.top - pad.bottom;
      const xVals = history.map((d) => d.theta2);
      const yVals = history.map((d) => d.omega2);
      const xBounds = computeBounds(xVals, 0.5, true);
      const yBounds = computeBounds(yVals, 1.0, true);
      drawAxes(ctx, c.width, c.height, pad, xBounds, yBounds, 'θ₂ (rad)', 'ω₂ (rad/s)');
      drawSeries(ctx, history, (d) => d.theta2, (d) => d.omega2, xBounds, yBounds, pad, plotW, plotH, '#f36f21', true, false);
    }

    // 3. Configuration Space: theta1 vs theta2
    if (canvases.config) {
      const c = canvases.config;
      const ctx = c.getContext('2d');
      const plotW = c.width - pad.left - pad.right;
      const plotH = c.height - pad.top - pad.bottom;
      const xVals = history.map((d) => d.theta1);
      const yVals = history.map((d) => d.theta2);
      const xBounds = computeBounds(xVals, 0.5, true);
      const yBounds = computeBounds(yVals, 0.5, true);
      drawAxes(ctx, c.width, c.height, pad, xBounds, yBounds, 'θ₁ (rad)', 'θ₂ (rad)');
      drawSeries(ctx, history, (d) => d.theta1, (d) => d.theta2, xBounds, yBounds, pad, plotW, plotH, '#2563eb', true, true);
    }

    // 4. Angles vs Time
    if (canvases.anglesTime) {
      const c = canvases.anglesTime;
      const ctx = c.getContext('2d');
      const plotW = c.width - pad.left - pad.right;
      const plotH = c.height - pad.top - pad.bottom;
      const tMax = Math.max(sim.time, 5.0);
      const xBounds = { min: 0, max: tMax };
      const allAngles = history.flatMap((d) => [d.theta1, d.theta2]);
      const yBounds = computeBounds(allAngles, 0.5, true);
      drawAxes(ctx, c.width, c.height, pad, xBounds, yBounds, 'Time t (s)', 'Angle (rad)');
      drawSeries(ctx, history, (d) => d.time, (d) => d.theta1, xBounds, yBounds, pad, plotW, plotH, '#0f3b66', false, true);
      drawSeries(ctx, history, (d) => d.time, (d) => d.theta2, xBounds, yBounds, pad, plotW, plotH, '#f36f21', false, true);

      // Legend
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(pad.left + 8, pad.top + 6, 98, 20);
      ctx.font = '600 10.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f3b66';
      ctx.fillText('— θ₁', pad.left + 14, pad.top + 19);
      ctx.fillStyle = '#f36f21';
      ctx.fillText('— θ₂', pad.left + 58, pad.top + 19);
    }

    // 5. Total Energy vs Time
    if (canvases.energy) {
      const c = canvases.energy;
      const ctx = c.getContext('2d');
      const plotW = c.width - pad.left - pad.right;
      const plotH = c.height - pad.top - pad.bottom;
      const tMax = Math.max(sim.time, 5.0);
      const xBounds = { min: 0, max: tMax };
      const e0 = sim.E0;
      const band = Math.max(Math.abs(e0) * 0.02, 0.05);
      const eVals = history.map((d) => d.totalEnergy);
      const rawBounds = computeBounds(eVals, band * 2, false);
      const yBounds = {
        min: Math.min(rawBounds.min, e0 - band),
        max: Math.max(rawBounds.max, e0 + band)
      };

      drawAxes(ctx, c.width, c.height, pad, xBounds, yBounds, 'Time t (s)', 'Energy E (J)');

      // Dashed reference line at E0
      const e0Y = mapPoint(e0, yBounds, pad.top, plotH, true);
      ctx.save();
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pad.left, e0Y);
      ctx.lineTo(pad.left + plotW, e0Y);
      ctx.stroke();
      ctx.restore();

      drawSeries(ctx, history, (d) => d.time, (d) => d.totalEnergy, xBounds, yBounds, pad, plotW, plotH, '#15803d', false, false);

      ctx.fillStyle = '#15803d';
      ctx.font = '600 10.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`E₀ = ${e0.toFixed(4)} J | Max Drift = ${sim.maxDriftPct.toFixed(4)}%`, pad.left + plotW - 6, pad.top + 16);
    }

    // 6. Log Separation vs Time + Lyapunov Regression Line
    if (canvases.lyapunov) {
      const c = canvases.lyapunov;
      const ctx = c.getContext('2d');
      const plotW = c.width - pad.left - pad.right;
      const plotH = c.height - pad.top - pad.bottom;
      const tMax = Math.max(sim.time, 5.0);
      const xBounds = { min: 0, max: tMax };
      const logVals = history.map((d) => d.logSep);
      const yBounds = computeBounds(logVals, 2.0, false);

      drawAxes(ctx, c.width, c.height, pad, xBounds, yBounds, 'Time t (s)', 'ln(δ/δ₀)');
      drawSeries(ctx, history, (d) => d.time, (d) => d.logSep, xBounds, yBounds, pad, plotW, plotH, '#0f3b66', false, false);

      // Draw regression fit over pre-saturation window
      const est = sim.lyapunovEstimate;
      if (est && est.fitEndTime > 0.2) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pad.left, pad.top, plotW, plotH);
        ctx.clip();

        const x1 = mapPoint(0, xBounds, pad.left, plotW, false);
        const y1 = mapPoint(est.intercept, yBounds, pad.top, plotH, true);
        const x2 = mapPoint(est.fitEndTime, xBounds, pad.left, plotW, false);
        const y2 = mapPoint(est.slope * est.fitEndTime + est.intercept, yBounds, pad.top, plotH, true);

        ctx.strokeStyle = '#f36f21';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = '#0f3b66';
      ctx.font = '600 10.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Est. λ_max = ${est.slope.toFixed(3)} s⁻¹`, pad.left + plotW - 6, pad.top + 16);
    }
  }

  function exportPlotsAsPng(canvases, sim) {
    const cols = 2;
    const rows = 3;
    const cellW = 460;
    const cellH = 300;
    const headerH = 82;
    const margin = 20;

    const out = document.createElement('canvas');
    out.width = cols * cellW + (cols + 1) * margin;
    out.height = headerH + rows * cellH + (rows + 1) * margin;
    const ctx = out.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);

    // Header banner
    ctx.fillStyle = '#0f3b66';
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText('Phase Space Trajectory Analysis of a Chaotic Double Pendulum', margin, 30);

    const p = sim.params;
    ctx.fillStyle = '#334155';
    ctx.font = '13px "Segoe UI", sans-serif';
    ctx.fillText(
      `m1=${p.m1} kg, m2=${p.m2} kg, L1=${p.L1} m, L2=${p.L2} m, g=${p.g} m/s² | t=${sim.time.toFixed(2)} s | Max Drift=${sim.maxDriftPct.toFixed(4)}% | Est. λ_max=${sim.lyapunovEstimate.slope.toFixed(3)} s⁻¹`,
      margin,
      54
    );

    ctx.strokeStyle = '#f36f21';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(margin, 68);
    ctx.lineTo(out.width - margin, 68);
    ctx.stroke();

    const items = [
      { title: 'Phase Space: θ₁ vs ω₁', canvas: canvases.phase1 },
      { title: 'Phase Space: θ₂ vs ω₂', canvas: canvases.phase2 },
      { title: 'Configuration Space: θ₁ vs θ₂', canvas: canvases.config },
      { title: 'Angles vs Time', canvas: canvases.anglesTime },
      { title: 'Total Energy vs Time', canvas: canvases.energy },
      { title: 'Log Separation ln(δ/δ₀) vs Time', canvas: canvases.lyapunov }
    ];

    items.forEach((item, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = margin + c * (cellW + margin);
      const y = headerH + margin + r * (cellH + margin);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cellW, cellH);

      ctx.fillStyle = '#0f3b66';
      ctx.font = '700 13px "Segoe UI", sans-serif';
      ctx.fillText(item.title, x + 10, y + 20);

      if (item.canvas) {
        ctx.drawImage(item.canvas, x + 8, y + 28, cellW - 16, cellH - 36);
      }
    });

    const link = document.createElement('a');
    link.download = `double-pendulum-plots-${Date.now()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  }

  function exportHistoryAsCsv(sim) {
    const header = [
      'time_s',
      'theta1_rad',
      'omega1_rad_s',
      'theta2_rad',
      'omega2_rad_s',
      'kinetic_J',
      'potential_J',
      'total_energy_J',
      'energy_drift_pct',
      'twin_theta1_rad',
      'twin_theta2_rad',
      'phase_separation',
      'log_separation'
    ].join(',');

    const lines = [header];
    for (let i = 0; i < sim.history.length; i++) {
      const row = sim.history[i];
      lines.push(
        [
          row.time.toFixed(3),
          row.theta1.toFixed(6),
          row.omega1.toFixed(6),
          row.theta2.toFixed(6),
          row.omega2.toFixed(6),
          row.kinetic.toFixed(6),
          row.potential.toFixed(6),
          row.totalEnergy.toFixed(6),
          row.driftPct.toFixed(6),
          row.twinTheta1.toFixed(6),
          row.twinTheta2.toFixed(6),
          row.separation.toFixed(8),
          row.logSep.toFixed(6)
        ].join(',')
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `double-pendulum-data-${Date.now()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  global.PendulumPlots = {
    drawPendulumCanvas,
    drawAllPlots,
    exportPlotsAsPng,
    exportHistoryAsCsv
  };
})(window);
