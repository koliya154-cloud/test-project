const subjectNameInput = document.querySelector<HTMLInputElement>(".search")!;
const addSubjectButton = document.querySelector<HTMLButtonElement>(".btn")!;
const subjectNameError = document.querySelector<HTMLElement>(".error")!;

const settingsDialog =
  document.querySelector<HTMLDialogElement>("#settings-dialog")!;
const settingsNameInput =
  document.querySelector<HTMLInputElement>("#settings-name")!;
const shuffleQuestionsCheckbox =
  document.querySelector<HTMLInputElement>("#settings-shuffle")!;
const cancelSettingsButton =
  document.querySelector<HTMLButtonElement>("#settings-cancel")!;
const saveSettingsButton =
  document.querySelector<HTMLButtonElement>("#settings-save")!;

const deleteDialog =
  document.querySelector<HTMLDialogElement>("#delete-dialog")!;
const deleteSubjectMessage =
  document.querySelector<HTMLElement>("#delete-text")!;
const deleteCancel =
  document.querySelector<HTMLButtonElement>("#delete-cancel")!;
const deleteConfirm =
  document.querySelector<HTMLButtonElement>("#delete-confirm")!;

const createSubjectPrompt =
  document.querySelector<HTMLElement>(".create-subject")!;
const subjectPanel = document.querySelector<HTMLElement>("#panel")!;
const panelTitle = document.querySelector<HTMLElement>("#panel-title")!;
const shuffleStatus = document.querySelector<HTMLElement>("#pill-shuffle")!;
const questionCount = document.querySelector<HTMLElement>("#pill-count")!;
const timeLimit = document.querySelector<HTMLElement>("#pill-time")!;
const emptyQuestionsMessage =
  document.querySelector<HTMLElement>("#questions-empty")!;
const questionsContainer =
  document.querySelector<HTMLElement>("#questions-list")!;

const questionDialog =
  document.querySelector<HTMLDialogElement>("#question-dialog")!;
const questionTextInput =
  document.querySelector<HTMLTextAreaElement>("#q-text")!;
const questionCharacterCount = document.querySelector<HTMLElement>("#q-count")!;
const answerOptionList = document.querySelector<HTMLElement>("#q-options")!;
const addOptionButton =
  document.querySelector<HTMLButtonElement>("#q-add-option")!;
const questionFormError = document.querySelector<HTMLElement>("#q-error")!;
const cancelQuestionButton =
  document.querySelector<HTMLButtonElement>("#q-cancel")!;
const saveQuestionButton =
  document.querySelector<HTMLButtonElement>("#q-save")!;
const addQuestionButton =
  document.querySelector<HTMLButtonElement>("#add-question-btn")!;
const maxOptionsHint = document.querySelector<HTMLElement>("#q-max-hint")!;

let subjects = loadSubjects();

let selectedSubjectId: number | null = null;
let editingSubjectId: number | null = null;
let deletingSubjectId: number | null = null;
let editingQuestionId: number | null = null;

function persistSubjects() {
  localStorage.setItem("subjects", JSON.stringify(subjects));
}

function createSubject(name: string): boolean {
  const answer = name.trim();

  if (!/\p{L}/u.test(answer)) {
    subjectNameInput.classList.add("invalid");
    subjectNameError.textContent = "Название должно содержать буквы";
    return false;
  }

  if (subjects.some((s) => s.name.toLowerCase() === answer.toLowerCase())) {
    subjectNameInput.classList.add("invalid");
    subjectNameError.textContent = "Такой предмет уже есть";
    return false;
  }

  subjects.push({
    id: generateUniqueId(subjects),
    name: answer,
    questions: [],
    shuffle: false,
  });
  persistSubjects();
  renderSubjects();
  return true;
}

addSubjectButton.addEventListener("click", () => {
  if (createSubject(subjectNameInput.value)) {
    subjectNameInput.value = "";
  }
});

subjectNameInput.addEventListener("input", () => {
  subjectNameInput.classList.remove("invalid");
  subjectNameError.textContent = "";
});

