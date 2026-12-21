var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __spreadArrays = (this && this.__spreadArrays) || function () {
    for (var s = 0, i = 0, il = arguments.length; i < il; i++) s += arguments[i].length;
    for (var r = Array(s), k = 0, i = 0; i < il; i++)
        for (var a = arguments[i], j = 0, jl = a.length; j < jl; j++, k++)
            r[k] = a[j];
    return r;
};
function isQuestion(value) {
    if (!value || typeof value !== "object")
        return false;
    var question = value;
    return (Number.isInteger(question.id) &&
        typeof question.text === "string" &&
        Array.isArray(question.options) &&
        question.options.length >= 2 &&
        question.options.every(function (option) { return typeof option === "string"; }) &&
        Number.isInteger(question.correctIndex) &&
        question.correctIndex >= 0 &&
        question.correctIndex < question.options.length);
}
function isSubject(value) {
    if (!value || typeof value !== "object")
        return false;
    var subject = value;
    return (Number.isInteger(subject.id) &&
        typeof subject.name === "string" &&
        Array.isArray(subject.questions) &&
        subject.questions.every(isQuestion) &&
        typeof subject.shuffle === "boolean");
}
function isActiveSession(value) {
    if (!value || typeof value !== "object")
        return false;
    var session = value;
    return (typeof session.userName === "string" &&
        typeof session.subjectName === "string" &&
        Array.isArray(session.questions) &&
        session.questions.length > 0 &&
        session.questions.every(isQuestion) &&
        Number.isInteger(session.currentIndex) &&
        session.currentIndex >= 0 &&
        session.currentIndex < session.questions.length &&
        Array.isArray(session.userAnswers) &&
        session.userAnswers.length === session.questions.length &&
        session.userAnswers.every(function (answer, index) {
            return answer === null ||
                (Number.isInteger(answer) &&
                    answer >= 0 &&
                    answer < session.questions[index].options.length);
        }) &&
        Number.isFinite(session.timeLeft) &&
        session.timeLeft >= 0 &&
        Number.isFinite(session.totalTime) &&
        session.totalTime >= session.timeLeft);
}
var pageManage = document.querySelector("#page-manage");
var pagePass = document.querySelector("#page-pass");
var registrationSection = document.querySelector("#inputForRegister");
var userNameInput = document.querySelector("#nickname");
var subjectSelect = document.querySelector("#test-subject");
var subjectInfo = document.querySelector("#test-info");
var startTestButton = document.querySelector("#start-test-btn");
var manageTab = document.querySelector(".test");
var takeTestTab = document.querySelector(".pass");
var quizScreen = document.querySelector("#hidden-start-test");
var quizHeaderInfo = document.querySelector("#quiz-header-info");
var quizTimer = document.querySelector("#quiz-timer");
var quizProgressText = document.querySelector("#quiz-progress-text");
var quizQuestionText = document.querySelector("#quiz-question-text");
var answerOptions = document.querySelector("#quiz-options");
var questionNavigation = document.querySelector("#quiz-pagination");
var previousQuestionButton = document.querySelector("#prev-btn");
var nextQuestionButton = document.querySelector("#next-btn");
var abortBtn = document.querySelector("#abort-btn");
var abortDialog = document.querySelector("#abort-dialog");
var abortCancel = document.querySelector("#abort-cancel");
var abortConfirm = document.querySelector("#abort-confirm");
var resultScreen = document.querySelector("#result-screen");
var resultHeader = document.querySelector("#res-header");
var resultPercent = document.querySelector("#res-percent");
var resultSummary = document.querySelector("#res-summary");
var resultTime = document.querySelector("#res-time");
var resultReviewList = document.querySelector("#res-review-list");
var backToTestsButton = document.querySelector("#res-back-btn");
var quizTimerId;
var timeLeft = 0;
var totalTime = 0;
var activeSubjectName = "";
var quizQuestions = [];
var currentQuestionIndex = 0;
var answersByQuestion = [];
var returnToManageAfterAbort = false;
function saveActiveQuiz() {
    var session = {
        userName: userNameInput.value.trim(),
        subjectName: activeSubjectName,
        questions: quizQuestions,
        currentIndex: currentQuestionIndex,
        userAnswers: answersByQuestion,
        timeLeft: timeLeft,
        totalTime: totalTime
    };
    localStorage.setItem("active_quiz", JSON.stringify(session));
}
function shuffleArray(items) {
    var _a;
    var shuffled = __spreadArrays(items);
    for (var i = shuffled.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        _a = [shuffled[j], shuffled[i]], shuffled[i] = _a[0], shuffled[j] = _a[1];
    }
    return shuffled;
}
function prepareQuizQuestions(subject) {
    if (!subject.shuffle)
        return __spreadArrays(subject.questions);
    return shuffleArray(subject.questions).map(function (question) {
        var options = shuffleArray(question.options.map(function (text, index) { return ({ text: text, index: index }); }));
        return __assign(__assign({}, question), { options: options.map(function (option) { return option.text; }), correctIndex: options.findIndex(function (option) { return option.index === question.correctIndex; }) });
    });
}
function generateUniqueId(existingItems) {
    var candidateId = Date.now();
    while (existingItems.some(function (item) { return item.id === candidateId; })) {
        candidateId++;
    }
    return candidateId;
}
function clearActiveQuiz() {
    localStorage.removeItem("active_quiz");
}
function loadSubjects() {
    var saved = localStorage.getItem("subjects");
    if (!saved)
        return [];
    try {
        var subjects = JSON.parse(saved);
        if (Array.isArray(subjects) && subjects.every(isSubject))
            return subjects;
    }
    catch (error) {
        console.error("Не удалось загрузить список предметов:", error);
        return [];
    }
    console.error("Сохранённый список предметов имеет неверный формат.");
    return [];
}
function updateSubjectInfo() {
    var selectedSubjectId = Number(subjectSelect.value);
    var subject = subjects.find(function (s) { return s.id === selectedSubjectId; });
    if (!subject) {
        subjectInfo.textContent = "";
        startTestButton.disabled = true;
        return;
    }
    var count = subject.questions.length;
    subjectInfo.textContent = count + " \u0432\u043E\u043F\u0440. \u00B7 1 \u043C\u0438\u043D\u0443\u0442\u0430 \u043D\u0430 \u0432\u043E\u043F\u0440\u043E\u0441 \u00B7 \u0432\u0440\u0435\u043C\u044F \u043D\u0430 \u0442\u0435\u0441\u0442: " + count + " \u043C\u0438\u043D";
    startTestButton.disabled = count === 0;
}
function renderSubjectOptions() {
    subjectSelect.innerHTML = "";
    if (subjects.length === 0) {
        var option = document.createElement("option");
        option.textContent = "Нет доступных предметов";
        option.value = "";
        subjectSelect.append(option);
        startTestButton.disabled = true;
        updateSubjectInfo();
        return;
    }
    subjects.forEach(function (subject) {
        var option = document.createElement("option");
        option.value = String(subject.id);
        option.textContent = subject.name;
        subjectSelect.append(option);
    });
    updateSubjectInfo();
}
subjectSelect === null || subjectSelect === void 0 ? void 0 : subjectSelect.addEventListener("change", updateSubjectInfo);
function updateQuizTimer() {
    if (!quizTimer)
        return;
    var min = Math.floor(timeLeft / 60);
    var sec = timeLeft % 60;
    quizTimer.textContent = String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
    if (timeLeft <= 0) {
        finishQuiz();
        return;
    }
    timeLeft--;
    saveActiveQuiz();
    quizTimerId = window.setTimeout(updateQuizTimer, 1000);
}
function renderQuestionNavigation() {
    if (!questionNavigation)
        return;
    questionNavigation.innerHTML = "";
    quizQuestions.forEach(function (_, index) {
        var dot = document.createElement("span");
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
    var question = quizQuestions[currentQuestionIndex];
    if (!question || !quizQuestionText || !answerOptions)
        return;
    quizQuestionText.textContent = question.text;
    if (quizProgressText) {
        quizProgressText.textContent = currentQuestionIndex + 1 + " / " + quizQuestions.length;
    }
    answerOptions.innerHTML = "";
    question.options.forEach(function (optText, index) {
        var label = document.createElement("label");
        label.classList.add("quiz-option-item");
        var radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "quiz-answer";
        radio.checked = answersByQuestion[currentQuestionIndex] === index;
        radio.addEventListener("change", function () {
            answersByQuestion[currentQuestionIndex] = index;
            saveActiveQuiz();
        });
        var span = document.createElement("span");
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
previousQuestionButton === null || previousQuestionButton === void 0 ? void 0 : previousQuestionButton.addEventListener("click", function () {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        saveActiveQuiz();
        renderCurrentQuestion();
    }
});
nextQuestionButton === null || nextQuestionButton === void 0 ? void 0 : nextQuestionButton.addEventListener("click", function () {
    if (currentQuestionIndex < quizQuestions.length - 1) {
        currentQuestionIndex++;
        saveActiveQuiz();
        renderCurrentQuestion();
    }
    else {
        finishQuiz();
    }
});
startTestButton === null || startTestButton === void 0 ? void 0 : startTestButton.addEventListener("click", function () {
    var userName = userNameInput.value.trim();
    if (!userName) {
        alert("Введите ваше имя!");
        return;
    }
    var subject = subjects.find(function (s) { return s.id === Number(subjectSelect.value); });
    if (!subject || subject.questions.length === 0)
        return;
    if (quizHeaderInfo) {
        quizHeaderInfo.textContent = userName + " \u00B7 " + subject.name;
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
    pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.add("hidden");
    registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.add("hidden");
    quizScreen === null || quizScreen === void 0 ? void 0 : quizScreen.classList.remove("hidden");
});
function finishQuiz() {
    if (quizQuestions.length === 0)
        return;
    clearTimeout(quizTimerId);
    clearActiveQuiz();
    var correctCount = 0;
    quizQuestions.forEach(function (q, i) {
        if (answersByQuestion[i] === q.correctIndex) {
            correctCount++;
        }
    });
    var total = quizQuestions.length;
    var percent = Math.round((correctCount / total) * 100);
    var isPassed = percent >= 60;
    if (resultHeader && quizHeaderInfo) {
        resultHeader.textContent = quizHeaderInfo.textContent;
    }
    if (resultPercent) {
        resultPercent.textContent = percent + "%";
        resultPercent.className = "res-percent " + (isPassed ? "passed" : "failed");
    }
    if (resultSummary) {
        var statusText = isPassed ? "тест сдан 🎉" : "тест не сдан";
        resultSummary.replaceChildren();
        resultSummary.append("Правильных ответов: ");
        var score = document.createElement("b");
        score.textContent = correctCount + " \u0438\u0437 " + total;
        resultSummary.append(score, " \u00B7 " + statusText);
    }
    var spentSec = Math.max(0, totalTime - timeLeft);
    var spentMin = Math.floor(spentSec / 60);
    var spentRemSec = spentSec % 60;
    if (resultTime) {
        resultTime.textContent = "\u0412\u0440\u0435\u043C\u044F: " + String(spentMin).padStart(2, "0") + ":" + String(spentRemSec).padStart(2, "0");
    }
    if (resultReviewList) {
        resultReviewList.innerHTML = "";
        quizQuestions.forEach(function (q, i) {
            var _a;
            var userIdx = answersByQuestion[i];
            var isRight = userIdx === q.correctIndex;
            var card = document.createElement("div");
            card.classList.add("review-item", isRight ? "correct" : "wrong");
            var title = document.createElement("div");
            title.classList.add("review-q-title");
            title.textContent = (isRight ? "✓" : "✗") + " " + (i + 1) + ". " + q.text;
            var userAnsText = userIdx !== null ? ((_a = q.options[userIdx]) !== null && _a !== void 0 ? _a : "нет ответа") : "нет ответа";
            var detail = document.createElement("div");
            detail.classList.add("review-detail");
            var userAnswer = document.createElement("span");
            userAnswer.textContent = "\u0412\u0430\u0448 \u043E\u0442\u0432\u0435\u0442: " + userAnsText;
            detail.append(userAnswer);
            if (!isRight) {
                var correctAnswer = document.createElement("div");
                correctAnswer.textContent = "\u041F\u0440\u0430\u0432\u0438\u043B\u044C\u043D\u044B\u0439: " + q.options[q.correctIndex];
                detail.append(correctAnswer);
            }
            card.append(title, detail);
            resultReviewList.append(card);
        });
    }
    quizScreen === null || quizScreen === void 0 ? void 0 : quizScreen.classList.add("hidden");
    resultScreen === null || resultScreen === void 0 ? void 0 : resultScreen.classList.remove("hidden");
}
backToTestsButton === null || backToTestsButton === void 0 ? void 0 : backToTestsButton.addEventListener("click", function () {
    resultScreen === null || resultScreen === void 0 ? void 0 : resultScreen.classList.add("hidden");
    pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.remove("hidden");
    registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.remove("hidden");
    renderSubjectOptions();
});
abortBtn === null || abortBtn === void 0 ? void 0 : abortBtn.addEventListener("click", function () {
    returnToManageAfterAbort = false;
    abortDialog === null || abortDialog === void 0 ? void 0 : abortDialog.showModal();
});
abortCancel === null || abortCancel === void 0 ? void 0 : abortCancel.addEventListener("click", function () {
    abortDialog === null || abortDialog === void 0 ? void 0 : abortDialog.close();
});
abortConfirm === null || abortConfirm === void 0 ? void 0 : abortConfirm.addEventListener("click", function () {
    abortDialog === null || abortDialog === void 0 ? void 0 : abortDialog.close();
    clearTimeout(quizTimerId);
    clearActiveQuiz();
    quizScreen === null || quizScreen === void 0 ? void 0 : quizScreen.classList.add("hidden");
    if (returnToManageAfterAbort) {
        returnToManageAfterAbort = false;
        manageTab === null || manageTab === void 0 ? void 0 : manageTab.classList.add("active");
        takeTestTab === null || takeTestTab === void 0 ? void 0 : takeTestTab.classList.remove("active");
        pageManage === null || pageManage === void 0 ? void 0 : pageManage.classList.remove("hidden");
        pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.add("hidden");
        registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.add("hidden");
    }
    else {
        pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.remove("hidden");
        registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.remove("hidden");
    }
});
manageTab === null || manageTab === void 0 ? void 0 : manageTab.addEventListener("click", function () {
    if (!(quizScreen === null || quizScreen === void 0 ? void 0 : quizScreen.classList.contains("hidden"))) {
        returnToManageAfterAbort = true;
        abortDialog === null || abortDialog === void 0 ? void 0 : abortDialog.showModal();
        return;
    }
    manageTab.classList.add("active");
    takeTestTab === null || takeTestTab === void 0 ? void 0 : takeTestTab.classList.remove("active");
    pageManage === null || pageManage === void 0 ? void 0 : pageManage.classList.remove("hidden");
    pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.add("hidden");
    registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.add("hidden");
    resultScreen === null || resultScreen === void 0 ? void 0 : resultScreen.classList.add("hidden");
});
takeTestTab === null || takeTestTab === void 0 ? void 0 : takeTestTab.addEventListener("click", function () {
    if (!(quizScreen === null || quizScreen === void 0 ? void 0 : quizScreen.classList.contains("hidden"))) {
        return;
    }
    takeTestTab.classList.add("active");
    manageTab === null || manageTab === void 0 ? void 0 : manageTab.classList.remove("active");
    pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.remove("hidden");
    pageManage === null || pageManage === void 0 ? void 0 : pageManage.classList.add("hidden");
    registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.remove("hidden");
    resultScreen === null || resultScreen === void 0 ? void 0 : resultScreen.classList.add("hidden");
    renderSubjectOptions();
});
function restoreActiveQuiz() {
    var raw = localStorage.getItem("active_quiz");
    if (!raw) {
        renderSubjectOptions();
        return;
    }
    var parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch (error) {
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
    var session = parsed;
    quizQuestions = session.questions;
    currentQuestionIndex = session.currentIndex;
    answersByQuestion = session.userAnswers;
    timeLeft = session.timeLeft;
    totalTime = session.totalTime;
    activeSubjectName = session.subjectName;
    userNameInput.value = session.userName;
    if (quizHeaderInfo) {
        quizHeaderInfo.textContent = session.userName + " \u00B7 " + session.subjectName;
    }
    takeTestTab === null || takeTestTab === void 0 ? void 0 : takeTestTab.classList.add("active");
    manageTab === null || manageTab === void 0 ? void 0 : manageTab.classList.remove("active");
    pageManage === null || pageManage === void 0 ? void 0 : pageManage.classList.add("hidden");
    pagePass === null || pagePass === void 0 ? void 0 : pagePass.classList.add("hidden");
    registrationSection === null || registrationSection === void 0 ? void 0 : registrationSection.classList.add("hidden");
    quizScreen === null || quizScreen === void 0 ? void 0 : quizScreen.classList.remove("hidden");
    renderCurrentQuestion();
    if (timeLeft === 0) {
        finishQuiz();
        return;
    }
    updateQuizTimer();
}
