"use strict";

const form = document.querySelector("#http-quiz");
const questions = document.querySelector("#quiz-questions");
const startButton = document.querySelector("#start-quiz");
const submitButton = document.querySelector("#submit-quiz");
const results = document.querySelector("#quiz-results");
const status = document.querySelector("#quiz-status");
const remaining = document.querySelector("#time-remaining");
const durationMs = 10 * 60 * 1000;
let startedAt = null;
let intervalId = null;
let finished = false;

// The answer key is separate from the form so each result has an explanation.
const answerKey = [
  { name: "q1", answers: ["get"], display: "GET", explanation: "GET requests a representation of a resource." },
  { name: "q2", answers: ["404"], display: "404", explanation: "404 means the requested resource was not found." },
  { name: "q3", answers: ["get"], display: "GET", explanation: "GET is safe and idempotent under HTTP semantics." },
  { name: "q4", answers: ["tls"], display: "TLS", explanation: "TLS protects the connection used by HTTPS." },
  { name: "q5", answers: ["quic"], display: "QUIC", explanation: "HTTP/3 maps HTTP semantics onto QUIC streams." },
  { name: "q6", answers: ["get", "post", "head"], display: "GET, POST, and HEAD", explanation: "TLS is a security protocol, not an HTTP method." },
  { name: "q7", answers: ["304 not modified"], display: "304 Not Modified", explanation: "A successful validation lets the client reuse its stored representation." },
  { name: "q8", answers: ["each request can be understood independently"], display: "Each request can be understood independently", explanation: "Applications can still associate requests using cookies and stored session data." },
  { name: "q9", answers: ["storage, with validation before reuse"], display: "Storage, with validation before reuse", explanation: "The no-store directive is the one that prohibits storage." },
  { name: "q10", answers: ["whether scripts can access permitted cross-origin responses"], display: "Whether scripts can access permitted cross-origin responses", explanation: "CORS governs browser access to responses. Authentication remains a separate responsibility." }
];

function formatTime(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateTimer() {
  const timeLeft = Math.max(0, durationMs - (Date.now() - startedAt));
  remaining.textContent = formatTime(timeLeft);
  remaining.classList.toggle("time-low", timeLeft <= 60000);
  if (timeLeft === 0) {
    finishQuiz(true);
  }
}

function startQuiz() {
  startedAt = Date.now();
  finished = false;
  questions.disabled = false;
  startButton.disabled = true;
  submitButton.disabled = false;
  status.textContent = "Quiz in progress. Your timer has started.";
  intervalId = window.setInterval(updateTimer, 1000);
  updateTimer();
  document.querySelector("#q1").focus();
}

function finishQuiz(timedOut) {
  // This guard prevents a double submission or a late timer callback grading twice.
  if (startedAt === null || finished) {
    return;
  }
  finished = true;
  window.clearInterval(intervalId);
  const elapsed = Math.min(durationMs, Date.now() - startedAt);
  const data = new FormData(form);
  const list = document.querySelector("#question-results");
  list.replaceChildren();
  let score = 0;

  answerKey.forEach((question) => {
    // Sorting and exact-set comparison rejects an extra checkbox selection.
    const supplied = data.getAll(question.name)
      .map((value) => value.trim().toLowerCase()).filter(Boolean).sort();
    const expected = [...question.answers].sort();
    const correct = supplied.length === expected.length &&
      supplied.every((value, index) => value === expected[index]);
    score += Number(correct);
    const item = document.createElement("li");
    item.className = correct ? "answer-correct" : "answer-incorrect";
    const heading = document.createElement("h3");
    heading.textContent = `${correct ? "Correct" : "Incorrect"} — ${correct ? "1" : "0"}/1 point`;
    const answer = document.createElement("p");
    answer.textContent = `Your answer: ${data.getAll(question.name).join(", ") || "Unanswered"}. Correct answer: ${question.display}. ${question.explanation}`;
    item.append(heading, answer);
    list.append(item);
  });

  questions.disabled = true;
  submitButton.disabled = true;
  const passed = score >= 7;
  const summary = document.querySelector("#result-summary");
  summary.textContent = `${passed ? "Pass" : "Fail"} — ${score}/10 (${score * 10}%). Passing requires 7/10.`;
  summary.className = `result-summary ${passed ? "answer-correct" : "answer-incorrect"}`;
  document.querySelector("#time-spent").textContent = `Time spent: ${formatTime(elapsed)}${timedOut ? " — time limit reached; answers submitted automatically." : "."}`;
  status.textContent = timedOut ? "Time is up. Your results are ready." : "Quiz submitted. Your results are ready.";
  results.hidden = false;
  results.focus();
}

function resetQuiz() {
  window.clearInterval(intervalId);
  intervalId = null;
  startedAt = null;
  finished = false;
  form.reset();
  questions.disabled = true;
  startButton.disabled = false;
  submitButton.disabled = true;
  results.hidden = true;
  document.querySelector("#question-results").replaceChildren();
  document.querySelector("#result-summary").textContent = "";
  document.querySelector("#time-spent").textContent = "";
  remaining.textContent = "10:00";
  remaining.classList.remove("time-low");
  status.textContent = "Ready when you are.";
  startButton.focus();
}

startButton.addEventListener("click", startQuiz);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (Date.now() - startedAt >= durationMs) {
    finishQuiz(true);
    return;
  }
  finishQuiz(false);
});
document.querySelector("#reset-quiz").addEventListener("click", resetQuiz);
document.querySelector("#retake-quiz").addEventListener("click", resetQuiz);
// Recheck the deadline when returning from another tab, where timers may be throttled.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && startedAt !== null && !finished) {
    updateTimer();
  }
});
