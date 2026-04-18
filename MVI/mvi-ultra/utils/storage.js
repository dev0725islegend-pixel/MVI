(function () {
  const KEYS = {
    chats: "mvi-ultra:chats",
    activeChatId: "mvi-ultra:active-chat-id",
    selectedModel: "mvi-ultra:selected-model",
    sidebarCollapsed: "mvi-ultra:sidebar-collapsed"
  };

  function read(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);

      if (raw === null) {
        return fallback;
      }

      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      return;
    }
  }

  const storage = {
    loadChats: function () {
      return read(KEYS.chats, []);
    },
    saveChats: function (chats) {
      write(KEYS.chats, chats);
    },
    loadActiveChatId: function () {
      return read(KEYS.activeChatId, null);
    },
    saveActiveChatId: function (chatId) {
      write(KEYS.activeChatId, chatId);
    },
    loadSelectedModel: function () {
      return read(KEYS.selectedModel, null);
    },
    saveSelectedModel: function (modelId) {
      write(KEYS.selectedModel, modelId);
    },
    loadSidebarCollapsed: function () {
      return Boolean(read(KEYS.sidebarCollapsed, false));
    },
    saveSidebarCollapsed: function (value) {
      write(KEYS.sidebarCollapsed, Boolean(value));
    }
  };

  window.MVIUltra = window.MVIUltra || {};
  window.MVIUltra.storage = storage;
})();
