(function () {
  function createChat(app) {
    const elements = {
      container: document.getElementById("chatContainer")
    };

    let typingNode = null;

    elements.container.addEventListener("click", function (event) {
      const button = event.target.closest(".copy-button");

      if (!button) {
        return;
      }

      const block = button.closest(".message__code");
      const code = block ? block.querySelector("code") : null;

      if (!code) {
        return;
      }

      window.MVIUltra.helpers.copyText(code.textContent).then(function () {
        const originalText = button.textContent;
        button.textContent = "Copied";
        button.classList.add("is-copied");

        window.setTimeout(function () {
          button.textContent = originalText;
          button.classList.remove("is-copied");
        }, 1400);
      });
    });

    return {
      render: render,
      appendMessage: appendMessage,
      showTyping: showTyping,
      hideTyping: hideTyping,
      scrollToBottom: scrollToBottom
    };

    function render(chat) {
      if (!chat || !chat.messages.length) {
        elements.container.innerHTML = renderEmptyState();
        return;
      }

      elements.container.innerHTML = chat.messages.map(renderMessage).join("");
      scrollToBottom(false);
    }

    function appendMessage(message) {
      const emptyState = elements.container.querySelector(".empty-state");

      if (emptyState) {
        elements.container.innerHTML = "";
      }

      elements.container.insertAdjacentHTML("beforeend", renderMessage(message));
      scrollToBottom(true);
    }

    function showTyping(model) {
      hideTyping();

      typingNode = document.createElement("div");
      typingNode.className = "message-row message-row--assistant";
      typingNode.innerHTML = [
        "<div class=\"typing\">",
        "  <div class=\"typing__dots\">",
        "    <span></span>",
        "    <span></span>",
        "    <span></span>",
        "  </div>",
        "  <div class=\"typing__label\">AI is thinking... " + escapeHtml(model.label) + " is generating a response.</div>",
        "</div>"
      ].join("");

      const emptyState = elements.container.querySelector(".empty-state");

      if (emptyState) {
        elements.container.innerHTML = "";
      }

      elements.container.appendChild(typingNode);
      scrollToBottom(true);
    }

    function hideTyping() {
      if (typingNode && typingNode.parentNode) {
        typingNode.parentNode.removeChild(typingNode);
      }

      typingNode = null;
    }

    function scrollToBottom(smooth) {
      window.requestAnimationFrame(function () {
        elements.container.scrollTo({
          top: elements.container.scrollHeight,
          behavior: smooth ? "smooth" : "auto"
        });
      });
    }

    function renderMessage(message) {
      const roleClass = message.role === "user" ? "message-row--user" : "message-row--assistant";
      const messageClass = message.role === "user" ? "message--user" : "message--assistant";
      const label = message.role === "user" ? "You" : "MVI Ultra";
      const html = window.MVIUltra.helpers.renderMarkdown(message.content);

      return [
        "<div class=\"message-row " + roleClass + "\">",
        "  <article class=\"message " + messageClass + "\">",
        "    <div class=\"message__header\">",
        "      <span class=\"message__label\">" + label + "</span>",
        "      <span class=\"message__time\">" + escapeHtml(window.MVIUltra.helpers.formatClock(message.timestamp)) + "</span>",
        "    </div>",
        "    <div class=\"message__content\">" + html + "</div>",
        "  </article>",
        "</div>"
      ].join("");
    }

    function renderEmptyState() {
      return [
        "<section class=\"empty-state\">",
        "  <div class=\"empty-state__hero\">",
        "    <div class=\"panel__eyebrow\">MVI Ultra Workspace</div>",
        "    <h3>Premium multi-model AI chat, prepared for real production routing.</h3>",
        "    <p>Switch between LLaMA 3 70B, Mixtral, DeepSeek Coder, and Gemma. This static frontend already supports local persistence, markdown rendering, code copy, model switching, and a future-ready API seam.</p>",
        "  </div>",
        "  <div class=\"empty-state__grid\">",
        "    <div class=\"empty-state__card\">",
        "      <span>Smart</span>",
        "      <h3>LLaMA 3 70B</h3>",
        "      <p>Use for richer reasoning, roadmap planning, and higher-context product conversations.</p>",
        "    </div>",
        "    <div class=\"empty-state__card\">",
        "      <span>Fast</span>",
        "      <h3>Mixtral 8x7B</h3>",
        "      <p>Use when you want a quick answer, fast iteration loop, or lighter inference feel.</p>",
        "    </div>",
        "    <div class=\"empty-state__card\">",
        "      <span>Code</span>",
        "      <h3>DeepSeek Coder</h3>",
        "      <p>Use for code scaffolds, implementation ideas, and technical response formatting.</p>",
        "    </div>",
        "    <div class=\"empty-state__card\">",
        "      <span>Lite</span>",
        "      <h3>Gemma</h3>",
        "      <p>Use for short summaries, quick notes, and lightweight low-friction interaction.</p>",
        "    </div>",
        "  </div>",
        "</section>"
      ].join("");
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
  window.MVIUltra.createChat = createChat;
})();
