(function () {
  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createId(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function truncateText(value, length) {
    const text = String(value || "").trim();

    if (text.length <= length) {
      return text || "Untitled";
    }

    return text.slice(0, length - 1).trim() + "...";
  }

  function formatClock(value) {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date(value));
  }

  function formatRelativeTime(value) {
    const now = Date.now();
    const then = new Date(value).getTime();
    const diffSeconds = Math.round((then - now) / 1000);
    const diffAbsolute = Math.abs(diffSeconds);

    if (diffAbsolute < 45) {
      return "just now";
    }

    if (diffAbsolute < 3600) {
      const minutes = Math.round(diffAbsolute / 60);
      return minutes + "m ago";
    }

    if (diffAbsolute < 86400) {
      const hours = Math.round(diffAbsolute / 3600);
      return hours + "h ago";
    }

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric"
    }).format(new Date(value));
  }

  function stripMarkdown(value) {
    return String(value || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/^\s*[-*+]\s+/gm, "")
      .replace(/^\s*\d+\.\s+/gm, "")
      .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function normalizeLanguage(language) {
    const value = String(language || "").trim().toLowerCase();
    const aliases = {
      js: "javascript",
      ts: "typescript",
      py: "python",
      shell: "bash",
      sh: "bash",
      yml: "yaml",
      md: "markdown",
      html: "html",
      css: "css",
      json: "json"
    };

    return aliases[value] || value || "text";
  }

  function createPlaceholderStore() {
    const items = [];

    return {
      add: function (value) {
        const key = "__TOKEN_" + items.length + "__";
        items.push(value);
        return key;
      },
      restore: function (text) {
        return text.replace(/__TOKEN_(\d+)__/g, function (_, index) {
          return items[Number(index)] || "";
        });
      }
    };
  }

  function highlightCode(code, language) {
    const normalized = normalizeLanguage(language);
    let highlighted = escapeHTML(code);
    const store = createPlaceholderStore();
    const keywordMap = {
      javascript: ["async", "await", "const", "let", "var", "function", "return", "if", "else", "try", "catch", "class", "new", "true", "false", "null"],
      typescript: ["async", "await", "const", "let", "var", "function", "return", "if", "else", "try", "catch", "class", "new", "true", "false", "null", "interface", "type", "extends"],
      python: ["def", "return", "if", "elif", "else", "for", "while", "in", "try", "except", "class", "from", "import", "True", "False", "None"],
      bash: ["if", "then", "fi", "for", "do", "done", "echo", "export", "function"],
      sql: ["select", "from", "where", "order", "by", "group", "insert", "into", "update", "delete", "join", "left", "right", "inner", "outer"],
      json: [],
      css: ["display", "position", "color", "background", "border", "padding", "margin", "grid", "flex"],
      html: []
    };

    if (normalized === "html" || normalized === "xml") {
      highlighted = highlighted.replace(/(&lt;!--[\s\S]*?--&gt;)/g, function (match) {
        return store.add("<span class=\"token comment\">" + match + "</span>");
      });

      highlighted = highlighted.replace(/(&lt;\/?)([a-zA-Z][\w:-]*)([\s\S]*?)(\/?&gt;)/g, function (_, open, tag, rest, close) {
        const attrs = rest.replace(/(\s+[^\s=]+)(=)(&quot;.*?&quot;|&#39;.*?&#39;)/g, function (match, name, equals, valuePart) {
          return "<span class=\"token attr\">" + name + "</span><span class=\"token operator\">" + equals + "</span><span class=\"token string\">" + valuePart + "</span>";
        });

        return open + "<span class=\"token tag\">" + tag + "</span>" + attrs + close;
      });

      return store.restore(highlighted);
    }

    const commentPatterns = {
      javascript: /(\/\/.*$|\/\*[\s\S]*?\*\/)/gm,
      typescript: /(\/\/.*$|\/\*[\s\S]*?\*\/)/gm,
      python: /(#.*$)/gm,
      bash: /(#.*$)/gm,
      sql: /(--.*$|\/\*[\s\S]*?\*\/)/gm,
      css: /(\/\*[\s\S]*?\*\/)/gm
    };

    const commentPattern = commentPatterns[normalized];

    if (commentPattern) {
      highlighted = highlighted.replace(commentPattern, function (match) {
        return store.add("<span class=\"token comment\">" + match + "</span>");
      });
    }

    highlighted = highlighted.replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|`(?:\\.|[^`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g, function (match) {
      return store.add("<span class=\"token string\">" + match + "</span>");
    });

    highlighted = highlighted.replace(/\b\d+(?:\.\d+)?\b/g, "<span class=\"token number\">$&</span>");

    const keywords = keywordMap[normalized] || [];

    if (keywords.length) {
      const keywordPattern = new RegExp("\\b(" + keywords.join("|") + ")\\b", normalized === "sql" ? "gi" : "g");
      highlighted = highlighted.replace(keywordPattern, "<span class=\"token keyword\">$1</span>");
    }

    highlighted = highlighted.replace(/\b([A-Za-z_$][\w$]*)(?=\()/g, "<span class=\"token function\">$1</span>");

    return store.restore(highlighted);
  }

  function renderInlineMarkdown(text) {
    const store = createPlaceholderStore();
    let output = String(text || "");

    output = output.replace(/`([^`]+)`/g, function (_, code) {
      return store.add("<code>" + escapeHTML(code) + "</code>");
    });

    output = escapeHTML(output);
    output = output.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    output = output.replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, "<a href=\"$2\" target=\"_blank\" rel=\"noreferrer\">$1</a>");
    output = output.replace(/\n/g, "<br>");

    return store.restore(output);
  }

  function renderCodeBlock(code, language) {
    const normalized = normalizeLanguage(language);
    const label = normalized === "text" ? "Plain text" : normalized;
    const highlighted = highlightCode(code, normalized);

    return [
      "<div class=\"message__code\">",
      "  <div class=\"message__codebar\">",
      "    <span>" + escapeHTML(label) + "</span>",
      "    <button class=\"copy-button\" type=\"button\">Copy</button>",
      "  </div>",
      "  <pre><code>" + highlighted + "</code></pre>",
      "</div>"
    ].join("");
  }

  function renderMarkdown(markdown) {
    const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
    const parts = [];
    let paragraphLines = [];
    let inCodeBlock = false;
    let codeLanguage = "";
    let codeLines = [];
    let listMode = null;

    function closeParagraph() {
      if (!paragraphLines.length) {
        return;
      }

      parts.push("<p>" + renderInlineMarkdown(paragraphLines.join("\n")) + "</p>");
      paragraphLines = [];
    }

    function closeList() {
      if (!listMode) {
        return;
      }

      parts.push("</" + listMode + ">");
      listMode = null;
    }

    lines.forEach(function (line) {
      const trimmed = line.trim();

      if (trimmed.indexOf("```") === 0) {
        if (!inCodeBlock) {
          closeParagraph();
          closeList();
          inCodeBlock = true;
          codeLanguage = trimmed.slice(3).trim();
          codeLines = [];
        } else {
          parts.push(renderCodeBlock(codeLines.join("\n"), codeLanguage));
          inCodeBlock = false;
          codeLanguage = "";
          codeLines = [];
        }

        return;
      }

      if (inCodeBlock) {
        codeLines.push(line);
        return;
      }

      if (!trimmed) {
        closeParagraph();
        closeList();
        return;
      }

      if (/^[-*+]\s+/.test(trimmed)) {
        closeParagraph();

        if (listMode !== "ul") {
          closeList();
          listMode = "ul";
          parts.push("<ul>");
        }

        parts.push("<li>" + renderInlineMarkdown(trimmed.replace(/^[-*+]\s+/, "")) + "</li>");
        return;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        closeParagraph();

        if (listMode !== "ol") {
          closeList();
          listMode = "ol";
          parts.push("<ol>");
        }

        parts.push("<li>" + renderInlineMarkdown(trimmed.replace(/^\d+\.\s+/, "")) + "</li>");
        return;
      }

      closeList();
      paragraphLines.push(line);
    });

    if (inCodeBlock) {
      parts.push(renderCodeBlock(codeLines.join("\n"), codeLanguage));
    }

    closeParagraph();
    closeList();

    return parts.join("");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise(function (resolve, reject) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.top = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();

      try {
        document.execCommand("copy");
        document.body.removeChild(textarea);
        resolve();
      } catch (error) {
        document.body.removeChild(textarea);
        reject(error);
      }
    });
  }

  window.MVIUltra = window.MVIUltra || {};
  window.MVIUltra.helpers = {
    escapeHTML: escapeHTML,
    createId: createId,
    truncateText: truncateText,
    stripMarkdown: stripMarkdown,
    formatClock: formatClock,
    formatRelativeTime: formatRelativeTime,
    renderMarkdown: renderMarkdown,
    randomBetween: randomBetween,
    copyText: copyText
  };
})();
