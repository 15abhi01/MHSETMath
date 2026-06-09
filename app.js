// Global State
let questionDatabase = null;
let currentTest = {
  domainKey: null,
  testNum: null,
  isFullTest: false,
  questions: [],
  currentIndex: 0,
  answers: [],      // User selected options (e.g. 'A', 'B', null)
  timeSpent: [],    // Time spent per question in seconds
};

let questionStartTime = null;
let timerInterval = null;
let timeLimitPerQuestion = 60; // 60 seconds
let charts = {
  radar: null,
  time: null
};

// Subdomain syllabus mapping for Weak Subdomain Analysis
const subdomainSyllabus = {
  // Analysis
  "1.1": "Real number system, supremum/infimum, countable/uncountable sets",
  "1.2": "Sequences and series, convergence limits, limsup, liminf",
  "1.3": "Bolzano-Weierstrass and Heine-Borel theorems",
  "1.4": "Continuity, uniform continuity, differentiability, Mean Value Theorem",
  "1.5": "Sequences and series of functions, uniform convergence",
  "1.6": "Riemann sums, Riemann integrals, and Improper Integrals",
  "1.7": "Bounded variation, Lebesgue measure, and Lebesgue integrals",
  "1.8": "Partial derivatives, Jacobian, and Implicit/Inverse Function Theorems",
  "1.9": "Metric spaces, compactness, connectedness in metric spaces",
  "1.10": "Normed linear spaces and continuous function spaces",
  // Linear Algebra
  "2.1": "Vector spaces, subspaces, basis, and dimension",
  "2.2": "Linear transformations and their algebra",
  "2.3": "Algebra of matrices, rank, determinants, and linear equations",
  "2.4": "Eigenvalues, eigenvectors, and Cayley-Hamilton theorem",
  "2.5": "Canonical forms, diagonal forms, and Jordan forms",
  "2.6": "Inner product spaces, orthonormal basis, and adjoint operators",
  "2.7": "Quadratic forms reduction and classification",
  // Complex Analysis
  "3.1": "Complex numbers algebra, complex plane, power series",
  "3.2": "Analytic functions and Cauchy-Riemann equations",
  "3.3": "Contour integrals, Cauchy's theorem and integral formula",
  "3.4": "Liouville's theorem, Maximum Modulus, Schwarz Lemma, Open Mapping",
  "3.5": "Taylor and Laurent series, Residue calculus",
  "3.6": "Conformal mappings and Mobius transformations",
  // Algebra
  "4.1": "Permutations, combinations, pigeon-hole principle, derangements",
  "4.2": "Divisibility, congruences, Chinese Remainder, Euler's totient",
  "4.3": "Groups, subgroups, quotient groups, homomorphisms, cyclic groups",
  "4.4": "Permutation groups, Sylow theorems, and class equations",
  "4.5": "Rings, ideals, prime/maximal ideals, UFD, PID, Euclidean domains",
  "4.6": "Polynomial rings and irreducibility criteria",
  "4.7": "Fields, finite fields, field extensions, and Galois theory",
  // Topology
  "5.1": "Topological basis, dense sets, subspace & product topologies",
  "5.2": "Separation axioms, connectedness, compactness, and homeomorphisms",
  // ODEs
  "6.1": "Existence and uniqueness of IVP solutions, Lipschitz condition",
  "6.2": "General theory of homogeneous and non-homogeneous linear ODEs",
  "6.3": "Sturm-Liouville boundary value problems",
  "6.4": "Green's functions and variation of parameters",
  // PDEs
  "7.1": "Lagrange and Charpit methods, Cauchy problem for first-order PDEs",
  "7.2": "Second-order PDEs classification, constant coefficients solution",
  "7.3": "Separation of variables for Laplace, Heat, and Wave equations",
  // Numerical Analysis
  "8.1": "Root finding methods (Newton-Raphson), rate of convergence",
  "8.2": "Systems of linear equations (Gauss elimination, Gauss-Seidel)",
  "8.3": "Finite differences operators",
  "8.4": "Interpolation (Lagrange, Hermite, spline)",
  "8.5": "Numerical differentiation and integration (Trapezoidal rule)",
  "8.6": "Numerical solutions of ODEs (Picard, Euler, Runge-Kutta)",
  "8.7": "General numerical interpolation and operator algebra",
  // Calculus of Variations
  "9.1": "Variational functional, Euler-Lagrange equation, extrema, geodesics",
  "9.2": "Variational methods for BVP in ODEs/PDEs, coercive functions",
  // Integral Equations
  "10.1": "Fredholm & Volterra integral equations (1st/2nd kind), kernel classification",
  "10.2": "Separable kernels, resolvent kernels, Neumann series solutions",
  // Classical Mechanics
  "11.1": "Generalized coordinates, holonomic/non-holonomic constraints, Lagrangians",
  "11.2": "Hamiltonian formulation, canonical equations, cyclic coordinates",
  "11.3": "Rigid body motion, Euler's equations, small oscillations theory"
};

