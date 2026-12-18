import { questions, sections } from "./quiz-data.mjs";

const app = document.querySelector("#app");
const letters = ["A", "B", "C", "D"];
const state = {
  section: "all",
  count: "15",
  shuffle: false,
  quiz: [],
  current: 0,
  selected: null,
  answers: [],
  screen: "setup",
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function sectionTitle(id) {
  return sections.find((section) => section.id === id)?.title ?? "All sections";
}

function renderSetup() {
  const available = state.section === "all"
    ? questions.length
    : questions.filter((item) => item.section === state.section).length;
  const requested = state.count === "all" ? available : Math.min(Number(state.count), available);

  app.innerHTML = `
    <div class="panel-heading">
      <div><p class="panel-kicker">PRACTICE SESSION</p><h2>Set your pace</h2></div>
      <span class="question-total">45 <span>QUESTIONS</span></span>
    </div>
    <div class="field-block">
      <label class="field-label" for="section-select">01 <span>CHOOSE A SECTION</span></label>
      <select id="section-select" class="select-control">
        <option value="all" ${state.section === "all" ? "selected" : ""}>All sections · 45 questions</option>
        ${sections.map((section) => `<option value="${section.id}" ${state.section === section.id ? "selected" : ""}>${escapeHtml(section.title)} · 15 questions</option>`).join("")}
      </select>
    </div>
    <div class="field-block count-block">
      <label class="field-label" for="count-select">02 <span>SESSION LENGTH</span></label>
      <select id="count-select" class="select-control">
        <option value="10" ${state.count === "10" ? "selected" : ""}>10 questions</option>
        <option value="15" ${state.count === "15" ? "selected" : ""}>15 questions</option>
        <option value="20" ${state.count === "20" ? "selected" : ""}>20 questions</option>
        <option value="all" ${state.count === "all" ? "selected" : ""}>All available · ${available} questions</option>
      </select>
    </div>
    <label class="shuffle-row" for="shuffle-toggle">
      <span class="shuffle-copy"><strong>Mix the questions</strong><small>Draw questions in a new order</small></span>
      <input id="shuffle-toggle" type="checkbox" ${state.shuffle ? "checked" : ""} />
      <span class="switch" aria-hidden="true"></span>
    </label>
    <div class="start-row">
      <button class="primary-button" id="start-button">Begin session <span aria-hidden="true">↗</span></button>
      <span class="start-caption">${requested} QUESTIONS <i>·</i> 1 MARK EACH</span>
    </div>
    <div class="section-strip">
      ${sections.map((section, index) => `<div class="strip-item"><span class="strip-index">0${index + 1}</span><span>${escapeHtml(section.title)}</span></div>`).join("")}
    </div>
  `;

  app.querySelector("#section-select").addEventListener("change", (event) => {
    state.section = event.target.value;
    renderSetup();
  });
  app.querySelector("#count-select").addEventListener("change", (event) => {
    state.count = event.target.value;
    renderSetup();
  });
  app.querySelector("#shuffle-toggle").addEventListener("change", (event) => {
    state.shuffle = event.target.checked;
  });
  app.querySelector("#start-button").addEventListener("click", () => startQuiz());
}

function startQuiz(onlyMissed = false) {
  let pool = questions.filter((question) => state.section === "all" || question.section === state.section);
  if (onlyMissed) {
    pool = state.quiz.filter((question, index) => state.answers[index] !== question.answer);
  }
  if (state.shuffle) pool = [...pool].sort(() => Math.random() - 0.5);
  const count = onlyMissed ? pool.length : state.count === "all" ? pool.length : Math.min(Number(state.count), pool.length);
  state.quiz = pool.slice(0, count);
  state.current = 0;
  state.selected = null;
  state.answers = Array(state.quiz.length).fill(null);
  state.screen = "question";
  render();
}

function renderQuestion() {
  const question = state.quiz[state.current];
  const answered = state.answers[state.current] !== null;
  const correct = state.answers[state.current] === question.answer;
  const progress = ((state.current + 1) / state.quiz.length) * 100;

  app.innerHTML = `
    <div class="quiz-topline"><span>${escapeHtml(sectionTitle(question.section))}</span><button class="text-button" id="exit-button">Exit session</button></div>
    <div class="progress-line" role="progressbar" aria-label="Quiz progress" aria-valuenow="${state.current + 1}" aria-valuemin="1" aria-valuemax="${state.quiz.length}"><span style="width:${progress}%"></span></div>
    <div class="question-count"><span>QUESTION <strong>${String(state.current + 1).padStart(2, "0")}</strong></span><span>${String(state.quiz.length).padStart(2, "0")} TOTAL</span></div>
    <h2 class="question-title">${escapeHtml(question.question)}</h2>
    <div class="choices" role="group" aria-label="Answer choices">
      ${question.options.map((option, index) => {
        let classes = "choice";
        if (state.selected === index) classes += " selected";
        if (answered && index === question.answer) classes += " is-correct";
        if (answered && state.answers[state.current] === index && !correct) classes += " is-wrong";
        return `<button class="${classes}" data-choice="${index}" ${answered ? "disabled" : ""}><span class="choice-letter">${letters[index]}</span><span>${escapeHtml(option)}</span><span class="choice-mark" aria-hidden="true">${answered && index === question.answer ? "✓" : answered && state.answers[state.current] === index ? "×" : ""}</span></button>`;
      }).join("")}
    </div>
    <div class="answer-feedback ${answered ? (correct ? "feedback-correct" : "feedback-wrong") : ""}" aria-live="polite">
      ${answered ? `<strong>${correct ? "Correct" : "Not quite"}</strong><span>${correct ? "Exactly right." : `The answer is ${letters[question.answer]} · ${escapeHtml(question.options[question.answer])}`}</span>` : "<span>Select an answer to continue.</span>"}
    </div>
    <div class="question-actions">
      <button class="secondary-button" id="back-button" ${state.current === 0 ? "disabled" : ""}>← <span>Back</span></button>
      ${answered
        ? `<button class="primary-button action-next" id="next-button">${state.current === state.quiz.length - 1 ? "See results" : "Next question"} <span aria-hidden="true">→</span></button>`
        : `<button class="primary-button action-next" id="check-button" ${state.selected === null ? "disabled" : ""}>Check answer <span aria-hidden="true">↗</span></button>`}
    </div>
  `;

  app.querySelectorAll("[data-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selected = Number(button.dataset.choice);
      renderQuestion();
    });
  });
  app.querySelector("#exit-button").addEventListener("click", () => {
    state.screen = "setup";
    renderSetup();
  });
  app.querySelector("#back-button").addEventListener("click", () => moveQuestion(-1));
  app.querySelector("#check-button")?.addEventListener("click", checkAnswer);
  app.querySelector("#next-button")?.addEventListener("click", () => {
    if (state.current === state.quiz.length - 1) {
      state.screen = "results";
      render();
    } else moveQuestion(1);
  });
}

