(function () {
  const root = window.MVIUltra || {};
  const helpers = root.helpers;
  const storage = root.storage;
  const createSidebar = root.createSidebar;
  const createChat = root.createChat;
  const createInput = root.createInput;

  const MODELS = {
    llama: {
      id: "llama",
      label: "LLaMA 3 70B",
      mode: "Smart Mode",
      shortLabel: "Smart",
      description: "Large-context reasoning for strategy, analysis, and detailed responses.",
      latency: [1400, 2200]
    },
    mixtral: {
      id: "mixtral",
      label: "Mixtral 8x7B",
      mode: "Fast Mode",
      shortLabel: "Fast",
      description: "Quick, efficient responses when speed matters more than depth.",
      latency: [700, 1300]
    },
    deepseek: {
      id: "deepseek",
      label: "DeepSeek Coder",
      mode: "Code Mode",
      shortLabel: "Code",
      description: "Code-first generation for implementation, debugging, and structured outputs.",
      latency: [1100, 1700]
    },
    gemma: {
      id: "gemma",
      label: "Gemma 27B",
      mode: "Lite Mode",
      shortLabel: "Lite",
      description: "Lightweight answers for summaries, quick ideas, and low-friction tasks.",
      latency: [600, 1200]
    }
  };

  const DEFAULT_MODEL = "llama";
  const MAX_TITLE_LENGTH = 40;

  function createSession(modelId) {
    const now = new Date().toISOString();

    return {
      id: helpers.createId("chat"),
      title: "New conversation",
      snippet: "Start the conversation with a prompt.",
      model: modelId,
      messages: [],
      createdAt: now,
      updatedAt: now
    };
  }

  function sortChats(chats) {
    return chats.sort(function (left, right) {
      return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
    });
  }

  function buildState() {
    const selectedModel = storage.loadSelectedModel() || DEFAULT_MODEL;
    const savedChats = storage.loadChats();
    const chats = Array.isArray(savedChats) && savedChats.length ? savedChats : [createSession(selectedModel)];
    const savedActiveChatId = storage.loadActiveChatId();
    const activeChatExists = chats.some(function (chat) {
      return chat.id === savedActiveChatId;
    });

    return {
      chats: sortChats(chats),
      activeChatId: activeChatExists ? savedActiveChatId : chats[0].id,
      selectedModel: MODELS[selectedModel] ? selectedModel : DEFAULT_MODEL,
      isSending: false,
      pendingChatId: null,
      pendingModelId: null,
      sidebarCollapsed: storage.loadSidebarCollapsed(),
      sidebarOpen: false
    };
  }

  function createApp() {
    const state = buildState();

    const app = {
      models: MODELS,
      state: state,
      renderMarkdown: helpers.renderMarkdown,
      getActiveChat: getActiveChat,
      saveChat: saveChat,
      loadChat: loadChat,
      addMessage: addMessage,
      clearChat: clearChat,
      createNewChat: createNewChat,
      setActiveChat: setActiveChat,
      switchModel: switchModel,
      sendMessage: sendMessage,
      callAPI: callAPI,
      toggleSidebar: toggleSidebar,
      closeSidebar: closeSidebar,
      applySidebarState: applySidebarState
    };

    app.sidebar = createSidebar(app);
    app.chat = createChat(app);
    app.input = createInput(app);

    app.applySidebarState();
    app.loadChat();

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && app.state.sidebarOpen) {
        app.state.sidebarOpen = false;
        app.applySidebarState();
      }
    });

    window.MVIUltra.app = app;
    return app;
  }

  function getActiveChat() {
    return statefulFind(this.state.chats, this.state.activeChatId);
  }

  function saveChat() {
    sortChats(this.state.chats);
    storage.saveChats(this.state.chats);
    storage.saveActiveChatId(this.state.activeChatId);
    storage.saveSelectedModel(this.state.selectedModel);
    storage.saveSidebarCollapsed(this.state.sidebarCollapsed);
    this.sidebar.render();
  }

  function loadChat() {
    const activeChat = this.getActiveChat();

    if (!activeChat) {
      const freshChat = createSession(this.state.selectedModel);
      this.state.chats.unshift(freshChat);
      this.state.activeChatId = freshChat.id;
      this.saveChat();
      this.chat.render(freshChat, this.state.selectedModel);
      this.input.sync();
      return;
    }

    if (MODELS[activeChat.model]) {
      this.state.selectedModel = activeChat.model;
      storage.saveSelectedModel(activeChat.model);
    }

    this.chat.render(activeChat, this.state.selectedModel);

    if (this.state.pendingChatId === activeChat.id && MODELS[this.state.pendingModelId]) {
      this.chat.showTyping(MODELS[this.state.pendingModelId]);
    }

    this.sidebar.render();
    this.input.sync();
  }

  function addMessage(role, content, options) {
    const settings = options || {};
    const targetChatId = settings.chatId || this.state.activeChatId;
    const activeChat = statefulFind(this.state.chats, targetChatId);
    const targetModelId = settings.modelId || this.state.selectedModel;

    if (!activeChat) {
      return null;
    }

    const message = {
      id: helpers.createId("msg"),
      role: role,
      content: content,
      timestamp: new Date().toISOString()
    };

    activeChat.messages.push(message);
    activeChat.updatedAt = message.timestamp;
    activeChat.model = targetModelId;
    activeChat.snippet = helpers.truncateText(helpers.stripMarkdown(content), 92);

    if (role === "user" && activeChat.messages.filter(function (item) {
      return item.role === "user";
    }).length === 1) {
      activeChat.title = helpers.truncateText(helpers.stripMarkdown(content), MAX_TITLE_LENGTH);
    }

    this.saveChat();

    if (!settings.skipRender && targetChatId === this.state.activeChatId) {
      this.chat.appendMessage(message);
    }

    return message;
  }

  function createNewChat() {
    const freshChat = createSession(this.state.selectedModel);
    this.state.chats.unshift(freshChat);
    this.state.activeChatId = freshChat.id;
    this.saveChat();
    this.loadChat();
    this.input.focus();
    this.closeSidebar();
  }

  function clearChat() {
    const activeChat = this.getActiveChat();

    if (!activeChat) {
      return;
    }

    activeChat.messages = [];
    activeChat.title = "New conversation";
    activeChat.snippet = "Start the conversation with a prompt.";
    activeChat.updatedAt = new Date().toISOString();
    this.saveChat();
    this.loadChat();
    this.input.focus();
  }

  function setActiveChat(chatId) {
    if (!statefulFind(this.state.chats, chatId)) {
      return;
    }

    this.state.activeChatId = chatId;
    this.saveChat();
    this.loadChat();
    this.closeSidebar();
  }

  function switchModel(modelId) {
    if (!MODELS[modelId]) {
      return;
    }

    this.state.selectedModel = modelId;

    const activeChat = this.getActiveChat();

    if (activeChat) {
      activeChat.model = modelId;
      activeChat.updatedAt = new Date().toISOString();
    }

    this.saveChat();
    this.sidebar.render();
    this.input.sync();
  }

  async function sendMessage() {
    const prompt = this.input.getValue().trim();

    if (!prompt || this.state.isSending) {
      return;
    }

    const requestChatId = this.state.activeChatId;
    const selectedModel = this.state.selectedModel;
    this.state.isSending = true;
    this.state.pendingChatId = requestChatId;
    this.state.pendingModelId = selectedModel;
    this.input.sync();

    this.addMessage("user", prompt, {
      chatId: requestChatId,
      modelId: selectedModel
    });
    this.input.clear();
    this.chat.showTyping(MODELS[selectedModel]);

    try {
      const response = await this.callAPI(prompt, selectedModel);
      this.state.pendingChatId = null;
      this.state.pendingModelId = null;

      if (this.state.activeChatId === requestChatId) {
        this.chat.hideTyping();
      }

      this.addMessage("assistant", response, {
        chatId: requestChatId,
        modelId: selectedModel
      });
    } catch (error) {
      this.state.pendingChatId = null;
      this.state.pendingModelId = null;

      if (this.state.activeChatId === requestChatId) {
        this.chat.hideTyping();
      }

      this.addMessage(
        "assistant",
        "**Simulation notice:** the frontend route is prepared, but the mock backend returned an error. Replace `callAPI()` with your real vLLM request later.",
        {
          chatId: requestChatId,
          modelId: selectedModel
        }
      );
    } finally {
      this.state.isSending = false;
      this.input.sync();
      this.saveChat();
    }
  }

  function callAPI(prompt, modelId) {
    const model = MODELS[modelId] || MODELS[DEFAULT_MODEL];
    const latencyRange = model.latency;
    const latency = helpers.randomBetween(latencyRange[0], latencyRange[1]);

    return new Promise(function (resolve) {
      window.setTimeout(function () {
        resolve(buildMockResponse(prompt, modelId));
      }, latency);
    });
  }

  function buildMockResponse(prompt, modelId) {
    const cleanedPrompt = helpers.truncateText(helpers.stripMarkdown(prompt), 180);

    if (modelId === "mixtral") {
      return [
        "**Fast take:** here is the shortest useful answer for `" + cleanedPrompt + "`.",
        "",
        "- Primary direction: keep the scope tight and ship the smallest strong version first.",
        "- Immediate move: validate the UX flow, then connect the backend later.",
        "- Why this model: Mixtral is tuned here to respond quickly with lean output."
      ].join("\n");
    }

    if (modelId === "deepseek") {
      const language = guessCodeLanguage(prompt);
      const sample = buildCodeSnippet(prompt, language);

      return [
        "**Code mode response:** below is a practical starting point for `" + cleanedPrompt + "`.",
        "",
        "1. Define the interface between your frontend and the future backend.",
        "2. Keep the model name explicit in requests for clean routing.",
        "3. Return structured errors so the UI can degrade gracefully.",
        "",
        "```" + language,
        sample,
        "```",
        "",
        "- Ready next step: swap the simulated promise in `callAPI()` for a real POST request to a vLLM-compatible endpoint."
      ].join("\n");
    }

    if (modelId === "gemma") {
      return [
        "**Lite answer:** `" + cleanedPrompt + "` should stay simple and direct.",
        "",
        "- Keep the interface clean.",
        "- Reduce extra steps.",
        "- Favor short responses when speed and clarity matter."
      ].join("\n");
    }

    return [
      "**Strategic response:** here is the higher-depth take on `" + cleanedPrompt + "`.",
      "",
      "A production-quality AI surface should balance model choice, conversation memory, and clear user feedback. The frontend you are viewing is structured to make that handoff to a backend clean later.",
      "",
      "- Use model routing as a first-class concept in the UI and API payloads.",
      "- Keep chat sessions persistent so users can move between conversations without losing context.",
      "- Treat loading, markdown, and code display as core product experience, not afterthoughts.",
      "",
      "**Recommended next phase**",
      "",
      "1. Add a backend proxy that forwards prompts to your OpenAI-compatible vLLM endpoint.",
      "2. Stream tokens for better perceived latency.",
      "3. Add auth, rate limits, and workspace-aware conversation storage."
    ].join("\n");
  }

  function guessCodeLanguage(prompt) {
    const value = String(prompt || "").toLowerCase();

    if (value.indexOf("python") !== -1) {
      return "python";
    }

    if (value.indexOf("html") !== -1 || value.indexOf("css") !== -1) {
      return "html";
    }

    if (value.indexOf("sql") !== -1) {
      return "sql";
    }

    return "javascript";
  }

  function buildCodeSnippet(prompt, language) {
    const trimmedPrompt = helpers.truncateText(helpers.stripMarkdown(prompt), 90);

    if (language === "python") {
      return [
        "from typing import Dict",
        "",
        "def route_prompt(prompt: str, model: str) -> Dict[str, str]:",
        "    return {",
        "        \"prompt\": prompt,",
        "        \"model\": model,",
        "        \"message\": \"Prepared for a future vLLM backend\"",
        "    }",
        "",
        "result = route_prompt(\"" + trimmedPrompt + "\", \"deepseek-coder\")",
        "print(result)"
      ].join("\n");
    }

    if (language === "html") {
      return [
        "<section class=\"response-card\">",
        "  <h2>Mock route ready</h2>",
        "  <p>Prompt: " + trimmedPrompt + "</p>",
        "  <button type=\"button\">Connect backend later</button>",
        "</section>"
      ].join("\n");
    }

    if (language === "sql") {
      return [
        "SELECT chat_id, model_name, updated_at",
        "FROM conversations",
        "WHERE prompt_preview LIKE '%" + trimmedPrompt.replace(/'/g, "''") + "%'",
        "ORDER BY updated_at DESC;"
      ].join("\n");
    }

    return [
      "async function routePrompt(prompt, model) {",
      "  const payload = {",
      "    prompt,",
      "    model,",
      "    source: \"mvi-ultra-frontend\"",
      "  };",
      "",
      "  return {",
      "    ok: true,",
      "    payload,",
      "    note: \"Swap this mock for your real vLLM POST request.\"",
      "  };",
      "}",
      "",
      "routePrompt(\"" + trimmedPrompt.replace(/"/g, '\\"') + "\", \"deepseek-coder\");"
    ].join("\n");
  }

  function toggleSidebar() {
    if (window.innerWidth <= 960) {
      this.state.sidebarOpen = !this.state.sidebarOpen;
    } else {
      this.state.sidebarCollapsed = !this.state.sidebarCollapsed;
    }

    this.applySidebarState();
  }

  function closeSidebar() {
    if (window.innerWidth <= 960 && this.state.sidebarOpen) {
      this.state.sidebarOpen = false;
      this.applySidebarState();
    }
  }

  function applySidebarState() {
    document.body.classList.toggle("sidebar-collapsed", this.state.sidebarCollapsed && window.innerWidth > 960);
    document.body.classList.toggle("sidebar-open", this.state.sidebarOpen && window.innerWidth <= 960);
    storage.saveSidebarCollapsed(this.state.sidebarCollapsed);
  }

  function statefulFind(chats, id) {
    return chats.find(function (chat) {
      return chat.id === id;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    createApp();
  });
})();