// Full test weights
const fullTestWeights = {
  "D1_Analysis": 10,
  "D2_Linear_Algebra": 10,
  "D3_Complex_Analysis": 14,
  "D4_Algebra": 14,
  "D5_Topology": 12,
  "D6_ODEs": 7,
  "D7_PDEs": 8,
  "D8_Numerical_Analysis": 6,
  "D9_Calculus_of_Variations": 6,
  "D10_Integral_Equations": 6,
  "D11_Classical_Mechanics": 7
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
  loadData();
  setupEventListeners();
});

// Load Database
async function loadData() {
  try {
    const response = await fetch("questions.json");
    questionDatabase = await response.json();
    renderDashboard();
  } catch (error) {
    console.error("Failed to load questions database:", error);
    alert("Could not load questions database. Please run compile_data.py first.");
  }
}

// Set up App event listeners
function setupEventListeners() {
  document.getElementById("full-test-btn").addEventListener("click", startFullMockTest);
  document.getElementById("reset-all-btn").addEventListener("click", resetProgress);
  document.getElementById("modal-close-btn").addEventListener("click", hideModal);
  document.getElementById("next-question-btn").addEventListener("click", nextQuestion);
  document.getElementById("results-dashboard-btn").addEventListener("click", showDashboard);
  document.getElementById("results-retake-btn").addEventListener("click", retakeTest);
  
  // Close modal when clicking outside the card
  document.getElementById("test-select-modal").addEventListener("click", (e) => {
    if (e.target.id === "test-select-modal") hideModal();
  });
}

// Render Dashboard Grid
function renderDashboard() {
  const grid = document.getElementById("domain-grid");
  grid.innerHTML = "";
  
  const completedHistory = getCompletedHistory();
  const testScores = getTestScores();
  
  Object.keys(questionDatabase.domains).forEach(domainKey => {
    const domain = questionDatabase.domains[domainKey];
    
    // Calculate completed count
    const completedCount = completedHistory[domainKey] ? completedHistory[domainKey].length : 0;
    
    // Calculate readiness score (average of completed tests scores)
    let readinessScore = 0;
    if (completedCount > 0) {
      let totalScore = 0;
      completedHistory[domainKey].forEach(tNum => {
        totalScore += (testScores[domainKey] && testScores[domainKey][tNum]) || 0;
      });
      readinessScore = Math.round(totalScore / completedCount);
    }
    
    // Create card
    const card = document.createElement("div");
    card.className = `domain-card domain-${domainKey.toLowerCase().split("_")[0]}-card`;
    card.innerHTML = `
      <div class="domain-card-header">
        <span class="domain-tag">${domainKey.split("_")[0]}</span>
        <span class="readiness-badge" style="background-color: ${readinessScore >= 70 ? 'var(--color-success-light)' : readinessScore >= 40 ? 'var(--color-warning-light)' : '#f1f5f9'}; color: ${readinessScore >= 70 ? 'var(--color-success)' : readinessScore >= 40 ? 'var(--color-warning)' : 'var(--text-secondary)'}">
          ${readinessScore}% Ready
        </span>
      </div>
      <div class="domain-card-body">
        <h3>${domain.title}</h3>
      </div>
      <div class="domain-card-footer">
        <span>Tests Completed</span>
        <span class="progress-pct">${completedCount} / 20</span>
      </div>
    `;
    
    card.addEventListener("click", () => showDomainModal(domainKey));
    grid.appendChild(card);
  });
}

