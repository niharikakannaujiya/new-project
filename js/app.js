/**
 * Main Application Controller: Navigation, Responsive Sidebar, Simulation Loop, and Feedback Form
 */
(function () {
  'use strict';

  const PRESETS = {
    regular: {
      m1: 1.0,
      m2: 1.0,
      L1: 1.0,
      L2: 1.0,
      g: 9.81,
      theta1Deg: 10,
      theta2Deg: 10,
      omega1: 0.0,
      omega2: 0.0
    },
    medium: {
      m1: 1.0,
      m2: 1.0,
      L1: 1.0,
      L2: 1.0,
      g: 9.81,
      theta1Deg: 60,
      theta2Deg: 30,
      omega1: 0.0,
      omega2: 0.0
    },
    chaotic: {
      m1: 1.0,
      m2: 1.0,
      L1: 1.0,
      L2: 1.0,
      g: 9.81,
      theta1Deg: 125,
      theta2Deg: -45,
      omega1: 0.0,
      omega2: 0.0
    }
  };

  const VALID_SECTIONS = [
    'aim',
    'theory',
    'pretest',
    'procedure',
    'simulation',
    'posttest',
    'references',
    'feedback'
  ];

  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Quizzes
    if (typeof window.initQuizzes === 'function') {
      window.initQuizzes();
    }

    // 2. Navigation & Responsive Sidebar
    const layoutShell = document.getElementById('layoutShell');
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
    const navButtons = document.querySelectorAll('.nav-item[data-section]');
    const sections = document.querySelectorAll('.tab-section');

    function isMobileView() {
      return window.innerWidth <= 860;
    }

    function closeMobileSidebar() {
      layoutShell.classList.remove('mobile-sidebar-open');
      if (isMobileView()) {
        hamburgerBtn.setAttribute('aria-expanded', 'false');
      }
    }

    hamburgerBtn.addEventListener('click', () => {
      if (isMobileView()) {
        const open = layoutShell.classList.toggle('mobile-sidebar-open');
        hamburgerBtn.setAttribute('aria-expanded', String(open));
      } else {
        const collapsed = layoutShell.classList.toggle('sidebar-collapsed');
        hamburgerBtn.setAttribute('aria-expanded', String(!collapsed));
      }
    });

    sidebarBackdrop.addEventListener('click', closeMobileSidebar);
    if (sidebarCloseBtn) {
      sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    }

    window.addEventListener('resize', () => {
      if (!isMobileView()) {
        layoutShell.classList.remove('mobile-sidebar-open');
        const collapsed = layoutShell.classList.contains('sidebar-collapsed');
        hamburgerBtn.setAttribute('aria-expanded', String(!collapsed));
      } else {
        hamburgerBtn.setAttribute(
          'aria-expanded',
          String(layoutShell.classList.contains('mobile-sidebar-open'))
        );
      }
    });

    function switchSection(sectionId, updateHash = true) {
      if (!VALID_SECTIONS.includes(sectionId)) {
        sectionId = 'aim';
      }

      navButtons.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.section === sectionId);
      });

      sections.forEach((sec) => {
        sec.classList.toggle('active', sec.id === `section-${sectionId}`);
      });

      if (updateHash && window.location.hash !== `#${sectionId}`) {
        history.replaceState(null, '', `#${sectionId}`);
      }

      if (isMobileView()) {
        closeMobileSidebar();
      }

      if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
        const activeEl = document.getElementById(`section-${sectionId}`);
        window.MathJax.typesetPromise([activeEl]).catch(() => {});
      }

      if (sectionId === 'simulation') {
        renderSimulationVisuals();
      }
    }

    navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchSection(btn.dataset.section);
      });
    });

    document.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => switchSection(el.dataset.jump));
    });

    document.querySelectorAll('[data-nav-target]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchSection(el.dataset.navTarget);
      });
    });

    const brandHome = document.getElementById('brandHomeLink');
    if (brandHome) {
      brandHome.addEventListener('click', (e) => {
        e.preventDefault();
        switchSection('aim');
      });
    }

    // 3. Simulation State & UI Wiring
    const sliderM1 = document.getElementById('sliderM1');
    const sliderM2 = document.getElementById('sliderM2');
    const sliderL1 = document.getElementById('sliderL1');
    const sliderL2 = document.getElementById('sliderL2');
    const sliderG = document.getElementById('sliderG');
    const sliderTheta1 = document.getElementById('sliderTheta1');
    const sliderTheta2 = document.getElementById('sliderTheta2');
    const sliderOmega1 = document.getElementById('sliderOmega1');
    const sliderOmega2 = document.getElementById('sliderOmega2');
    const sliderSpeed = document.getElementById('sliderSpeed');
    const toggleTwin = document.getElementById('toggleTwin');

    const readoutM1 = document.getElementById('readoutM1');
    const readoutM2 = document.getElementById('readoutM2');
    const readoutL1 = document.getElementById('readoutL1');
    const readoutL2 = document.getElementById('readoutL2');
    const readoutG = document.getElementById('readoutG');
    const readoutTheta1 = document.getElementById('readoutTheta1');
    const readoutTheta2 = document.getElementById('readoutTheta2');
    const readoutOmega1 = document.getElementById('readoutOmega1');
    const readoutOmega2 = document.getElementById('readoutOmega2');
    const readoutSpeed = document.getElementById('readoutSpeed');

    const valTime = document.getElementById('valTime');
    const valEnergy = document.getElementById('valEnergy');
    const valDrift = document.getElementById('valDrift');
    const valLyapunov = document.getElementById('valLyapunov');

    const btnStart = document.getElementById('btnStart');
    const btnPause = document.getElementById('btnPause');
    const btnReset = document.getElementById('btnReset');
    const presetButtons = document.querySelectorAll('.btn-preset[data-preset]');

    const pendulumCanvas = document.getElementById('pendulumCanvas');
    const plotCanvases = {
      phase1: document.getElementById('plotPhase1'),
      phase2: document.getElementById('plotPhase2'),
      config: document.getElementById('plotConfig'),
      anglesTime: document.getElementById('plotAnglesTime'),
      energy: document.getElementById('plotEnergy'),
      lyapunov: document.getElementById('plotLyapunov')
    };

    const sim = new window.DoublePendulumSimulation();
    let isRunning = false;
    let rafId = null;
    let lastFrameTime = null;
    let stepAccumulator = 0;

    function readParamsFromSliders() {
      return {
        m1: parseFloat(sliderM1.value),
        m2: parseFloat(sliderM2.value),
        L1: parseFloat(sliderL1.value),
        L2: parseFloat(sliderL2.value),
        g: parseFloat(sliderG.value),
        theta1_0: degToRad(parseFloat(sliderTheta1.value)),
        theta2_0: degToRad(parseFloat(sliderTheta2.value)),
        omega1_0: parseFloat(sliderOmega1.value),
        omega2_0: parseFloat(sliderOmega2.value)
      };
    }

    function updateReadouts() {
      const t1Deg = parseFloat(sliderTheta1.value);
      const t2Deg = parseFloat(sliderTheta2.value);
      readoutM1.textContent = `${parseFloat(sliderM1.value).toFixed(1)} kg`;
      readoutM2.textContent = `${parseFloat(sliderM2.value).toFixed(1)} kg`;
      readoutL1.textContent = `${parseFloat(sliderL1.value).toFixed(1)} m`;
      readoutL2.textContent = `${parseFloat(sliderL2.value).toFixed(1)} m`;
      readoutG.textContent = `${parseFloat(sliderG.value).toFixed(2)} m/s²`;
      readoutTheta1.textContent = `${t1Deg}° (${degToRad(t1Deg).toFixed(3)} rad)`;
      readoutTheta2.textContent = `${t2Deg}° (${degToRad(t2Deg).toFixed(3)} rad)`;
      readoutOmega1.textContent = `${parseFloat(sliderOmega1.value).toFixed(1)} rad/s`;
      readoutOmega2.textContent = `${parseFloat(sliderOmega2.value).toFixed(1)} rad/s`;
      readoutSpeed.textContent = `${parseFloat(sliderSpeed.value).toFixed(2)}x`;
    }

    function updateTelemetry() {
      const latest = sim.history[sim.history.length - 1] || sim.getCurrentMetrics();
      valTime.textContent = `${sim.time.toFixed(3)} s`;
      valEnergy.textContent = `${latest.totalEnergy.toFixed(4)} J`;
      valDrift.textContent = `${latest.driftPct.toFixed(4)}%`;

      if (latest.driftPct < 1.0) {
        valDrift.classList.add('drift-ok');
        valDrift.classList.remove('drift-warn');
      } else {
        valDrift.classList.add('drift-warn');
        valDrift.classList.remove('drift-ok');
      }

      valLyapunov.innerHTML = `${sim.lyapunovEstimate.slope.toFixed(3)} s<sup>&minus;1</sup>`;
    }

    function renderSimulationVisuals() {
      window.PendulumPlots.drawPendulumCanvas(pendulumCanvas, sim, toggleTwin.checked);
      window.PendulumPlots.drawAllPlots(plotCanvases, sim);
      updateTelemetry();
    }

    function stopAnimation() {
      isRunning = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastFrameTime = null;
      btnStart.disabled = false;
      btnPause.disabled = true;
    }

    function animationLoop(timestamp) {
      if (!isRunning) return;

      if (lastFrameTime === null) {
        lastFrameTime = timestamp;
      }

      const elapsedSec = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
      lastFrameTime = timestamp;

      const speed = parseFloat(sliderSpeed.value);
      stepAccumulator += elapsedSec * speed;

      const stepsToRun = Math.floor(stepAccumulator / sim.dt);
      if (stepsToRun > 0) {
        sim.advanceSteps(stepsToRun);
        stepAccumulator -= stepsToRun * sim.dt;
      }

      renderSimulationVisuals();
      rafId = requestAnimationFrame(animationLoop);
    }

    function startAnimation() {
      if (isRunning) return;
      isRunning = true;
      lastFrameTime = null;
      btnStart.disabled = true;
      btnPause.disabled = false;
      rafId = requestAnimationFrame(animationLoop);
    }

    function resetSimulation() {
      stopAnimation();
      stepAccumulator = 0;
      sim.setParams(readParamsFromSliders(), true);
      renderSimulationVisuals();
    }

    function applyPreset(presetKey) {
      const preset = PRESETS[presetKey];
      if (!preset) return;

      sliderM1.value = preset.m1;
      sliderM2.value = preset.m2;
      sliderL1.value = preset.L1;
      sliderL2.value = preset.L2;
      sliderG.value = preset.g;
      sliderTheta1.value = preset.theta1Deg;
      sliderTheta2.value = preset.theta2Deg;
      sliderOmega1.value = preset.omega1;
      sliderOmega2.value = preset.omega2;

      presetButtons.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.preset === presetKey);
      });

      updateReadouts();
      resetSimulation();
    }

    [
      sliderM1,
      sliderM2,
      sliderL1,
      sliderL2,
      sliderG,
      sliderTheta1,
      sliderTheta2,
      sliderOmega1,
      sliderOmega2
    ].forEach((slider) => {
      slider.addEventListener('input', () => {
        presetButtons.forEach((btn) => btn.classList.remove('active'));
        updateReadouts();
        resetSimulation();
      });
    });

    sliderSpeed.addEventListener('input', updateReadouts);
    toggleTwin.addEventListener('change', renderSimulationVisuals);

    btnStart.addEventListener('click', startAnimation);
    btnPause.addEventListener('click', stopAnimation);
    btnReset.addEventListener('click', resetSimulation);

    presetButtons.forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    // Downloads
    const btnDownloadPng = document.getElementById('btnDownloadPng');
    const btnDownloadCsv = document.getElementById('btnDownloadCsv');
    const btnDownloadCsv2 = document.getElementById('btnDownloadCsv2');

    btnDownloadPng.addEventListener('click', () => {
      window.PendulumPlots.exportPlotsAsPng(plotCanvases, sim);
    });

    [btnDownloadCsv, btnDownloadCsv2].forEach((btn) => {
      btn.addEventListener('click', () => {
        window.PendulumPlots.exportHistoryAsCsv(sim);
      });
    });

    // Expose simulation instance for debugging/verification
    window.__doublePendulumSim = sim;

    // 4. Feedback Form Handler
    const feedbackForm = document.getElementById('feedbackForm');
    const fbError = document.getElementById('fbError');
    const fbThankYou = document.getElementById('fbThankYou');
    const fbThankYouMsg = document.getElementById('fbThankYouMsg');
    const btnResetFeedback = document.getElementById('btnResetFeedback');

    feedbackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('fbName').value.trim();
      const rating = document.getElementById('fbRating').value;
      const comments = document.getElementById('fbComments').value.trim();

      if (!name || !rating || !comments) {
        fbError.textContent = 'Please fill in your name, rating, and observations before submitting.';
        fbError.hidden = false;
        return;
      }

      fbError.hidden = true;
      feedbackForm.hidden = true;
      fbThankYouMsg.textContent = `Thank you, ${name}! Your ${rating}/5 rating and feedback have been recorded.`;
      fbThankYou.hidden = false;
    });

    btnResetFeedback.addEventListener('click', () => {
      feedbackForm.reset();
      feedbackForm.hidden = false;
      fbThankYou.hidden = true;
    });

    // Initial Setup
    applyPreset('regular');
    const initialHash = window.location.hash.replace('#', '');
    if (VALID_SECTIONS.includes(initialHash)) {
      switchSection(initialHash, false);
    } else {
      switchSection('aim', false);
    }
  });
})();