function checkAnswer() {
  if (state.selected === null) return;
  state.answers[state.current] = state.selected;
  renderQuestion();
}

function moveQuestion(direction) {
  state.current += direction;
  state.selected = state.answers[state.current];
  renderQuestion();
}

function renderResults() {
  const score = state.answers.filter((answer, index) => answer === state.quiz[index].answer).length;
  const percentage = Math.round((score / state.quiz.length) * 100);
  const missed = state.quiz.length - score;

  app.innerHTML = `
    <div class="results-kicker">SESSION COMPLETE</div>
    <div class="result-score"><div class="score-ring" style="--score:${percentage}%"><span><strong>${score}</strong><small>/${state.quiz.length}</small></span></div><div class="result-copy"><h2>${percentage >= 80 ? "Excellent work." : percentage >= 50 ? "Good progress." : "Keep practicing."}</h2><p>You got <strong>${score} of ${state.quiz.length}</strong> questions correct.</p></div></div>
    <div class="result-stats"><div><strong>${percentage}%</strong><span>SCORE</span></div><div><strong>${missed}</strong><span>TO REVIEW</span></div><div><strong>${state.quiz.length}</strong><span>ATTEMPTED</span></div></div>
    <div class="result-actions"><button class="primary-button" id="review-button">Review answers <span aria-hidden="true">↗</span></button>${missed ? `<button class="secondary-button" id="retry-button">Retry missed <span aria-hidden="true">↻</span></button>` : ""}</div>
    <button class="restart-button" id="restart-button">← Back to setup</button>
  `;
  app.querySelector("#review-button").addEventListener("click", renderReview);
  app.querySelector("#retry-button")?.addEventListener("click", () => startQuiz(true));
  app.querySelector("#restart-button").addEventListener("click", () => {
    state.screen = "setup";
    renderSetup();
  });
}

function renderReview() {
  app.innerHTML = `
    <div class="review-heading"><div><p class="panel-kicker">SESSION REVIEW</p><h2>Your answers</h2></div><button class="text-button" id="results-button">Back to score</button></div>
    <div class="review-list">
      ${state.quiz.map((question, index) => {
        const answer = state.answers[index];
        const isCorrect = answer === question.answer;
        return `<article class="review-item"><div class="review-number ${isCorrect ? "review-right" : "review-missed"}">${String(index + 1).padStart(2, "0")}</div><div class="review-content"><h3>${escapeHtml(question.question)}</h3><p class="review-response ${isCorrect ? "" : "response-wrong"}">${isCorrect ? "Correct" : `Your answer: ${letters[answer]} · ${escapeHtml(question.options[answer])}`}</p>${isCorrect ? "" : `<p class="review-correct">Correct answer: ${letters[question.answer]} · ${escapeHtml(question.options[question.answer])}</p>`}</div></article>`;
      }).join("")}
    </div>
  `;
  app.querySelector("#results-button").addEventListener("click", renderResults);
}

function render() {
  if (state.screen === "setup") renderSetup();
  if (state.screen === "question") renderQuestion();
  if (state.screen === "results") renderResults();
}

document.addEventListener("keydown", (event) => {
  if (state.screen !== "question" || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  if (["1", "2", "3", "4"].includes(event.key) && state.answers[state.current] === null) {
    state.selected = Number(event.key) - 1;
    renderQuestion();
  } else if (event.key === "Enter") {
    if (state.answers[state.current] !== null) app.querySelector("#next-button")?.click();
    else app.querySelector("#check-button")?.click();
  } else if (event.key === "ArrowLeft" && state.current > 0) {
    moveQuestion(-1);
  }
});

render();