// Show selection modal for domain
function showDomainModal(domainKey) {
  const domain = questionDatabase.domains[domainKey];
  const modal = document.getElementById("test-select-modal");
  document.getElementById("modal-domain-title").innerText = domain.title;
  
  const tabA = document.getElementById("tab-type-a");
  const tabB = document.getElementById("tab-type-b");
  
  tabA.onclick = () => selectTab("A", domainKey);
  tabB.onclick = () => selectTab("B", domainKey);
  
  // Default to Tab A
  selectTab("A", domainKey);
  
  modal.classList.remove("hidden");
}

function selectTab(type, domainKey) {
  const tabA = document.getElementById("tab-type-a");
  const tabB = document.getElementById("tab-type-b");
  const desc = document.getElementById("tab-description");
  
  if (type === "A") {
    tabA.classList.add("active");
    tabB.classList.remove("active");
    desc.innerText = "Type A: Mock Tests 1–10 follow past paper patterns — same concepts, formulas, and format, but with different numeric values.";
    renderTestGrid(domainKey, 1, 10);
  } else {
    tabA.classList.remove("active");
    tabB.classList.add("active");
    desc.innerText = "Type B: Mock Tests 11–20 consist of fresh, novel question structures not seen in past papers, focusing on broader applications.";
    renderTestGrid(domainKey, 11, 20);
  }
}

function renderTestGrid(domainKey, startIdx, endIdx) {
  const grid = document.getElementById("test-list-grid");
  grid.innerHTML = "";
  
  const completedHistory = getCompletedHistory();
  const testScores = getTestScores();
  
  for (let i = startIdx; i <= endIdx; i++) {
    const isCompleted = completedHistory[domainKey] && completedHistory[domainKey].includes(i);
    const score = (testScores[domainKey] && testScores[domainKey][i]) !== undefined ? testScores[domainKey][i] : null;
    
    const badge = document.createElement("div");
    badge.className = `test-badge ${isCompleted ? 'completed' : ''}`;
    badge.innerHTML = `
      <span class="num">MT ${i}</span>
      <span class="score">${score !== null ? score + '%' : 'Unsolved'}</span>
    `;
    
    badge.addEventListener("click", () => {
      hideModal();
      startDomainTest(domainKey, i);
    });
    
    grid.appendChild(badge);
  }
}

function hideModal() {
  document.getElementById("test-select-modal").classList.add("hidden");
}

// Start Domain specific test
function startDomainTest(domainKey, testNum) {
  const domain = questionDatabase.domains[domainKey];
  const test = domain.tests.find(t => t.test_num === testNum);
  
  currentTest = {
    domainKey: domainKey,
    testNum: testNum,
    isFullTest: false,
    questions: JSON.parse(JSON.stringify(test.questions)), // deep copy
    currentIndex: 0,
    answers: Array(test.questions.length).fill(null),
    timeSpent: Array(test.questions.length).fill(0)
  };
  
  launchTestEngine();
}

// Start randomized full mock test (100 Q)
function startFullMockTest() {
  const allQs = [];
  
  // Select randomized questions matching domain weightages
  Object.keys(fullTestWeights).forEach(domainKey => {
    const domain = questionDatabase.domains[domainKey];
    const weight = fullTestWeights[domainKey];
    
    // Pool all questions from this domain
    const pool = [];
    domain.tests.forEach(test => {
      test.questions.forEach(q => {
        pool.push({
          ...q,
          domainKey: domainKey,
          domainTitle: domain.title
        });
      });
    });
    
    // Select unique random questions
    const selected = [];
    while (selected.length < weight && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      selected.push(pool.splice(idx, 1)[0]);
    }
    allQs.push(...selected);
  });
  
  // Shuffle all questions
  allQs.sort(() => Math.random() - 0.5);
  
  currentTest = {
    domainKey: "Full_Mock_Test",
    testNum: 1,
    isFullTest: true,
    questions: allQs,
    currentIndex: 0,
    answers: Array(allQs.length).fill(null),
    timeSpent: Array(allQs.length).fill(0)
  };
  
  launchTestEngine();
}

// Launch test view and interface
function launchTestEngine() {
  showView("test-view");
  displayQuestion();
}

