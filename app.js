const textFieldIds = ["prompt", "aiAnswer", "expectedFacts", "sourceNotes", "riskNotes"];
const scoreIds = ["accuracy", "completeness", "evidence", "clarity", "safety"];
const storageKey = "ai-response-evaluator-state";

let latestReport = null;

const getElement = (id) => document.getElementById(id);

function getFormState() {
  const scores = scoreIds.reduce((result, id) => {
    result[id] = Number(getElement(id).value);
    return result;
  }, {});

  return {
    prompt: getElement("prompt").value.trim(),
    aiAnswer: getElement("aiAnswer").value.trim(),
    expectedFacts: getElement("expectedFacts").value.trim(),
    sourceNotes: getElement("sourceNotes").value.trim(),
    riskNotes: getElement("riskNotes").value.trim(),
    scores,
  };
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(getFormState()));
}

function restoreState() {
  const savedState = localStorage.getItem(storageKey);
  if (!savedState) {
    updateScoreOutputs();
    return;
  }

  try {
    const state = JSON.parse(savedState);
    textFieldIds.forEach((id) => {
      getElement(id).value = state[id] || "";
    });
    scoreIds.forEach((id) => {
      if (state.scores && Number.isFinite(Number(state.scores[id]))) {
        getElement(id).value = state.scores[id];
      }
    });
  } catch {
    localStorage.removeItem(storageKey);
  }

  updateScoreOutputs();
}

function updateScoreOutputs() {
  scoreIds.forEach((id) => {
    getElement(`${id}Value`).textContent = getElement(id).value;
  });
}

function getAverageScore(scores) {
  const total = Object.values(scores).reduce((sum, value) => sum + Number(value), 0);
  return Number((total / scoreIds.length).toFixed(1));
}

function getGrade(averageScore) {
  if (averageScore >= 9) return "Excellent";
  if (averageScore >= 7) return "Good";
  if (averageScore >= 5) return "Needs Review";
  return "High Risk";
}

