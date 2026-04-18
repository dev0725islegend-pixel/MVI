(function () {
  function createSidebar(app) {
    const elements = {
      modelSelect: document.getElementById("modelSelect"),
      modelDetailsCard: document.getElementById("modelDetailsCard"),
      modelModePill: document.getElementById("modelModePill"),
      modelTitle: document.getElementById("modelTitle"),
      modelDescription: document.getElementById("modelDescription"),
      activeModelBadge: document.getElementById("activeModelBadge"),
      historyList: document.getElementById("historyList"),
      historyCount: document.getElementById("historyCount"),
      newChatButton: document.getElementById("newChatBtn"),
      clearChatButton: document.getElementById("clearChatBtn"),
      sidebarToggle: document.getElementById("sidebarToggle"),
      mobileSidebarToggle: document.getElementById("mobileSidebarToggle"),
      sidebarBackdrop: document.getElementById("sidebarBackdrop")
    };

    bindEvents();
    renderModelOptions();

    return {
      render: render
    };

    function bindEvents() {
      elements.modelSelect.addEventListener("change", function (event) {
        app.switchModel(event.target.value);
      });

      elements.newChatButton.addEventListener("click", function () {
        app.createNewChat();
      });

      elements.clearChatButton.addEventListener("click", function () {
        app.clearChat();
      });

      elements.sidebarToggle.addEventListener("click", function () {
        app.toggleSidebar();
      });

      elements.mobileSidebarToggle.addEventListener("click", function () {
        app.toggleSidebar();
      });

      elements.sidebarBackdrop.addEventListener("click", function () {
        app.closeSidebar();
      });

      elements.historyList.addEventListener("click", function (event) {
        const item = event.target.closest("[data-chat-id]");

        if (!item) {
          return;
        }

        app.setActiveChat(item.getAttribute("data-chat-id"));
      });
    }

    function renderModelOptions() {
      const options = Object.keys(app.models).map(function (modelId) {
        const model = app.models[modelId];
        return "<option value=\"" + model.id + "\">" + model.label + " (" + model.mode + ")</option>";
      });

      elements.modelSelect.innerHTML = options.join("");
    }

    function render() {
      const selectedModel = app.models[app.state.selectedModel];
      const activeChat = app.getActiveChat();

      if (selectedModel) {
        elements.modelSelect.value = selectedModel.id;
        elements.modelModePill.textContent = selectedModel.mode;
        elements.modelTitle.textContent = selectedModel.label;
        elements.modelDescription.textContent = selectedModel.description;
        elements.activeModelBadge.textContent = selectedModel.label + " | " + selectedModel.mode;
      }

      const chats = app.state.chats;
      elements.historyCount.textContent = String(chats.length);

      if (!chats.length) {
        elements.historyList.innerHTML = "<div class=\"history-empty\">No chats yet. Start a new conversation to populate your local workspace history.</div>";
        return;
      }

      elements.historyList.innerHTML = chats.map(function (chat) {
        const activeClass = activeChat && chat.id === activeChat.id ? " is-active" : "";
        const snippet = chat.snippet || "Continue the conversation.";
        const model = app.models[chat.model] || selectedModel;

        return [
          "<button type=\"button\" class=\"history-item" + activeClass + "\" data-chat-id=\"" + chat.id + "\">",
          "  <div class=\"history-item__header\">",
          "    <div class=\"history-item__title\">" + escapeHtml(chat.title) + "</div>",
          "    <div class=\"history-item__time\">" + escapeHtml(window.MVIUltra.helpers.formatRelativeTime(chat.updatedAt)) + "</div>",
          "  </div>",
          "  <div class=\"history-item__snippet\">" + escapeHtml(snippet) + "</div>",
          "  <div class=\"history-item__meta\">",
          "    <span class=\"history-item__badge\">" + escapeHtml(model.shortLabel) + "</span>",
          "    <span class=\"history-item__time\">" + escapeHtml(window.MVIUltra.helpers.formatClock(chat.updatedAt)) + "</span>",
          "  </div>",
          "</button>"
        ].join("");
      }).join("");
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  window.MVIUltra = window.MVIUltra || {};
  window.MVIUltra.createSidebar = createSidebar;
})();