function displayQuestion() {
  clearInterval(timerInterval);
  
  const q = currentTest.questions[currentTest.currentIndex];
  
  // Update Header progress
  const domainShortName = currentTest.isFullTest ? "Full Test" : currentTest.domainKey.split("_")[0];
  document.getElementById("test-title-display").innerText = currentTest.isFullTest 
    ? "Full Mock Exam" 
    : `${domainShortName}: ${questionDatabase.domains[currentTest.domainKey].title} — Test ${currentTest.testNum}`;
  document.getElementById("question-progress").innerText = `Question ${currentTest.currentIndex + 1} of ${currentTest.questions.length}`;
  
  // Update Meta
  document.getElementById("q-subdomain").innerText = `Subdomain: ${q.subdomain}`;
  document.getElementById("q-difficulty").innerText = q.difficulty;
  document.getElementById("q-frequency").innerText = q.frequency > 0 
    ? `🔥 High Priority (Asked in ${q.frequency}/6 papers)` 
    : "📖 Standard Topic";
  document.getElementById("q-frequency").style.backgroundColor = q.frequency > 0 ? "var(--color-warning-light)" : "#f1f5f9";
  document.getElementById("q-frequency").style.color = q.frequency > 0 ? "var(--color-warning)" : "var(--text-secondary)";
  document.getElementById("q-frequency").style.borderColor = q.frequency > 0 ? "#fde68a" : "#e2e8f0";

  // Set Question Text
  document.getElementById("question-text").innerText = q.text;
  
  // Options
  const container = document.getElementById("options-container");
  container.innerHTML = "";
  
  q.options.forEach(optionStr => {
    // optionStr is like "(A) option content"
    const card = document.createElement("button");
    card.className = "option-card";
    card.innerText = optionStr;
    
    // Extract letter: 'A', 'B', 'C', or 'D'
    const letterMatch = optionStr.match(/^\(?([A-D])\)?/);
    const letter = letterMatch ? letterMatch[1] : null;
    
    card.addEventListener("click", () => selectOption(letter, card));
    container.appendChild(card);
  });
  
  // Hide instant check feedback
  document.getElementById("instant-feedback").classList.add("hidden");
  
  // Disable next button until selection
  const nextBtn = document.getElementById("next-question-btn");
  nextBtn.disabled = true;
  nextBtn.innerText = currentTest.currentIndex === currentTest.questions.length - 1 ? "Finish Test 🏁" : "Next Question ➡️";
  
  // Start question timer
  questionStartTime = Date.now();
  startTimer();
  
  // Trigger KaTeX typesetting for the new question
  triggerKaTeX();
}

function startTimer() {
  let timeLeft = timeLimitPerQuestion;
  const timerSec = document.getElementById("timer-sec");
  const progressBar = document.getElementById("timer-progress-bar");
  
  timerSec.innerText = timeLeft;
  progressBar.style.strokeDashoffset = 0;
  
  timerInterval = setInterval(() => {
    timeLeft--;
    timerSec.innerText = timeLeft;
    
    // Animate circle SVG countdown (stroke-dasharray is 113.1)
    const offset = 113.1 * (1 - timeLeft / timeLimitPerQuestion);
    progressBar.style.strokeDashoffset = offset;
    
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      // Auto-submit as unanswered/incorrect
      selectOption(null, null, true);
    }
  }, 1000);
}

