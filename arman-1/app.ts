type Question = {
  id: number;
  text: string;
  options: string[];
  correctIndex: number;
};

type Subject = {
  id: number;
  name: string;
  questions: Question[];
  shuffle: boolean;
};

type ActiveSession = {
  userName: string;
  subjectName: string;
  questions: Question[];
  currentIndex: number;
  userAnswers: (number | null)[];
  timeLeft: number;
  totalTime: number;
};

function isQuestion(value: unknown): value is Question {
  if (!value || typeof value !== "object") return false;

  const question = value as Question;
  return (
    Number.isInteger(question.id) &&
    typeof question.text === "string" &&
    Array.isArray(question.options) &&
    question.options.length >= 2 &&
    question.options.every((option) => typeof option === "string") &&
    Number.isInteger(question.correctIndex) &&
    question.correctIndex >= 0 &&
    question.correctIndex < question.options.length
  );
}

function isSubject(value: unknown): value is Subject {
  if (!value || typeof value !== "object") return false;

  const subject = value as Subject;
  return (
    Number.isInteger(subject.id) &&
    typeof subject.name === "string" &&
    Array.isArray(subject.questions) &&
    subject.questions.every(isQuestion) &&
    typeof subject.shuffle === "boolean"
  );
}

function isActiveSession(value: unknown): value is ActiveSession {
  if (!value || typeof value !== "object") return false;

  const session = value as ActiveSession;
  return (
    typeof session.userName === "string" &&
    typeof session.subjectName === "string" &&
    Array.isArray(session.questions) &&
    session.questions.length > 0 &&
    session.questions.every(isQuestion) &&
    Number.isInteger(session.currentIndex) &&
    session.currentIndex >= 0 &&
    session.currentIndex < session.questions.length &&
    Array.isArray(session.userAnswers) &&
    session.userAnswers.length === session.questions.length &&
    session.userAnswers.every(
      (answer, index) =>
        answer === null ||
        (Number.isInteger(answer) &&
          answer >= 0 &&
          answer < session.questions[index].options.length),
    ) &&
    Number.isFinite(session.timeLeft) &&
    session.timeLeft >= 0 &&
    Number.isFinite(session.totalTime) &&
    session.totalTime >= session.timeLeft
  );
}

const pageManage = document.querySelector<HTMLElement>("#page-manage");
const pagePass = document.querySelector<HTMLElement>("#page-pass");

const registrationSection =
  document.querySelector<HTMLElement>("#inputForRegister");
const userNameInput = document.querySelector<HTMLInputElement>("#nickname")!;
const subjectSelect =
  document.querySelector<HTMLSelectElement>("#test-subject")!;
const subjectInfo = document.querySelector<HTMLElement>("#test-info")!;
const startTestButton =
  document.querySelector<HTMLButtonElement>("#start-test-btn")!;
const manageTab = document.querySelector<HTMLElement>(".test");
const takeTestTab = document.querySelector<HTMLElement>(".pass");

const quizScreen = document.querySelector<HTMLElement>("#hidden-start-test");
const quizHeaderInfo = document.querySelector<HTMLElement>("#quiz-header-info");
const quizTimer = document.querySelector<HTMLElement>("#quiz-timer");
const quizProgressText = document.querySelector<HTMLElement>(
  "#quiz-progress-text",
);
const quizQuestionText = document.querySelector<HTMLElement>(
  "#quiz-question-text",
);
const answerOptions = document.querySelector<HTMLElement>("#quiz-options");
const questionNavigation =
  document.querySelector<HTMLElement>("#quiz-pagination");

const previousQuestionButton =
  document.querySelector<HTMLButtonElement>("#prev-btn");
const nextQuestionButton =
  document.querySelector<HTMLButtonElement>("#next-btn");

const abortBtn = document.querySelector<HTMLButtonElement>("#abort-btn");
const abortDialog = document.querySelector<HTMLDialogElement>("#abort-dialog");
const abortCancel = document.querySelector<HTMLButtonElement>("#abort-cancel");
const abortConfirm =
  document.querySelector<HTMLButtonElement>("#abort-confirm");

