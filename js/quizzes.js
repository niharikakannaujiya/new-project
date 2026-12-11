/**
 * Pretest and Posttest Quizzes (8 MCQs each) with scoring and explanations
 */
(function (global) {
  'use strict';

  const PRETEST_QUESTIONS = [
    {
      q: '1. How many degrees of freedom does an undamped planar double pendulum with rigid rods have?',
      options: ['1', '2', '3', '4'],
      answer: 1,
      explanation: 'Two independent angles (θ₁ and θ₂) uniquely determine the planar configuration, so the system has 2 degrees of freedom.'
    },
    {
      q: '2. What is the dimension of the full phase space of a planar double pendulum?',
      options: ['2', '3', '4', '6'],
      answer: 2,
      explanation: 'Each degree of freedom contributes one generalized coordinate and one generalized velocity/momentum, giving 2 × 2 = 4 dimensions: (θ₁, ω₁, θ₂, ω₂).'
    },
    {
      q: '3. In Lagrangian mechanics, how is the Lagrangian 𝓛 defined?',
      options: ['𝓛 = T + V', '𝓛 = T − V', '𝓛 = V − T', '𝓛 = T · V'],
      answer: 1,
      explanation: 'The standard Lagrangian is kinetic energy minus potential energy: 𝓛 = T − V.'
    },
    {
      q: '4. For an ideal undamped double pendulum with no external driving force, which quantity is conserved?',
      options: ['Angular momentum of bob 1 alone', 'Kinetic energy T alone', 'Total mechanical energy E = T + V', 'Phase space separation δ(t)'],
      answer: 2,
      explanation: 'Because the Lagrangian has no explicit time dependence and there is no damping, total energy E = T + V is conserved.'
    },
    {
      q: '5. What motion does a double pendulum exhibit for very small initial angles (e.g., θ₁, θ₂ ≪ 1 rad)?',
      options: [
        'Strictly chaotic motion at all times',
        'Linear normal-mode / regular quasi-periodic oscillations',
        'Exponential energy growth',
        'Immediate decay to rest'
      ],
      answer: 1,
      explanation: 'At small angles, sin(θ) ≈ θ linearizes the equations into two coupled harmonic oscillators with regular normal-mode motion.'
    },
    {
      q: '6. In the denominator D = 2m₁ + m₂ − m₂ cos(2θ₁ − 2θ₂), can D ever become zero for positive masses m₁, m₂ > 0?',
      options: [
        'Yes, whenever θ₁ = θ₂',
        'Yes, whenever θ₁ − θ₂ = π/2',
        'No, D is always ≥ 2m₁ > 0',
        'Yes, at high angular velocity'
      ],
      answer: 2,
      explanation: 'Since cos(2θ₁ − 2θ₂) ≤ 1, D ≥ 2m₁ + m₂ − m₂ = 2m₁ > 0 for all angles when m₁ > 0.'
    },
    {
      q: '7. What does a positive largest Lyapunov exponent (λ_max > 0) indicate?',
      options: [
        'Energy is being lost to friction',
        'Nearby trajectories diverge exponentially (chaos)',
        'The motion is strictly periodic',
        'The integration step dt is unstable'
      ],
      answer: 1,
      explanation: 'A positive largest Lyapunov exponent λ_max > 0 quantifies exponential divergence δ(t) ~ δ₀ exp(λ_max t), the defining signature of deterministic chaos.'
    },
    {
      q: '8. Why is a 4th-order Runge–Kutta (RK4) integrator preferred over simple forward Euler for conservative Hamiltonian systems?',
      options: [
        'RK4 has O(dt⁴) global error per unit time and preserves energy far better than O(dt) Euler',
        'Forward Euler cannot solve second-order ODEs',
        'RK4 eliminates chaos completely',
        'RK4 requires no time step dt'
      ],
      answer: 0,
      explanation: 'RK4 achieves fourth-order accuracy, keeping numerical energy drift tiny (well below 1%) over long simulations at dt = 0.001 s.'
    }
  ];

  const POSTTEST_QUESTIONS = [
    {
      q: '1. In the Small Angle (Regular) preset, what shape do the phase portraits (θ₁ vs ω₁) typically resemble?',
      options: [
        'Unbounded diverging spirals',
        'Closed ellipses or narrow quasi-periodic bands',
        'Randomly scattered isolated points',
        'Straight vertical lines'
      ],
      answer: 1,
      explanation: 'In the linear small-angle regime, trajectories lie on regular invariant tori whose 2D projections appear as ellipses or thin bands.'
    },
    {
      q: '2. In the Large Angle (Chaotic) preset, why does the twin pendulum (offset by +0.001 rad) eventually move completely differently from the primary pendulum?',
      options: [
        'Random noise is injected at every frame',
        'The two pendulums use different gravitational constants',
        'Deterministic nonlinear coupling amplifies the 0.001 rad difference exponentially',
        'The RK4 time step changes randomly'
      ],
      answer: 2,
      explanation: 'The double pendulum is deterministic; nonlinear coupling produces positive Lyapunov exponents that amplify tiny initial differences exponentially.'
    },
    {
      q: '3. On the ln(δ/δ₀) vs time plot for a chaotic trajectory, why does the curve eventually flatten out (saturate) after rising linearly?',
      options: [
        'The system becomes regular again',
        'Angles and velocities are bounded on a compact energy surface, so separation cannot grow indefinitely',
        'RK4 stops integrating after 5 seconds',
        'Masses m₁ and m₂ become zero'
      ],
      answer: 1,
      explanation: 'Because total energy E₀ is finite, the accessible phase space is bounded; once δ(t) reaches the size of the attractor, exponential growth saturates.'
    },
    {
      q: '4. Which time interval on the ln(δ/δ₀) vs time graph should be used to estimate the largest Lyapunov exponent λ_max?',
      options: [
        'Only the final flat saturation plateau',
        'The initial pre-saturation linear growth region',
        'A single data point at t = 0',
        'Only where δ(t) < 0'
      ],
      answer: 1,
      explanation: 'λ_max is the slope of the linear exponential-growth phase of ln(δ(t)/δ₀) before finite-size saturation sets in.'
    },
    {
      q: '5. If total energy E(t) drifts noticeably above 1% during a simulation, what is the most likely cause in an undamped model?',
      options: [
        'True physical chaos always changes total energy',
        'Numerical discretization error from too large a time step dt',
        'Gravity g depends on θ₂',
        'The Lyapunov exponent equals zero'
      ],
      answer: 1,
      explanation: 'In an exact undamped model, chaos never changes total energy E; noticeable energy drift is purely numerical error, which dt = 0.001 s with RK4 keeps well below 1%.'
    },
    {
      q: '6. Setting m₂ ≫ m₁ in the double pendulum equations primarily causes:',
      options: [
        'The lower bob to dominate the motion and strongly drive the upper rod',
        'Complete decoupling of θ₁ and θ₂',
        'Zero gravitational potential energy everywhere',
        'Instantaneous stabilization at θ₁ = π'
      ],
      answer: 0,
      explanation: 'When m₂ is much larger than m₁, the inertial and gravitational coupling terms proportional to m₂ dominate both accelerations.'
    },
    {
      q: '7. Even though the double pendulum evolves on a 4D phase space, its trajectory actually lies on a 3D manifold because:',
      options: [
        'Angles are measured in radians',
        'Energy conservation E(θ₁, ω₁, θ₂, ω₂) = E₀ imposes one scalar constraint',
        'Rod lengths L₁ and L₂ are equal',
        'ω₁ is always equal to ω₂'
      ],
      answer: 1,
      explanation: 'Conservation of total mechanical energy eliminates one independent dimension, confining motion to a 3D constant-energy hypersurface.'
    },
    {
      q: '8. Suppose a chaotic double pendulum has λ_max ≈ 1.0 s⁻¹. Roughly how long does an initial uncertainty of 0.001 rad take to grow to order 1 rad?',
      options: [
        'About 0.001 s',
        'About ln(1000) / 1.0 ≈ 6.9 s',
        'About 1000 s',
        'It never reaches 1 rad'
      ],
      answer: 1,
      explanation: 'From δ(t) ≈ δ₀ exp(λ_max t), reaching δ = 1 from δ₀ = 0.001 takes t ≈ ln(1000)/λ_max ≈ 6.9 s.'
    }
  ];

  function renderQuiz(containerId, questions, prefix) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'quiz-wrapper';

    const scoreBanner = document.createElement('div');
    scoreBanner.className = 'quiz-score-banner';
    scoreBanner.id = `${prefix}-score`;
    scoreBanner.hidden = true;
    wrapper.appendChild(scoreBanner);

    questions.forEach((item, qIdx) => {
      const card = document.createElement('div');
      card.className = 'quiz-question-card';
      card.id = `${prefix}-q-${qIdx}`;

      const title = document.createElement('p');
      title.className = 'quiz-q-title';
      title.textContent = item.q;
      card.appendChild(title);

      const optionsDiv = document.createElement('div');
      optionsDiv.className = 'quiz-options';

      item.options.forEach((optText, oIdx) => {
        const label = document.createElement('label');
        label.className = 'quiz-option';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = `${prefix}-question-${qIdx}`;
        radio.value = String(oIdx);

        const span = document.createElement('span');
        span.textContent = optText;

        label.appendChild(radio);
        label.appendChild(span);
        optionsDiv.appendChild(label);
      });

      card.appendChild(optionsDiv);

      const expDiv = document.createElement('div');
      expDiv.className = 'quiz-explanation';
      expDiv.id = `${prefix}-exp-${qIdx}`;
      expDiv.hidden = true;
      card.appendChild(expDiv);

      wrapper.appendChild(card);
    });

    const actions = document.createElement('div');
    actions.className = 'quiz-actions';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'btn btn-primary';
    submitBtn.id = `${prefix}-submit`;
    submitBtn.textContent = 'Submit Answers';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-outline';
    resetBtn.id = `${prefix}-reset`;
    resetBtn.textContent = 'Reset Quiz';

    actions.appendChild(submitBtn);
    actions.appendChild(resetBtn);
    wrapper.appendChild(actions);

    container.innerHTML = '';
    container.appendChild(wrapper);

    submitBtn.addEventListener('click', () => {
      let score = 0;
      let answered = 0;

      questions.forEach((item, qIdx) => {
        const card = document.getElementById(`${prefix}-q-${qIdx}`);
        const expDiv = document.getElementById(`${prefix}-exp-${qIdx}`);
        const selected = container.querySelector(`input[name="${prefix}-question-${qIdx}"]:checked`);

        card.classList.remove('is-correct', 'is-incorrect');
        expDiv.classList.remove('correct', 'incorrect');

        if (selected) {
          answered++;
          const val = Number(selected.value);
          if (val === item.answer) {
            score++;
            card.classList.add('is-correct');
            expDiv.classList.add('correct');
            expDiv.innerHTML = `<strong>Correct!</strong> ${item.explanation}`;
          } else {
            card.classList.add('is-incorrect');
            expDiv.classList.add('incorrect');
            expDiv.innerHTML = `<strong>Incorrect.</strong> Correct answer: <em>${item.options[item.answer]}</em>. ${item.explanation}`;
          }
        } else {
          card.classList.add('is-incorrect');
          expDiv.classList.add('incorrect');
          expDiv.innerHTML = `<strong>Not answered.</strong> Correct answer: <em>${item.options[item.answer]}</em>. ${item.explanation}`;
        }

        expDiv.hidden = false;
      });

      const pct = Math.round((score / questions.length) * 100);
      scoreBanner.textContent = `Score: ${score} / ${questions.length} (${pct}%) — Answered ${answered} of ${questions.length} questions.`;
      scoreBanner.hidden = false;
      scoreBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    resetBtn.addEventListener('click', () => {
      const radios = container.querySelectorAll('input[type="radio"]');
      radios.forEach((r) => {
        r.checked = false;
      });
      questions.forEach((_, qIdx) => {
        const card = document.getElementById(`${prefix}-q-${qIdx}`);
        const expDiv = document.getElementById(`${prefix}-exp-${qIdx}`);
        card.classList.remove('is-correct', 'is-incorrect');
        expDiv.hidden = true;
      });
      scoreBanner.hidden = true;
    });
  }

  global.initQuizzes = function () {
    renderQuiz('pretestContainer', PRETEST_QUESTIONS, 'pretest');
    renderQuiz('posttestContainer', POSTTEST_QUESTIONS, 'posttest');
  };
})(window);