function renderSubjects() {
  const list = document.querySelector("#subject-list");
  if (list === null) return;
  list.innerHTML = "";

  if (subjects.length === 0) {
    const empty = document.createElement("div");
    empty.textContent = "Нет предметов";
    empty.classList.add("not-subject");
    list.append(empty);
    return;
  }

  subjects.forEach((subject) => {
    const div = document.createElement("div");
    div.classList.add("div");
    if (subject.id === selectedSubjectId) div.classList.add("active-subject");

    div.addEventListener("click", () => {
      selectedSubjectId = subject.id;
      renderSubjects();
      renderSubjectPanel();
    });

    const nameSpan = document.createElement("span");
    nameSpan.textContent = subject.name;

    const countSpan = document.createElement("span");
    countSpan.classList.add("count");
    countSpan.textContent = " · " + subject.questions.length;

    const upBtn = document.createElement("button");
    upBtn.classList.add("icon-btn");
    upBtn.textContent = "⚙️";
    upBtn.addEventListener("mouseenter", () => {
      upBtn.classList.add("btn-active");
    });
    upBtn.addEventListener("mouseleave", () => {
      upBtn.classList.remove("btn-active");
    });
    upBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      openSettings(subject.id);
    });

    const delBtn = document.createElement("button");
    delBtn.classList.add("icon-btn");
    delBtn.textContent = "🗑️";
    delBtn.addEventListener("mouseenter", () => {
      delBtn.classList.add("btn-active");
    });
    delBtn.addEventListener("mouseleave", () => {
      delBtn.classList.remove("btn-active");
    });
    delBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      openDeleteSubject(subject.id);
    });

    div.append(nameSpan, countSpan, upBtn, delBtn);
    list.append(div);
  });
}

function renderSubjectPanel() {
  const subject = subjects.find((s) => s.id === selectedSubjectId);

  createSubjectPrompt.classList.toggle("hidden", subject !== undefined);
  subjectPanel.classList.toggle("hidden", subject === undefined);
  if (!subject) return;

  panelTitle.textContent = subject.name;
  shuffleStatus.textContent =
    "🔀 " + (subject.shuffle ? "перемешивание вкл." : "без перемешивания");
  questionCount.textContent = subject.questions.length + " вопр.";
  emptyQuestionsMessage.classList.toggle(
    "hidden",
    subject.questions.length > 0,
  );

  const totalMin = subject.questions.length;
  timeLimit.textContent =
    "⏱ время на тест " + String(totalMin).padStart(2, "0") + ":00";

  questionsContainer.innerHTML = "";
  subject.questions.forEach((q, i) => {
    const card = document.createElement("div");
    card.classList.add("q-card");

    const head = document.createElement("div");
    head.classList.add("q-head");

    const title = document.createElement("div");
    title.classList.add("q-title");
    title.textContent = i + 1 + ". " + q.text;

    const actions = document.createElement("div");
    actions.classList.add("q-actions");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Изменить";
    editBtn.addEventListener("click", () => openQuestionDialog(q.id));

    const delBtn = document.createElement("button");
    delBtn.textContent = "Удалить";
    delBtn.classList.add("danger");
    delBtn.addEventListener("click", () => deleteQuestion(q.id));

    actions.append(editBtn, delBtn);
    head.append(title, actions);
    card.append(head);

    q.options.forEach((opt, j) => {
      const line = document.createElement("div");
      const correct = j === q.correctIndex;
      line.classList.add("q-option");
      if (correct) line.classList.add("correct");
      line.textContent = (correct ? "✓ " : "○ ") + opt;
      card.append(line);
    });

    questionsContainer.append(card);
  });
}

function openDeleteSubject(id: number) {
  const subject = subjects.find((s) => s.id === id);
  if (!subject) return;

  deletingSubjectId = id;
  deleteSubjectMessage.textContent = "«" + subject.name + "» будут удалены.";
  deleteDialog.showModal();
}

deleteCancel.addEventListener("click", () => {
  deleteDialog.close();
});

deleteConfirm.addEventListener("click", () => {
  if (deletingSubjectId !== null) {
    deleteSubject(deletingSubjectId);
  }
  deleteDialog.close();
});

function deleteSubject(id: number) {
  if (selectedSubjectId === id) selectedSubjectId = null;
  subjects = subjects.filter((s) => s.id !== id);
  persistSubjects();
  renderSubjects();
  renderSubjectPanel();
}

function openSettings(id: number) {
  const subject = subjects.find((s) => s.id === id);
  if (!subject) return;

  editingSubjectId = id;
  settingsNameInput.value = subject.name;
  shuffleQuestionsCheckbox.checked = subject.shuffle;
  settingsDialog.showModal();
}

cancelSettingsButton.addEventListener("click", () => {
  settingsDialog.close();
});

function saveSettings() {
  if (editingSubjectId === null) return;

  const subject = subjects.find((s) => s.id === editingSubjectId);
  if (!subject) return;

  settingsNameInput.setCustomValidity("");
  const newName = settingsNameInput.value.trim();
  if (!/\p{L}/u.test(newName)) {
    settingsNameInput.setCustomValidity("Название должно содержать буквы.");
    settingsNameInput.reportValidity();
    return;
  }

  const duplicate = subjects.some(
    (s) =>
      s.id !== editingSubjectId &&
      s.name.toLowerCase() === newName.toLowerCase(),
  );
  if (duplicate) {
    settingsNameInput.setCustomValidity("Такой предмет уже есть.");
    settingsNameInput.reportValidity();
    return;
  }

  subject.name = newName;
  subject.shuffle = shuffleQuestionsCheckbox.checked;

  persistSubjects();
  renderSubjects();
  renderSubjectPanel();
  settingsDialog.close();
}