const resultScreen = document.querySelector<HTMLElement>("#result-screen");
const resultHeader = document.querySelector<HTMLElement>("#res-header");
const resultPercent = document.querySelector<HTMLElement>("#res-percent");
const resultSummary = document.querySelector<HTMLElement>("#res-summary");
const resultTime = document.querySelector<HTMLElement>("#res-time");
const resultReviewList =
  document.querySelector<HTMLElement>("#res-review-list");
const backToTestsButton =
  document.querySelector<HTMLButtonElement>("#res-back-btn");

let quizTimerId: number | undefined;

let timeLeft = 0;
let totalTime = 0;
let activeSubjectName = "";

let quizQuestions: Question[] = [];
let currentQuestionIndex = 0;

let answersByQuestion: (number | null)[] = [];
let returnToManageAfterAbort = false;

function saveActiveQuiz() {
  const session: ActiveSession = {
    userName: userNameInput.value.trim(),
    subjectName: activeSubjectName,
    questions: quizQuestions,
    currentIndex: currentQuestionIndex,
    userAnswers: answersByQuestion,
    timeLeft,
    totalTime,
  };

  localStorage.setItem("active_quiz", JSON.stringify(session));
}

function shuffleArray<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function prepareQuizQuestions(subject: Subject): Question[] {
  if (!subject.shuffle) return [...subject.questions];

  return shuffleArray(subject.questions).map((question) => {
    const options = shuffleArray(
      question.options.map((text, index) => ({ text, index })),
    );

    return {
      ...question,
      options: options.map((option) => option.text),
      correctIndex: options.findIndex(
        (option) => option.index === question.correctIndex,
      ),
    };
  });
}

function generateUniqueId(existingItems: { id: number }[]): number {
  let candidateId = Date.now();

  while (existingItems.some((item) => item.id === candidateId)) {
    candidateId++;
  }

  return candidateId;
}

function clearActiveQuiz() {
  localStorage.removeItem("active_quiz");
}

function loadSubjects(): Subject[] {
  const saved = localStorage.getItem("subjects");

  if (!saved) return [];

  try {
    const subjects: unknown = JSON.parse(saved);
    if (Array.isArray(subjects) && subjects.every(isSubject)) return subjects;
  } catch (error) {
    console.error("Не удалось загрузить список предметов:", error);
    return [];
  }

  console.error("Сохранённый список предметов имеет неверный формат.");
  return [];
}

function updateSubjectInfo() {
  const selectedSubjectId = Number(subjectSelect.value);

  const subject = subjects.find((s) => s.id === selectedSubjectId);

  if (!subject) {
    subjectInfo.textContent = "";
    startTestButton.disabled = true;
    return;
  }

  const count = subject.questions.length;

  subjectInfo.textContent = `${count} вопр. · 1 минута на вопрос · время на тест: ${count} мин`;

  startTestButton.disabled = count === 0;
}

function renderSubjectOptions() {
  subjectSelect.innerHTML = "";

  if (subjects.length === 0) {
    const option = document.createElement("option");

    option.textContent = "Нет доступных предметов";
    option.value = "";

    subjectSelect.append(option);

    startTestButton.disabled = true;

    updateSubjectInfo();
    return;
  }

  subjects.forEach((subject) => {
    const option = document.createElement("option");

    option.value = String(subject.id);
    option.textContent = subject.name;

    subjectSelect.append(option);
  });

  updateSubjectInfo();
}
subjectSelect?.addEventListener("change", updateSubjectInfo);

