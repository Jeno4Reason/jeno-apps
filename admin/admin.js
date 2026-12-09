(function () {
  "use strict";

  const filterForm = document.querySelector("#admin-filters");
  const questionList = document.querySelector("#admin-question-list");
  const detailPanel = document.querySelector("#admin-question-detail");
  const statusMessage = document.querySelector("#admin-status");
  const previousButton = document.querySelector("#admin-previous");
  const nextButton = document.querySelector("#admin-next");
  const pageLabel = document.querySelector("#admin-page-label");
  if (!filterForm || !questionList || !detailPanel) return;

  const pageSize = 30;
  let page = 1;
  let hasMore = false;
  let selectedId = "";
  let items = [];

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  async function responseData(response) {
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(response.status === 401
        ? "Your owner session could not be verified. Sign in through Cloudflare Access and reload."
        : "The inbox returned an unexpected response.");
    }
    if (!response.ok) {
      throw new Error(data && data.error ? data.error : "The request could not be completed.");
    }
    return data;
  }

  function addText(parent, tagName, className, value) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value;
    parent.append(element);
    return element;
  }

  function renderList() {
    if (!items.length) {
      const row = document.createElement("li");
      row.className = "qa-empty";
      row.textContent = "No questions match this filter.";
      questionList.replaceChildren(row);
      return;
    }

    const rows = items.map((item) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.className = "qa-admin-item";
      button.type = "button";
      button.setAttribute("aria-current", item.id === selectedId ? "true" : "false");
      button.setAttribute("aria-label", item.category + " question from " + item.name + ", " + item.status);
      addText(button, "span", "qa-admin-item-top", item.category + " · " + item.status);
      addText(button, "span", "qa-admin-item-name", item.name);
      addText(button, "span", "qa-admin-item-email", item.email);
      addText(button, "time", "qa-admin-item-date", formatDate(item.created_at)).dateTime = item.created_at;
      button.addEventListener("click", function () {
        openQuestion(item.id);
      });
      row.append(button);
      return row;
    });
    questionList.replaceChildren(...rows);
  }

  async function loadList() {
    const params = new URLSearchParams(new FormData(filterForm));
    params.set("page", String(page));
    questionList.setAttribute("aria-busy", "true");
    statusMessage.textContent = "Loading questions…";
    try {
      const response = await fetch("/api/admin/questions?" + params.toString(), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        credentials: "same-origin"
      });
      const data = await responseData(response);
      if (!Array.isArray(data.items)) throw new Error("The inbox response is incomplete.");
      items = data.items;
      hasMore = Boolean(data.hasMore);
      if (selectedId && !items.some((item) => item.id === selectedId)) selectedId = "";
      renderList();
      pageLabel.textContent = "Page " + page;
      previousButton.disabled = page <= 1;
      nextButton.disabled = !hasMore;
      statusMessage.textContent = items.length
        ? items.length + (items.length === 1 ? " question on this page." : " questions on this page.")
        : "No questions match this filter.";
      if (!selectedId) renderEmptyDetail();
    } catch (error) {
      const row = document.createElement("li");
      row.className = "qa-inline-error";
      row.textContent = error.message || "The private inbox could not be loaded.";
      questionList.replaceChildren(row);
      statusMessage.textContent = "The private inbox could not be loaded.";
    } finally {
      questionList.setAttribute("aria-busy", "false");
    }
  }

  function renderEmptyDetail() {
    detailPanel.replaceChildren();
    addText(detailPanel, "h3", "", "Question details");
    addText(detailPanel, "p", "qa-empty", "Choose a submission to read and reply.");
  }

  function addActionButton(parent, text, action, className) {
    const button = document.createElement("button");
    button.className = className || "button button-secondary";
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", action);
    parent.append(button);
    return button;
  }

  function renderDetail(question) {
    detailPanel.replaceChildren();
    addText(detailPanel, "h3", "", "Question details");

    const meta = document.createElement("dl");
    meta.className = "qa-private-meta";
    [
      ["From", question.name],
      ["Private reply email", question.email],
      ["Category", question.category],
      ["Status", question.status],
      ["Submitted", formatDate(question.created_at)],
      ["Published", question.published_at ? formatDate(question.published_at) : "Not published"]
    ].forEach(([label, value]) => {
      const row = document.createElement("div");
      addText(row, "dt", "", label);
      addText(row, "dd", "", value);
      meta.append(row);
    });
    detailPanel.append(meta);

    addText(detailPanel, "h4", "qa-question-label", "Visitor question");
    addText(detailPanel, "p", "qa-private-question", question.question);

    const form = document.createElement("form");
    form.className = "qa-reply-form";
    form.id = "qa-reply-form";
    const label = document.createElement("label");
    label.htmlFor = "reply-text";
    label.textContent = "Your personal reply";
    const textarea = document.createElement("textarea");
    textarea.id = "reply-text";
    textarea.name = "answer";
    textarea.rows = 7;
    textarea.maxLength = 5000;
    textarea.value = question.answer_draft || question.public_answer || "";
    textarea.setAttribute("aria-describedby", "reply-guidance reply-error");
    textarea.addEventListener("input", function () {
      textarea.setCustomValidity("");
    });
    const help = document.createElement("small");
    help.id = "reply-guidance";
    help.textContent = question.status === "answered"
      ? "Edits stay as a draft until you publish them."
      : "This reply stays private until you choose Publish answer.";
    const error = document.createElement("small");
    error.id = "reply-error";
    error.className = "qa-inline-error";
    error.hidden = true;
    form.append(label, textarea, help, error);

    const actions = document.createElement("div");
    actions.className = "qa-admin-actions";
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      await performAction("save", textarea.value);
    });
    const save = document.createElement("button");
    save.className = "button button-secondary";
    save.type = "submit";
    save.textContent = "Save private draft";
    save.setAttribute("form", "qa-reply-form");
    actions.append(save);
    addActionButton(actions, "Publish answer", async function () {
      if (!textarea.value.trim()) {
        error.hidden = false;
        error.textContent = "Write a reply before publishing.";
        textarea.setCustomValidity(error.textContent);
        textarea.reportValidity();
        textarea.focus();
        return;
      }
      error.hidden = true;
      textarea.setCustomValidity("");
      if (!window.confirm("Publish this answer publicly as Jeno's reply?")) return;
      await performAction("publish", textarea.value);
    }, "button button-primary");
    if (question.status === "answered") {
      addActionButton(actions, "Keep question private", async function () {
        if (window.confirm("Hide this answer from the public Q&A and return the question to Pending?")) {
          await performAction("private");
        }
      });
    }
    if (question.status === "archived") {
      addActionButton(actions, "Restore to Pending", async function () {
        await performAction("restore");
      });
    } else {
      addActionButton(actions, "Archive", async function () {
        await performAction("archive");
      });
    }
    addActionButton(actions, "Delete permanently", async function () {
      if (window.confirm("Permanently delete this question and its private information?")) {
        await performAction("delete");
      }
    }, "button button-danger");

    form.append(actions);
    detailPanel.append(form);
  }

  async function openQuestion(id) {
    selectedId = id;
    renderList();
    statusMessage.textContent = "Loading question details…";
    try {
      const response = await fetch("/api/admin/questions/" + encodeURIComponent(id), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        credentials: "same-origin"
      });
      const question = await responseData(response);
      renderDetail(question);
      statusMessage.textContent = "Question details loaded privately.";
    } catch (error) {
      statusMessage.textContent = error.message || "Question details could not be loaded.";
    }
  }

  async function performAction(action, answer) {
    if (!selectedId) return;
    statusMessage.textContent = "Saving changes…";
    const isDelete = action === "delete";
    try {
      const response = await fetch("/api/admin/questions/" + encodeURIComponent(selectedId), {
        method: isDelete ? "DELETE" : "PATCH",
        headers: {
          Accept: "application/json",
          ...(isDelete ? {} : { "Content-Type": "application/json" })
        },
        credentials: "same-origin",
        ...(isDelete ? {} : { body: JSON.stringify({ action: action, answer: answer }) })
      });
      await responseData(response);
      if (isDelete) {
        selectedId = "";
        renderEmptyDetail();
      }
      statusMessage.textContent = action === "publish"
        ? "Answer published by Jeno."
        : action === "delete" ? "Question deleted." : "Changes saved.";
      await loadList();
      if (selectedId) await openQuestion(selectedId);
    } catch (error) {
      statusMessage.textContent = error.message || "Changes could not be saved.";
    }
  }

  filterForm.addEventListener("submit", function (event) {
    event.preventDefault();
    page = 1;
    selectedId = "";
    renderEmptyDetail();
    loadList();
  });
  previousButton.addEventListener("click", function () {
    if (page > 1) {
      page -= 1;
      selectedId = "";
      renderEmptyDetail();
      loadList();
    }
  });
  nextButton.addEventListener("click", function () {
    if (hasMore) {
      page += 1;
      selectedId = "";
      renderEmptyDetail();
      loadList();
    }
  });
  loadList();
})();
