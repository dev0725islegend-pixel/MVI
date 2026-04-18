(function () {
  function createInput(app) {
    const elements = {
      form: document.getElementById("chatForm"),
      input: document.getElementById("promptInput"),
      sendButton: document.getElementById("sendButton"),
      hint: document.getElementById("composerHint")
    };

    bindEvents();
    sync();
    autoResize();

    return {
      getValue: getValue,
      clear: clear,
      sync: sync,
      focus: focus
    };

    function bindEvents() {
      elements.input.addEventListener("input", function () {
        autoResize();
        sync();
      });

      elements.input.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          app.sendMessage();
        }
      });

      elements.form.addEventListener("submit", function (event) {
        event.preventDefault();
        app.sendMessage();
      });
    }

    function getValue() {
      return elements.input.value;
    }

    function clear() {
      elements.input.value = "";
      autoResize();
      sync();
    }

    function sync() {
      const hasValue = elements.input.value.trim().length > 0;
      const isDisabled = app.state.isSending || !hasValue;
      const model = app.models[app.state.selectedModel];

      elements.sendButton.disabled = isDisabled;
      elements.input.placeholder = app.state.isSending ? "Waiting for simulated response..." : "Message " + model.label + "...";
      elements.hint.textContent = "Routing to " + model.label + " in " + model.mode + ".";
    }

    function focus() {
      elements.input.focus();
    }

    function autoResize() {
      elements.input.style.height = "auto";
      elements.input.style.height = Math.min(elements.input.scrollHeight, 220) + "px";
    }
  }

  window.MVIUltra = window.MVIUltra || {};
  window.MVIUltra.createInput = createInput;
})();