function updateQuizTimer() {
  if (!quizTimer) return;

  const min = Math.floor(timeLeft / 60);
  const sec = timeLeft % 60;

  quizTimer.textContent = `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;

  if (timeLeft <= 0) {
    finishQuiz();
    return;
  }

  timeLeft--;
  saveActiveQuiz();
  quizTimerId = window.setTimeout(updateQuizTimer, 1000);
}

function renderQuestionNavigation() {
  if (!questionNavigation) return;

  questionNavigation.innerHTML = "";

  quizQuestions.forEach((_, index) => {
    const dot = document.createElement("span");

    dot.classList.add("page-dot");

    if (index === currentQuestionIndex) {
      dot.classList.add("active");
      dot.setAttribute("aria-current", "step");
    }

    dot.textContent = String(index + 1);
    questionNavigation.append(dot);
  });
}

function renderCurrentQuestion() {
  const question = quizQuestions[currentQuestionIndex];

  if (!question || !quizQuestionText || !answerOptions) return;
  quizQuestionText.textContent = question.text;
  if (quizProgressText) {
    quizProgressText.textContent = `${currentQuestionIndex + 1} / ${quizQuestions.length}`;
  }

  answerOptions.innerHTML = "";

  question.options.forEach((optText, index) => {
    const label = document.createElement("label");
    label.classList.add("quiz-option-item");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "quiz-answer";
    radio.checked = answersByQuestion[currentQuestionIndex] === index;

    radio.addEventListener("change", () => {
      answersByQuestion[currentQuestionIndex] = index;

      saveActiveQuiz();
    });

    const span = document.createElement("span");
    span.textContent = optText;
    label.append(radio, span);
    answerOptions.append(label);
  });

  if (previousQuestionButton) {
    previousQuestionButton.disabled = currentQuestionIndex === 0;
  }

  if (nextQuestionButton) {
    nextQuestionButton.textContent =
      currentQuestionIndex === quizQuestions.length - 1 ? "Завершить" : "Далее";
  }

  renderQuestionNavigation();
}

previousQuestionButton?.addEventListener("click", () => {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;

    saveActiveQuiz();
    renderCurrentQuestion();
  }
});

nextQuestionButton?.addEventListener("click", () => {
  if (currentQuestionIndex < quizQuestions.length - 1) {
    currentQuestionIndex++;

    saveActiveQuiz();
    renderCurrentQuestion();
  } else {
    finishQuiz();
  }
});

startTestButton?.addEventListener("click", () => {
  const userName = userNameInput.value.trim();

  if (!userName) {
    alert("Введите ваше имя!");
    return;
  }

  const subject = subjects.find((s) => s.id === Number(subjectSelect.value));

  if (!subject || subject.questions.length === 0) return;

  if (quizHeaderInfo) {
    quizHeaderInfo.textContent = `${userName} · ${subject.name}`;
  }

  activeSubjectName = subject.name;
  quizQuestions = prepareQuizQuestions(subject);

  currentQuestionIndex = 0;

  answersByQuestion = new Array(subject.questions.length).fill(null);

  timeLeft = subject.questions.length * 60;
  totalTime = timeLeft;

  clearTimeout(quizTimerId);

  saveActiveQuiz();
  updateQuizTimer();
  renderCurrentQuestion();

  pagePass?.classList.add("hidden");
  registrationSection?.classList.add("hidden");
  quizScreen?.classList.remove("hidden");
});

function finishQuiz() {
  if (quizQuestions.length === 0) return;

  clearTimeout(quizTimerId);
  clearActiveQuiz();

  let correctCount = 0;

  quizQuestions.forEach((q, i) => {
    if (answersByQuestion[i] === q.correctIndex) {
      correctCount++;
    }
  });

  const total = quizQuestions.length;

  const percent = Math.round((correctCount / total) * 100);

  const isPassed = percent >= 60;

  if (resultHeader && quizHeaderInfo) {
    resultHeader.textContent = quizHeaderInfo.textContent;
  }

  if (resultPercent) {
    resultPercent.textContent = `${percent}%`;

    resultPercent.className = "res-percent " + (isPassed ? "passed" : "failed");
  }

  if (resultSummary) {
    const statusText = isPassed ? "тест сдан 🎉" : "тест не сдан";

    resultSummary.replaceChildren();
    resultSummary.append("Правильных ответов: ");

    const score = document.createElement("b");
    score.textContent = `${correctCount} из ${total}`;
    resultSummary.append(score, ` · ${statusText}`);
  }

  const spentSec = Math.max(0, totalTime - timeLeft);

  const spentMin = Math.floor(spentSec / 60);
  const spentRemSec = spentSec % 60;

  if (resultTime) {
    resultTime.textContent = `Время: ${String(spentMin).padStart(2, "0")}:${String(spentRemSec).padStart(2, "0")}`;
  }

  if (resultReviewList) {
    resultReviewList.innerHTML = "";

    quizQuestions.forEach((q, i) => {
      const userIdx = answersByQuestion[i];

      const isRight = userIdx === q.correctIndex;

      const card = document.createElement("div");

      card.classList.add("review-item", isRight ? "correct" : "wrong");

      const title = document.createElement("div");

      title.classList.add("review-q-title");

      title.textContent = `${isRight ? "✓" : "✗"} ${i + 1}. ${q.text}`;

      const userAnsText =
        userIdx !== null ? (q.options[userIdx] ?? "нет ответа") : "нет ответа";

      const detail = document.createElement("div");

      detail.classList.add("review-detail");

      const userAnswer = document.createElement("span");
      userAnswer.textContent = `Ваш ответ: ${userAnsText}`;
      detail.append(userAnswer);

      if (!isRight) {
        const correctAnswer = document.createElement("div");
        correctAnswer.textContent = `Правильный: ${q.options[q.correctIndex]}`;
        detail.append(correctAnswer);
      }

      card.append(title, detail);

      resultReviewList.append(card);
    });
  }

  quizScreen?.classList.add("hidden");
  resultScreen?.classList.remove("hidden");
}

backToTestsButton?.addEventListener("click", () => {
  resultScreen?.classList.add("hidden");

  pagePass?.classList.remove("hidden");
  registrationSection?.classList.remove("hidden");

  renderSubjectOptions();
});

abortBtn?.addEventListener("click", () => {
  returnToManageAfterAbort = false;
  abortDialog?.showModal();
});

abortCancel?.addEventListener("click", () => {
  abortDialog?.close();
});

abortConfirm?.addEventListener("click", () => {
  abortDialog?.close();

  clearTimeout(quizTimerId);
  clearActiveQuiz();

  quizScreen?.classList.add("hidden");

  if (returnToManageAfterAbort) {
    returnToManageAfterAbort = false;

    manageTab?.classList.add("active");
    takeTestTab?.classList.remove("active");

    pageManage?.classList.remove("hidden");
    pagePass?.classList.add("hidden");
    registrationSection?.classList.add("hidden");
  } else {
    pagePass?.classList.remove("hidden");
    registrationSection?.classList.remove("hidden");
  }
});

manageTab?.addEventListener("click", () => {
  if (!quizScreen?.classList.contains("hidden")) {
    returnToManageAfterAbort = true;

    abortDialog?.showModal();
    return;
  }

  manageTab.classList.add("active");
  takeTestTab?.classList.remove("active");

  pageManage?.classList.remove("hidden");
  pagePass?.classList.add("hidden");
  registrationSection?.classList.add("hidden");

  resultScreen?.classList.add("hidden");
});

takeTestTab?.addEventListener("click", () => {
  if (!quizScreen?.classList.contains("hidden")) {
    return;
  }

  takeTestTab.classList.add("active");
  manageTab?.classList.remove("active");

  pagePass?.classList.remove("hidden");
  pageManage?.classList.add("hidden");
  registrationSection?.classList.remove("hidden");

  resultScreen?.classList.add("hidden");

  renderSubjectOptions();
});

function restoreActiveQuiz() {
  const raw = localStorage.getItem("active_quiz");

  if (!raw) {
    renderSubjectOptions();
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.error("Не удалось восстановить сохранённый тест:", error);
    clearActiveQuiz();
    renderSubjectOptions();
    return;
  }

  if (!isActiveSession(parsed)) {
    console.error("Сохранённый тест имеет неверный формат.");
    clearActiveQuiz();
    renderSubjectOptions();
    return;
  }

  const session = parsed;

  quizQuestions = session.questions;
  currentQuestionIndex = session.currentIndex;
  answersByQuestion = session.userAnswers;

  timeLeft = session.timeLeft;
  totalTime = session.totalTime;
  activeSubjectName = session.subjectName;

  userNameInput.value = session.userName;

  if (quizHeaderInfo) {
    quizHeaderInfo.textContent = `${session.userName} · ${session.subjectName}`;
  }

  takeTestTab?.classList.add("active");
  manageTab?.classList.remove("active");

  pageManage?.classList.add("hidden");
  pagePass?.classList.add("hidden");
  registrationSection?.classList.add("hidden");

  quizScreen?.classList.remove("hidden");

  renderCurrentQuestion();
  if (timeLeft === 0) {
    finishQuiz();
    return;
  }

  updateQuizTimer();
}