saveSettingsButton.addEventListener("click", saveSettings);
settingsNameInput.addEventListener("input", () =>
  settingsNameInput.setCustomValidity(""),
);

const MAX_OPTIONS = 4;
const MIN_OPTIONS = 2;

function updateOptionControls() {
  const count = answerOptionList.children.length;

  addOptionButton.classList.toggle("hidden", count >= MAX_OPTIONS);
  maxOptionsHint.classList.toggle("hidden", count < MAX_OPTIONS);

  answerOptionList
    .querySelectorAll<HTMLButtonElement>(".remove-option")
    .forEach((btn) => {
      btn.disabled = count <= MIN_OPTIONS;
    });

  answerOptionList
    .querySelectorAll<HTMLInputElement>('input[type="text"]')
    .forEach((input, index) => {
      input.placeholder = `Вариант ${index + 1}`;
    });
}

function addAnswerOption(value: string = "", checked: boolean = false) {
  if (answerOptionList.children.length >= MAX_OPTIONS) return;

  const row = document.createElement("div");
  row.classList.add("option-row");

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "correct";
  radio.checked = checked;

  const text = document.createElement("input");
  text.type = "text";
  text.value = value;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.classList.add("remove-option");
  removeBtn.textContent = "✕";
  removeBtn.addEventListener("click", () => {
    row.remove();
    updateOptionControls();
  });

  row.append(radio, text, removeBtn);
  answerOptionList.append(row);
  updateOptionControls();
}

function openQuestionDialog(questionId?: number) {
  const subject = subjects.find((s) => s.id === selectedSubjectId);
  if (!subject) return;

  questionFormError.textContent = "";
  answerOptionList.innerHTML = "";

  const question =
    questionId !== undefined
      ? subject.questions.find((q) => q.id === questionId)
      : undefined;

  if (question) {
    editingQuestionId = question.id;
    questionDialog.querySelector("h3")!.textContent = "Изменить вопрос";
    questionTextInput.value = question.text;
    questionCharacterCount.textContent = String(question.text.length);
    question.options.forEach((opt, i) => {
      addAnswerOption(opt, i === question.correctIndex);
    });
  } else {
    editingQuestionId = null;
    questionDialog.querySelector("h3")!.textContent = "Новый вопрос";
    questionTextInput.value = "";
    questionCharacterCount.textContent = "0";
    addAnswerOption();
    addAnswerOption();
  }

  questionDialog.showModal();
}

function saveQuestion() {
  const subject = subjects.find((s) => s.id === selectedSubjectId);
  if (!subject) return;

  const text = questionTextInput.value.trim();
  if (!text) {
    questionFormError.textContent = "Введите текст вопроса";
    return;
  }

  const rows = Array.from(answerOptionList.children);
  const fields = rows.map(
    (row) => row.querySelector<HTMLInputElement>('input[type="text"]')!,
  );
  if (fields.some((field) => !field.value.trim())) {
    questionFormError.textContent = "Заполните все варианты ответа";
    return;
  }

  const options = fields.map((field) => field.value.trim());
  const correctIndex = rows.findIndex(
    (row) =>
      row.querySelector<HTMLInputElement>('input[type="radio"]')!.checked,
  );

  if (options.length < 2) {
    questionFormError.textContent = "Нужно минимум 2 варианта";
    return;
  }
  if (correctIndex === -1) {
    questionFormError.textContent = "Отметьте правильный вариант";
    return;
  }

  if (editingQuestionId !== null) {
    const q = subject.questions.find((item) => item.id === editingQuestionId);
    if (q) {
      q.text = text;
      q.options = options;
      q.correctIndex = correctIndex;
    }
  } else {
    subject.questions.push({
      id: generateUniqueId(subject.questions),
      text,
      options,
      correctIndex,
    });
  }

  persistSubjects();
  renderSubjects();
  renderSubjectPanel();
  questionDialog.close();
}

function deleteQuestion(questionId: number) {
  const subject = subjects.find((s) => s.id === selectedSubjectId);
  if (!subject) return;

  subject.questions = subject.questions.filter((q) => q.id !== questionId);
  persistSubjects();
  renderSubjects();
  renderSubjectPanel();
}

addQuestionButton.addEventListener("click", () => openQuestionDialog());
addOptionButton.addEventListener("click", () => addAnswerOption());
questionTextInput.addEventListener("input", () => {
  questionCharacterCount.textContent = String(questionTextInput.value.length);
});
cancelQuestionButton.addEventListener("click", () => questionDialog.close());
saveQuestionButton.addEventListener("click", saveQuestion);
renderSubjects();
renderSubjectPanel();
restoreActiveQuiz();

// export{}
