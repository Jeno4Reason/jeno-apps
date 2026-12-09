import {
  ASK_JENO_MAINTENANCE_MODE,
  ASK_JENO_MAINTENANCE_MESSAGE
} from "./maintenance-config.js";

(function () {
  "use strict";

  const form = document.querySelector("#question-form");
  const status = document.querySelector("#question-status");
  const submitButton = document.querySelector("#question-submit");
  const questionFields = document.querySelector("#question-fields");
  const maintenanceNotice = document.querySelector("#ask-maintenance-notice");
  const searchForm = document.querySelector("#public-search");
  const questionList = document.querySelector("#public-questions");
  const resultsStatus = document.querySelector("#public-results-status");
  const loadMoreButton = document.querySelector("#public-load-more");
  if (questionFields) questionFields.disabled = ASK_JENO_MAINTENANCE_MODE;
  if (maintenanceNotice) {
    maintenanceNotice.hidden = !ASK_JENO_MAINTENANCE_MODE;
    maintenanceNotice.textContent = ASK_JENO_MAINTENANCE_MODE ? ASK_JENO_MAINTENANCE_MESSAGE : "";
  }
  if (!form || !questionList || !searchForm) return;

  let page = 1;
  let hasMore = false;
  let entries = [];

  async function responseData(response) {
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("The Q&A service returned an unexpected response. Please try again later.");
    }
    if (!response.ok) {
      throw new Error(data && data.error ? data.error : "The request could not be completed.");
    }
    return data;
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
  }

  function createQuestionCard(entry) {
    const article = document.createElement("article");
    article.className = "qa-entry";

    const meta = document.createElement("div");
    meta.className = "qa-entry-meta";
    const category = document.createElement("span");
    category.className = "qa-category";
    category.textContent = entry.category;
    const date = document.createElement("time");
    date.className = "qa-date";
    date.dateTime = entry.publishedAt;
    date.textContent = formatDate(entry.publishedAt);
    meta.append(category, date);

    const questionHeading = document.createElement("h3");
    questionHeading.textContent = "Question";
    const question = document.createElement("p");
    question.className = "qa-entry-question";
    question.textContent = entry.question;

    const answer = document.createElement("div");
    answer.className = "qa-entry-answer";
    const answerLabel = document.createElement("p");
    answerLabel.className = "qa-answer-by";
    answerLabel.textContent = "Answered by Jeno";
    const answerText = document.createElement("p");
    answerText.className = "qa-entry-answer-text";
    answerText.textContent = entry.answer;
    answer.append(answerLabel, answerText);

    article.append(meta, questionHeading, question, answer);
    return article;
  }

  function renderEntries() {
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "qa-empty";
      empty.textContent = "No published answers match this search yet.";
      questionList.replaceChildren(empty);
      return;
    }
    questionList.replaceChildren(...entries.map(createQuestionCard));
  }

  async function loadQuestions(append) {
    const query = new URLSearchParams(new FormData(searchForm));
    query.set("page", String(append ? page + 1 : 1));
    questionList.setAttribute("aria-busy", "true");
    resultsStatus.textContent = "";
    if (!append) {
      entries = [];
      renderEntries();
    }
    loadMoreButton.hidden = true;
    try {
      const response = await fetch("/api/questions?" + query.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        credentials: "same-origin"
      });
      const data = await responseData(response);
      if (!Array.isArray(data.items)) throw new Error("Published answers could not be read.");
      entries = append ? entries.concat(data.items) : data.items;
      page = data.page;
      hasMore = Boolean(data.hasMore);
      renderEntries();
      loadMoreButton.hidden = !hasMore;
      resultsStatus.textContent = entries.length
        ? entries.length + (entries.length === 1 ? " published answer shown." : " published answers shown.")
        : "No published answers found.";
    } catch (error) {
      if (!append) {
        const failed = document.createElement("p");
        failed.className = "qa-inline-error";
        failed.textContent = error.message || "Published answers could not be loaded. Please try again.";
        questionList.replaceChildren(failed);
      }
      resultsStatus.textContent = append ? "More answers could not be loaded." : "";
    } finally {
      questionList.setAttribute("aria-busy", "false");
    }
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (ASK_JENO_MAINTENANCE_MODE) {
      status.textContent = ASK_JENO_MAINTENANCE_MESSAGE;
      return;
    }
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const submission = {
      name: data.get("name"),
      email: data.get("email"),
      category: data.get("category"),
      question: data.get("question"),
      website: data.get("website")
    };
    status.textContent = "Submitting your question…";
    submitButton.disabled = true;
    try {
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(submission)
      });
      const result = await responseData(response);
      if (result.ok !== true || typeof result.id !== "string") {
        throw new Error("The submission was not confirmed. Please try again.");
      }
      form.reset();
      status.textContent = "Your question was submitted. It will remain private unless Jeno chooses to publish an answer.";
    } catch (error) {
      status.textContent = error.message || "Your question could not be submitted. Please try again later.";
    } finally {
      submitButton.disabled = false;
    }
  });

  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    page = 1;
    loadQuestions(false);
  });
  loadMoreButton.addEventListener("click", function () {
    if (hasMore) loadQuestions(true);
  });

  loadQuestions(false);
})();