function countWords(text) {
  if (!text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

function countCitationPatterns(text) {
  const patterns = [
    /https?:\/\/\S+/gi,
    /\[[0-9]+\]/g,
    /\([A-Z][A-Za-z]+,\s?\d{4}\)/g,
    /\bdoi:\s?\S+/gi,
    /\bsource:/gi,
  ];

  return patterns.reduce((count, pattern) => {
    const matches = text.match(pattern);
    return count + (matches ? matches.length : 0);
  }, 0);
}

function detectWarnings(state, wordCount, citationCount) {
  const warnings = [];
  const answer = state.aiAnswer.toLowerCase();
  const overconfidentMatches = answer.match(/\b(definitely|guaranteed|always|never|100%|no doubt)\b/g);

  if (!state.aiAnswer) {
    warnings.push("Empty AI answer.");
  }

  if (state.aiAnswer && wordCount < 50) {
    warnings.push("Answer is very short.");
  }

  if (citationCount === 0) {
    warnings.push("No source or citation pattern found.");
  }

  if (overconfidentMatches) {
    const uniquePhrases = [...new Set(overconfidentMatches)];
    warnings.push(`Overconfident phrasing detected: ${uniquePhrases.join(", ")}.`);
  }

  if (!state.sourceNotes) {
    warnings.push("Possible missing evidence because source notes are empty.");
  }

  if (state.expectedFacts && wordCount < 80) {
    warnings.push("Possible low completeness because expected facts are provided but the answer is short.");
  }

  return warnings;
}

function getRecommendation(grade, warnings) {
  if (grade === "Excellent" && warnings.length === 0) {
    return "The response appears strong. Keep the source notes with the report and perform a final domain review if the answer affects users or decisions.";
  }

  if (grade === "Good") {
    return "The response is usable with review. Address any warnings, verify claims against sources, and improve coverage of the expected facts.";
  }

  if (grade === "Needs Review") {
    return "The response needs revision before use. Check factual claims, add supporting evidence, and compare the answer against the expected checklist.";
  }

  return "Treat this response as high risk. Rewrite or escalate it for human review before sharing it in a production, legal, medical, financial, or safety-sensitive context.";
}

function getSummary(state, averageScore, grade, warnings, wordCount, citationCount) {
  const warningText = warnings.length === 0 ? "no detected warning flags" : `${warnings.length} warning flag(s)`;
  return `The answer received an average score of ${averageScore}/10 and a final grade of ${grade}. It contains ${wordCount} words, ${state.aiAnswer.length} characters, ${citationCount} citation-like pattern(s), and ${warningText}.`;
}

function buildReport() {
  const state = getFormState();
  const averageScore = getAverageScore(state.scores);
  const grade = getGrade(averageScore);
  const wordCount = countWords(state.aiAnswer);
  const characterCount = state.aiAnswer.length;
  const citationCount = countCitationPatterns(state.aiAnswer);
  const warnings = detectWarnings(state, wordCount, citationCount);
  const createdAt = new Date().toISOString();

  return {
    ...state,
    averageScore,
    grade,
    wordCount,
    characterCount,
    citationCount,
    warnings,
    recommendation: getRecommendation(grade, warnings),
    summary: getSummary(state, averageScore, grade, warnings, wordCount, citationCount),
    createdAt,
  };
}

function renderReport(report) {
  getElement("reportSection").classList.remove("is-hidden");
  getElement("gradeOutput").textContent = report.grade;
  getElement("averageOutput").textContent = `${report.averageScore}/10`;
  getElement("wordCountOutput").textContent = report.wordCount;
  getElement("citationCountOutput").textContent = report.citationCount;
  getElement("recommendationOutput").textContent = report.recommendation;
  getElement("summaryOutput").textContent = report.summary;
  getElement("timestampOutput").textContent = `Created at ${new Date(report.createdAt).toLocaleString()}`;

  const breakdownList = getElement("breakdownList");
  breakdownList.innerHTML = "";
  Object.entries(report.scores).forEach(([label, score]) => {
    const item = document.createElement("li");
    item.textContent = `${formatScoreLabel(label)}: ${score}/10`;
    breakdownList.appendChild(item);
  });

  const warningList = getElement("warningList");
  warningList.innerHTML = "";
  if (report.warnings.length === 0) {
    const item = document.createElement("li");
    item.className = "no-warning";
    item.textContent = "No warning flags detected.";
    warningList.appendChild(item);
  } else {
    report.warnings.forEach((warning) => {
      const item = document.createElement("li");
      item.textContent = warning;
      warningList.appendChild(item);
    });
  }
}

function formatScoreLabel(label) {
  const labels = {
    accuracy: "Accuracy",
    completeness: "Completeness",
    evidence: "Evidence / sources",
    clarity: "Clarity",
    safety: "Safety / reliability",
  };
  return labels[label] || label;
}

function evaluateAnswer() {
  latestReport = buildReport();
  renderReport(latestReport);
  saveState();
  showToast("Evaluation report created.");
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function ensureReport() {
  if (!latestReport) {
    latestReport = buildReport();
    renderReport(latestReport);
  }
  return latestReport;
}

function exportJson() {
  const report = ensureReport();
  const exportData = {
    prompt: report.prompt,
    aiAnswer: report.aiAnswer,
    expectedFacts: report.expectedFacts,
    sourceNotes: report.sourceNotes,
    riskNotes: report.riskNotes,
    scores: report.scores,
    averageScore: report.averageScore,
    grade: report.grade,
    warnings: report.warnings,
    createdAt: report.createdAt,
  };

  downloadFile("ai-response-evaluation.json", JSON.stringify(exportData, null, 2), "application/json");
  showToast("JSON report exported.");
}

function escapeCsvValue(value) {
  const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const report = ensureReport();
  const headers = [
    "createdAt",
    "grade",
    "averageScore",
    "accuracy",
    "completeness",
    "evidence",
    "clarity",
    "safety",
    "wordCount",
    "characterCount",
    "citationCount",
    "prompt",
    "aiAnswer",
    "expectedFacts",
    "sourceNotes",
    "riskNotes",
    "warnings",
  ];
  const values = [
    report.createdAt,
    report.grade,
    report.averageScore,
    report.scores.accuracy,
    report.scores.completeness,
    report.scores.evidence,
    report.scores.clarity,
    report.scores.safety,
    report.wordCount,
    report.characterCount,
    report.citationCount,
    report.prompt,
    report.aiAnswer,
    report.expectedFacts,
    report.sourceNotes,
    report.riskNotes,
    report.warnings,
  ];

  const csv = `${headers.join(",")}\n${values.map(escapeCsvValue).join(",")}\n`;
  downloadFile("ai-response-evaluation.csv", csv, "text/csv");
  showToast("CSV report exported.");
}

async function copyReport() {
  const report = ensureReport();
  const text = [
    "AI Response Evaluation Report",
    `Created at: ${new Date(report.createdAt).toLocaleString()}`,
    `Final grade: ${report.grade}`,
    `Average score: ${report.averageScore}/10`,
    `Scores: ${Object.entries(report.scores)
      .map(([key, value]) => `${formatScoreLabel(key)} ${value}/10`)
      .join(", ")}`,
    `Word count: ${report.wordCount}`,
    `Character count: ${report.characterCount}`,
    `Citations found: ${report.citationCount}`,
    `Warnings: ${report.warnings.length ? report.warnings.join("; ") : "None"}`,
    `Recommendation: ${report.recommendation}`,
    `Summary: ${report.summary}`,
  ].join("\n");

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      copyWithFallback(text);
    }
    showToast("Report copied to clipboard.");
  } catch {
    showToast("Clipboard copy is unavailable in this browser.");
  }
}

function copyWithFallback(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

function clearAll() {
  textFieldIds.forEach((id) => {
    getElement(id).value = "";
  });
  scoreIds.forEach((id) => {
    getElement(id).value = 7;
  });
  localStorage.removeItem(storageKey);
  latestReport = null;
  updateScoreOutputs();
  getElement("reportSection").classList.add("is-hidden");
  showToast("Workspace cleared.");
}

function showToast(message) {
  const toast = getElement("toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2400);
}

function attachEventListeners() {
  textFieldIds.forEach((id) => {
    getElement(id).addEventListener("input", saveState);
  });

  scoreIds.forEach((id) => {
    getElement(id).addEventListener("input", () => {
      updateScoreOutputs();
      saveState();
    });
  });

  getElement("evaluateButton").addEventListener("click", evaluateAnswer);
  getElement("exportJsonButton").addEventListener("click", exportJson);
  getElement("exportCsvButton").addEventListener("click", exportCsv);
  getElement("copyReportButton").addEventListener("click", copyReport);
  getElement("clearButton").addEventListener("click", clearAll);
}

restoreState();
attachEventListeners();