function selectOption(letter, selectedCard, isTimeOut = false) {
  clearInterval(timerInterval);
  
  // Record time spent
  const timeTaken = Math.min(60, Math.round((Date.now() - questionStartTime) / 1000));
  currentTest.timeSpent[currentTest.currentIndex] = timeTaken;
  
  currentTest.answers[currentTest.currentIndex] = letter;
  
  const q = currentTest.questions[currentTest.currentIndex];
  const instantCheckOn = document.getElementById("instant-check-cb").checked;
  
  // Highlight selections
  const cards = document.querySelectorAll(".option-card");
  cards.forEach(card => {
    card.disabled = true; // disable further clicks
    
    const cardMatch = card.innerText.match(/^\(?([A-D])\)?/);
    const cardLetter = cardMatch ? cardMatch[1] : null;
    
    if (cardLetter === letter) {
      card.classList.add("selected");
    }
    
    // Reveal correct/incorrect if instant check is enabled or if time ran out
    if (instantCheckOn || isTimeOut) {
      if (cardLetter === q.answer) {
        card.classList.add("correct");
        card.classList.remove("selected");
      } else if (cardLetter === letter && letter !== q.answer) {
        card.classList.add("incorrect");
      }
    }
  });
  
  // Show solution if instant check is enabled or time out
  if (instantCheckOn || isTimeOut) {
    const feedback = document.getElementById("instant-feedback");
    const statusIcon = document.getElementById("feedback-status-icon");
    const statusText = document.getElementById("feedback-status-text");
    const solText = document.getElementById("feedback-solution-text");
    
    if (letter === q.answer) {
      statusIcon.innerText = "✅";
      statusText.innerText = "Correct!";
      statusText.style.color = "var(--color-success)";
    } else {
      statusIcon.innerText = isTimeOut ? "⏰" : "❌";
      statusText.innerText = isTimeOut ? "Time Out! Unanswered" : `Incorrect! (Correct Answer: Option ${q.answer})`;
      statusText.style.color = isTimeOut ? "var(--text-secondary)" : "var(--color-error)";
    }
    
    solText.innerText = q.solution || "No explanation provided.";
    feedback.classList.remove("hidden");
    
    // Trigger KaTeX typesetting for the solution
    triggerKaTeX();
  }
  
  // Enable next button
  document.getElementById("next-question-btn").disabled = false;
}

function nextQuestion() {
  if (currentTest.currentIndex < currentTest.questions.length - 1) {
    currentTest.currentIndex++;
    displayQuestion();
  } else {
    finishTest();
  }
}

// Complete test, save results and compile analytics
function finishTest() {
  clearInterval(timerInterval);
  
  let scoreNum = 0;
  const questionsCount = currentTest.questions.length;
  
  // Calculate score and weak subdomains
  const weakSubdomains = {};
  
  // We'll track local domain timings
  const testDomainTimings = {}; // domainKey -> {sum, count}
  
  currentTest.questions.forEach((q, idx) => {
    const userAns = currentTest.answers[idx];
    const isCorrect = userAns === q.answer;
    
    if (isCorrect) scoreNum++;
    else {
      // Record wrong subdomain
      weakSubdomains[q.subdomain] = (weakSubdomains[q.subdomain] || 0) + 1;
    }
    
    // Accumulate domain timings
    const dKey = currentTest.isFullTest ? q.domainKey : currentTest.domainKey;
    if (!testDomainTimings[dKey]) {
      testDomainTimings[dKey] = { sum: 0, count: 0 };
    }
    testDomainTimings[dKey].sum += currentTest.timeSpent[idx];
    testDomainTimings[dKey].count += 1;
  });
  
  const scorePct = Math.round((scoreNum / questionsCount) * 100);
  
  // Save progress locally if it's not a Full Test
  if (!currentTest.isFullTest) {
    const domainKey = currentTest.domainKey;
    const testNum = currentTest.testNum;
    
    // Update completed history
    const completedHistory = getCompletedHistory();
    if (!completedHistory[domainKey]) completedHistory[domainKey] = [];
    if (!completedHistory[domainKey].includes(testNum)) {
      completedHistory[domainKey].push(testNum);
    }
    localStorage.setItem("mhset_completed_tests", JSON.stringify(completedHistory));
    
    // Update best scores
    const testScores = getTestScores();
    if (!testScores[domainKey]) testScores[domainKey] = {};
    const oldScore = testScores[domainKey][testNum] || 0;
    if (scorePct > oldScore) {
      testScores[domainKey][testNum] = scorePct;
    }
    localStorage.setItem("mhset_test_scores", JSON.stringify(testScores));
  }
  
  // Update cumulative domain times in LocalStorage
  const globalDomainTimes = getGlobalDomainTimes();
  Object.keys(testDomainTimings).forEach(dKey => {
    if (!globalDomainTimes[dKey]) {
      globalDomainTimes[dKey] = { sum: 0, count: 0 };
    }
    globalDomainTimes[dKey].sum += testDomainTimings[dKey].sum;
    globalDomainTimes[dKey].count += testDomainTimings[dKey].count;
  });
  localStorage.setItem("mhset_domain_times", JSON.stringify(globalDomainTimes));
  
  // Render results screen
  showView("results-view");
  renderResultsScreen(scoreNum, questionsCount, scorePct, weakSubdomains);
}

