const screen = document.getElementById("screen");
const historyEl = document.getElementById("history");
const keys = document.querySelector(".keys");

let expr = "";
let justEvaluated = false;

function setScreen(value) {
  screen.value = value;
}

function setHistory(value) {
  historyEl.textContent = value || "";
}

// Only allow digits/operators/dot (NO % here because we handle percent ourselves)
function sanitizeExpression(expression) {
  const allowed = /^[0-9+\-*/.() ]*$/;
  if (!allowed.test(expression)) return null;

  expression = expression.replace(/\s+/g, "");
  if (expression.includes("..")) return null;

  return expression;
}

function safeEvaluate(expression) {
  const clean = sanitizeExpression(expression);
  if (clean === null || clean.trim() === "") return null;

  try {
    const result = Function(`"use strict"; return (${clean});`)();
    if (typeof result !== "number" || !isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

function formatNumber(number) {
  const str = String(number);
  if (str.includes("e")) return str;

  const rounded = Math.round((number + Number.EPSILON) * 1e12) / 1e12;
  return String(rounded);
}

function isOperator(c) {
  return /[+\-*/]/.test(c);
}

function appendValue(value) {
  if (screen.value === "Error") {
    clearAll();
  }

  if (justEvaluated) {
    // If user starts typing a number after "=", start new expression
    if (/^[0-9.]$/.test(value)) {
      expr = "";
      setHistory("");
    }
    justEvaluated = false;
  }

  const lastChar = expr.slice(-1);

  // Operator handling
  if (isOperator(value)) {
    if (expr === "" && value !== "-") return; // cannot start with +*/ but can start with -
    if (isOperator(lastChar)) {
      expr = expr.slice(0, -1) + value; // replace operator
      setScreen(expr);
      return;
    }
  }

  // Dot handling: prevent two dots in same number
  if (value === ".") {
    const parts = expr.split(/[+\-*/]/);
    const lastPart = parts[parts.length - 1];
    if (lastPart.includes(".")) return;
    if (lastPart === "") expr += "0";
  }

  // Leading zero handling
  if (/^[0-9]$/.test(value)) {
    const parts = expr.split(/[+\-*/]/);
    const lastPart = parts[parts.length - 1];
    if (lastPart === "0") {
      expr = expr.slice(0, -1) + value;
      setScreen(expr);
      return;
    }
  }

  expr += value;
  setScreen(expr || "0");
}

function clearAll() {
  expr = "";
  justEvaluated = false;
  setHistory("");
  setScreen("0");
}

function backspace() {
  if (screen.value === "Error") return clearAll();
  if (justEvaluated) justEvaluated = false;

  expr = expr.slice(0, -1);
  setScreen(expr || "0");
}

// percent: current number / 100
function toPercent() {
  if (!expr) return;

  // take last number chunk after last operator
  const match = expr.match(/.*[+\-*/]/);
  const opIndex = match ? match[0].length : 0;

  const left = expr.slice(0, opIndex);
  const chunk = expr.slice(opIndex);

  if (!chunk) return;

  const num = Number(chunk);
  if (!isFinite(num)) return;

  expr = left + formatNumber(num / 100);
  setScreen(expr || "0");
}

function toggleSign() {
  if (screen.value === "Error") return clearAll();

  if (!expr) {
    expr = "-";
    setScreen(expr);
    return;
  }

  const match = expr.match(/.*[+\-*/]/);
  const opIndex = match ? match[0].length : 0;

  const left = expr.slice(0, opIndex);
  let chunk = expr.slice(opIndex);

  if (!chunk) return;

  chunk = chunk.startsWith("-") ? chunk.slice(1) : "-" + chunk;
  expr = left + chunk;

  setScreen(expr);
}

function equals() {
  if (!expr) return;
  if (isOperator(expr.slice(-1))) return; // don't evaluate if ends with operator

  const result = safeEvaluate(expr);
  setHistory(expr + " =");

  if (result === null) {
    setScreen("Error");
    justEvaluated = true;
    return;
  }

  const output = formatNumber(result);
  setScreen(output);

  expr = output;
  justEvaluated = true;
}


keys.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const action = button.dataset.action;

  if (/^\d$/.test(action) || action === ".") appendValue(action);
  else if ("+-*/".includes(action)) appendValue(action);
  else if (action === "clear") clearAll();
  else if (action === "backspace") backspace();
  else if (action === "percent") toPercent();
  else if (action === "toggleSign") toggleSign();
  else if (action === "equals") equals();
});

// optional: stop typing directly in input
screen.addEventListener("keydown", (e) => e.preventDefault());

window.addEventListener("keydown", (event) => {
  const key = event.key;

  if (key === "Escape") return clearAll();
  if (key === "Backspace") return backspace();
  if (key === "Enter" || key === "=") return equals();

  if ("0123456789".includes(key)) return appendValue(key);
  if ("+-*/".includes(key)) return appendValue(key);
  if (key === ".") return appendValue(".");
  if (key === "%") return toPercent();
});

clearAll();