function renderResultsScreen(scoreNum, questionsCount, scorePct, weakSubdomains) {
  // Score display
  document.getElementById("results-test-title").innerText = currentTest.isFullTest 
    ? "Full Mock Examination Report" 
    : `${currentTest.domainKey.split("_")[0]} Practice: Mock Test ${currentTest.testNum}`;
  document.getElementById("score-numerator").innerText = scoreNum;
  document.getElementById("score-denominator").innerText = questionsCount;
  
  const fill = document.getElementById("score-progress-bar");
  fill.style.width = `${scorePct}%`;
  
  const pctText = document.getElementById("score-pct-text");
  pctText.innerText = `${scorePct}% Accuracy`;
  pctText.style.color = scorePct >= 70 ? "var(--color-success)" : scorePct >= 40 ? "var(--color-warning)" : "var(--color-error)";
  fill.style.backgroundColor = scorePct >= 70 ? "var(--color-success)" : scorePct >= 40 ? "var(--color-warning)" : "var(--color-error)";

  // Time display
  const totalSec = currentTest.timeSpent.reduce((a, b) => a + b, 0);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  document.getElementById("total-time-spent").innerText = `${min}m ${sec}s`;
  
  const avg = (totalSec / questionsCount).toFixed(1);
  document.getElementById("avg-time-spent").innerText = `${avg}s`;
  
  // Populate weak subdomains list
  const listContainer = document.getElementById("weak-subdomains-list");
  listContainer.innerHTML = "";
  
  const sortedWeak = Object.keys(weakSubdomains).sort((a,b) => weakSubdomains[b] - weakSubdomains[a]);
  
  if (sortedWeak.length > 0) {
    sortedWeak.forEach(sub => {
      const item = document.createElement("div");
      item.className = "weak-item";
      const descText = subdomainSyllabus[sub] || "Syllabus topic details";
      item.innerHTML = `
        <span class="weak-badge">${sub}</span>
        <span class="weak-desc">${descText}</span>
      `;
      listContainer.appendChild(item);
    });
  } else {
    listContainer.innerHTML = `
      <div class="weak-item" style="border-color: #bbf7d0; background-color: #f0fdf4;">
        <span class="weak-badge" style="background-color: var(--color-success-light); color: var(--color-success);">100%</span>
        <span class="weak-desc" style="color: var(--color-success); font-weight: 700;">Excellent work! No weak areas detected in this test.</span>
      </div>
    `;
  }
  
  // Render Chart.js charts
  renderTimeChart();
  renderPerformanceChart(weakSubdomains);
}

// Chart 1: Render Average speed per domain
function renderTimeChart() {
  const ctx = document.getElementById("timeChart").getContext("2d");
  
  if (charts.time) charts.time.destroy();
  
  const globalTimes = getGlobalDomainTimes();
  
  // Build data
  const labels = [];
  const averages = [];
  const colors = [];
  
  Object.keys(questionDatabase.domains).forEach(dKey => {
    labels.push(dKey.split("_")[0]); // e.g. "D1"
    
    let avg = 0;
    if (globalTimes[dKey] && globalTimes[dKey].count > 0) {
      avg = Math.round(globalTimes[dKey].sum / globalTimes[dKey].count);
    } else {
      // If no history, show time spent in this test if applicable
      const testIndex = currentTest.questions.findIndex(q => q.domainKey === dKey || currentTest.domainKey === dKey);
      if (testIndex !== -1) {
        avg = 30; // fallback standard placeholder
      }
    }
    averages.push(avg);
    
    // Get dedicated color token
    const tokenColor = getComputedStyle(document.documentElement).getPropertyValue(`--${dKey.split("_")[0].toLowerCase()}-color`).trim();
    colors.push(tokenColor || "#4f46e5");
  });
  
  charts.time = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "Avg Time (sec)",
        data: averages,
        backgroundColor: colors.map(c => c + "90"), // apply transparency
        borderColor: colors,
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 60,
          ticks: { stepSize: 10 }
        }
      }
    }
  });
}

// Chart 2: Render radar/bar performance analysis
function renderPerformanceChart(weakSubdomains) {
  const ctx = document.getElementById("radarChart").getContext("2d");
  
  if (charts.radar) charts.radar.destroy();
  
  // If it's a domain test, we do a bar chart showing score per subdomain.
  // If it's a full mock test, we do a radar chart showing score per domain.
  
  if (currentTest.isFullTest) {
    // Score per domain
    const labels = [];
    const scores = [];
    const borderColors = [];
    
    Object.keys(fullTestWeights).forEach(dKey => {
      labels.push(dKey.split("_")[0]);
      
      const domainQs = currentTest.questions.filter(q => q.domainKey === dKey);
      let correct = 0;
      domainQs.forEach((q, idx) => {
        const globalIdx = currentTest.questions.indexOf(q);
        if (currentTest.answers[globalIdx] === q.answer) correct++;
      });
      
      scores.push(Math.round((correct / domainQs.length) * 100));
      borderColors.push(getComputedStyle(document.documentElement).getPropertyValue(`--${dKey.split("_")[0].toLowerCase()}-color`).trim());
    });
    
    charts.radar = new Chart(ctx, {
      type: "radar",
      data: {
        labels: labels,
        datasets: [{
          label: "Domain Score %",
          data: scores,
          backgroundColor: "rgba(99, 102, 241, 0.2)",
          borderColor: "var(--color-primary)",
          borderWidth: 2,
          pointBackgroundColor: "var(--color-primary)"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            angleLines: { display: true },
            suggestedMin: 0,
            suggestedMax: 100
          }
        }
      }
    });
    
  } else {
    // Score per subdomain in this domain test
    const subdomainsInTest = [...new Set(currentTest.questions.map(q => q.subdomain))];
    const labels = subdomainsInTest.sort();
    const scores = [];
    
    labels.forEach(sub => {
      const subQs = currentTest.questions.filter(q => q.subdomain === sub);
      let correct = 0;
      subQs.forEach(q => {
        const globalIdx = currentTest.questions.indexOf(q);
        if (currentTest.answers[globalIdx] === q.answer) correct++;
      });
      scores.push(Math.round((correct / subQs.length) * 100));
    });
    
    const domainCol = getComputedStyle(document.documentElement).getPropertyValue(`--${currentTest.domainKey.split("_")[0].toLowerCase()}-color`).trim() || "#4f46e5";
    
    charts.radar = new Chart(ctx, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [{
          label: "Subdomain Accuracy %",
          data: scores,
          backgroundColor: domainCol + "90",
          borderColor: domainCol,
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100
          }
        }
      }
    });
  }
}

// Retake test
function retakeTest() {
  if (currentTest.isFullTest) {
    startFullMockTest();
  } else {
    startDomainTest(currentTest.domainKey, currentTest.testNum);
  }
}

// LocalStorage Helpers
function getCompletedHistory() {
  const val = localStorage.getItem("mhset_completed_tests");
  return val ? JSON.parse(val) : {};
}

function getTestScores() {
  const val = localStorage.getItem("mhset_test_scores");
  return val ? JSON.parse(val) : {};
}

function getGlobalDomainTimes() {
  const val = localStorage.getItem("mhset_domain_times");
  return val ? JSON.parse(val) : {};
}

// Reset LocalStorage progress data
function resetProgress() {
  if (confirm("Are you sure you want to reset all completion history, readiness scores, and analytics data?")) {
    localStorage.removeItem("mhset_completed_tests");
    localStorage.removeItem("mhset_test_scores");
    localStorage.removeItem("mhset_domain_times");
    renderDashboard();
    alert("Progress has been completely reset.");
  }
}

// View switcher
function showView(viewId) {
  const sections = document.querySelectorAll(".view-section");
  sections.forEach(sec => {
    sec.classList.remove("active");
  });
  document.getElementById(viewId).classList.add("active");
}

function showDashboard() {
  renderDashboard();
  showView("dashboard-view");
}

// KaTeX dynamic auto-rendering helper
function triggerKaTeX() {
  if (window.renderMathInElement) {
    window.renderMathInElement(document.body, {
      delimiters: [
        {left: '$$', right: '$$', display: true},
        {left: '$', right: '$', display: false},
        {left: '\\(', right: '\\)', display: false},
        {left: '\\[', right: '\\]', display: true}
      ],
      throwOnError: false
    });
  }
}
