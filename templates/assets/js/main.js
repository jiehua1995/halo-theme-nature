(function () {
  const doc = document;
  const body = doc.body;

  const splitLines = (value) =>
    String(value || "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

  const splitKeywords = (value) =>
    String(value || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  const setTheme = (mode) => {
    const resolved =
      mode === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : mode;
    body.setAttribute("data-theme", resolved);
  };

  const initTheme = () => {
    const stored = localStorage.getItem("halo-theme-nature-mode");
    const fallback = body.dataset.defaultMode || "system";
    setTheme(stored || fallback);
    const toggle = doc.querySelector("[data-toggle-mode]");
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      const next = body.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem("halo-theme-nature-mode", next);
      setTheme(next);
    });
  };

  const initProgress = () => {
    if (body.dataset.progressEnabled !== "true") return;
    const bar = doc.querySelector(".progress-bar");
    const article = doc.querySelector("[data-article-body]");
    if (!bar || !article) return;
    const update = () => {
      const rect = article.getBoundingClientRect();
      const total = Math.max(article.offsetHeight - window.innerHeight, 1);
      const current = Math.min(Math.max(-rect.top, 0), total);
      bar.style.width = `${(current / total) * 100}%`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  };

  const initReadingTime = () => {
    const article = doc.querySelector("[data-article-body]");
    const slot = doc.querySelector("[data-reading-time]");
    if (!article || !slot) return;
    const words = (article.textContent || "").trim().split(/\s+/).filter(Boolean).length;
    slot.textContent = `${Math.max(1, Math.round(words / 220))} min read`;
  };

  const initStructuredContent = () => {
    doc.querySelectorAll("[data-structured-lines]").forEach((node) => {
      const items = splitLines(node.dataset.raw);
      if (!items.length) return;
      const inline = node.dataset.mode === "inline";
      node.innerHTML = "";
      items.forEach((item) => {
        const el = doc.createElement(inline ? "span" : "p");
        el.textContent = item;
        node.appendChild(el);
      });
    });

    doc.querySelectorAll("[data-keywords]").forEach((node) => {
      const items = splitKeywords(node.dataset.raw);
      if (!items.length) return;
      node.innerHTML = "";
      items.forEach((item) => {
        const chip = doc.createElement("span");
        chip.className = "keyword-cloud__item";
        chip.textContent = item;
        node.appendChild(chip);
      });
    });

    doc.querySelectorAll("[data-reference-list]").forEach((node) => {
      const items = splitLines(node.dataset.raw);
      if (!items.length) return;
      node.innerHTML = "";
      items.forEach((item, index) => {
        const li = doc.createElement("li");
        li.id = `ref-${index + 1}`;
        li.textContent = item;
        node.appendChild(li);
      });
    });
  };

  const initTOC = () => {
    const article = doc.querySelector("[data-article-body]");
    const toc = doc.querySelector("[data-toc]");
    if (!article || !toc) return;
    const headings = [...article.querySelectorAll("h2, h3, h4")];
    if (!headings.length) {
      toc.innerHTML = "<p>No sections</p>";
      return;
    }

    const links = headings.map((heading, index) => {
      if (!heading.id) heading.id = `section-${index + 1}`;
      const link = doc.createElement("a");
      link.href = `#${heading.id}`;
      link.dataset.level = heading.tagName.toLowerCase();
      link.textContent = heading.textContent || `Section ${index + 1}`;
      toc.appendChild(link);
      return link;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => link.classList.toggle("is-current", link.getAttribute("href") === `#${entry.target.id}`));
        });
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0.1 }
    );

    headings.forEach((heading) => observer.observe(heading));
  };

  const debounce = (fn, delay) => {
    let timer = 0;
    return (...args) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fn(...args), delay);
    };
  };

  const normalizeSearchItems = (payload) => {
    const list =
      payload?.items ||
      payload?.data?.items ||
      payload?.data ||
      payload?.content ||
      payload?.hits ||
      payload ||
      [];
    if (!Array.isArray(list)) return [];
    return list.map((item) => ({
      title:
        item?.title ||
        item?.spec?.title ||
        item?.post?.spec?.title ||
        item?.name ||
        "Untitled",
      excerpt:
        item?.excerpt ||
        item?.summary ||
        item?.content ||
        item?.post?.status?.excerpt ||
        item?.status?.excerpt ||
        "",
      link:
        item?.permalink ||
        item?.url ||
        item?.post?.status?.permalink ||
        item?.status?.permalink ||
        item?.link ||
        "#",
    }));
  };

  const renderSearchResults = (target, items) => {
    target.innerHTML = "";
    if (!items.length) {
      target.innerHTML = '<article class="search-result"><p class="search-result__excerpt">No matching articles found.</p></article>';
      return;
    }
    items.slice(0, 8).forEach((item) => {
      const article = doc.createElement("article");
      article.className = "search-result";
      article.innerHTML = `
        <h3 class="search-result__title"><a href="${item.link}">${item.title}</a></h3>
        <p class="search-result__excerpt">${item.excerpt || ""}</p>
      `;
      target.appendChild(article);
    });
  };

  const initSearchOverlay = () => {
    const modal = doc.querySelector("[data-search-modal]");
    if (!modal) return;
    const openers = doc.querySelectorAll("[data-open-search]");
    const closers = modal.querySelectorAll("[data-close-search]");
    const input = modal.querySelector("[data-search-input]");
    const status = modal.querySelector("[data-search-status]");
    const results = modal.querySelector("[data-search-results]");
    const localItems = [...modal.querySelectorAll("[data-local-search-item]")].map((item) => ({
      title: item.dataset.title || "",
      excerpt: item.dataset.summary || "",
      link: item.dataset.link || "#",
      authors: item.dataset.authors || "",
      keywords: item.dataset.keywords || "",
    }));

    const endpoints = [
      modal.dataset.searchEndpoint,
      "/apis/api.halo.run/v1alpha1/indices/post",
      "/apis/api.halo.run/v1alpha1/indices/posts",
      "/apis/api.plugin.search.halo.run/v1alpha1/search/posts",
    ].filter(Boolean);

    const open = () => {
      const opener = [...openers].find((item) => item.dataset.searchWidget === "true");
      if (opener && window.SearchWidget && typeof window.SearchWidget.open === "function") {
        window.SearchWidget.open();
        return;
      }
      modal.hidden = false;
      window.setTimeout(() => input?.focus(), 20);
    };
    const close = () => {
      modal.hidden = true;
    };

    openers.forEach((button) => button.addEventListener("click", open));
    closers.forEach((button) => button.addEventListener("click", close));
    modal.addEventListener("click", (event) => {
      if (event.target === modal) close();
    });
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) close();
    });

    const localSearch = (query) =>
      localItems.filter((item) => {
        const haystack = [item.title, item.excerpt, item.authors, item.keywords].join(" ").toLowerCase();
        return haystack.includes(query);
      });

    const requestSearch = async (query) => {
      for (const endpoint of endpoints) {
        try {
          const url = new URL(endpoint, window.location.origin);
          url.searchParams.set("keyword", query);
          let response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
          if (!response.ok) {
            url.searchParams.delete("keyword");
            url.searchParams.set("q", query);
            response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
          }
          if (!response.ok) continue;
          const data = await response.json();
          const normalized = normalizeSearchItems(data).filter((item) => item.title || item.excerpt);
          if (normalized.length) return normalized;
        } catch (error) {
          continue;
        }
      }
      return localSearch(query).map((item) => ({
        title: item.title,
        excerpt: item.excerpt,
        link: item.link,
      }));
    };

    const run = debounce(async () => {
      const query = (input?.value || "").trim().toLowerCase();
      if (!query) {
        status.textContent = "Type to search the archive.";
        results.innerHTML = "";
        return;
      }
      status.textContent = "Searching…";
      const items = await requestSearch(query);
      status.textContent = `${items.length} result${items.length === 1 ? "" : "s"}`;
      renderSearchResults(results, items);
    }, 180);

    input?.addEventListener("input", run);
  };

  const initCopyInformation = () => {
    const button = doc.querySelector("[data-copy-information]");
    if (!button) return;
    button.addEventListener("click", async () => {
      const authorValue = splitLines(button.dataset.authors).join(", ") || "Author";
      const citation = `${authorValue} (${button.dataset.year}). ${button.dataset.title}. ${button.dataset.site}. ${button.dataset.url}`;
      try {
        await navigator.clipboard.writeText(citation);
        button.textContent = "Copied";
        window.setTimeout(() => {
          button.textContent = "Copy Information";
        }, 1500);
      } catch (error) {
        button.textContent = "Copy failed";
      }
    });
  };

  const initShareModal = () => {
    const modal = doc.querySelector("[data-share-modal]");
    const opener = doc.querySelector("[data-open-share]");
    const grid = doc.querySelector("[data-share-grid]");
    if (!modal || !opener || !grid) return;

    const close = () => {
      modal.hidden = true;
    };

    const render = () => {
      const title = encodeURIComponent(opener.dataset.title || document.title);
      const url = encodeURIComponent(opener.dataset.url || window.location.href);
      const rawUrl = opener.dataset.url || window.location.href;
      const items = [
        { name: "Twitter", href: `https://twitter.com/intent/tweet?text=${title}&url=${url}`, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 5.8c-.7.3-1.5.6-2.3.7.8-.5 1.4-1.2 1.7-2.1-.8.5-1.6.8-2.5 1A3.8 3.8 0 0 0 12.3 8c0 .3 0 .6.1.8A10.7 10.7 0 0 1 4.6 4.8a3.8 3.8 0 0 0 1.2 5.1c-.6 0-1.1-.2-1.6-.4 0 1.8 1.3 3.4 3.1 3.7-.3.1-.7.1-1 .1-.2 0-.5 0-.7-.1.5 1.5 2 2.6 3.7 2.7A7.7 7.7 0 0 1 3 17.5a10.9 10.9 0 0 0 5.9 1.7c7 0 10.9-5.8 10.9-10.9v-.5c.8-.5 1.5-1.2 2.2-2Z"></path></svg>' },
        { name: "LinkedIn", href: `https://www.linkedin.com/shareArticle?mini=true&url=${url}&title=${title}`, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9v8"></path><path d="M7 5h.01"></path><path d="M11 9v8"></path><path d="M11 12.5c0-2 1.2-3.5 3.2-3.5 1.8 0 2.8 1.2 2.8 3.4V17"></path><path d="M17 17v-4.3"></path></svg>' },
        { name: "Reddit", href: `https://www.reddit.com/submit?url=${url}&title=${title}`, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="5.5"></circle><circle cx="9.5" cy="12.5" r=".8"></circle><circle cx="14.5" cy="12.5" r=".8"></circle><path d="M9.2 15.2c1.4 1 4.2 1 5.6 0"></path><path d="M13.3 7.8l1-3.3 2.4.6"></path><circle cx="17.7" cy="6.1" r="1.1"></circle><circle cx="6.2" cy="11" r="1.1"></circle><circle cx="17.8" cy="11" r="1.1"></circle></svg>' },
        { name: "Hacker News", href: `https://news.ycombinator.com/submitlink?u=${url}&t=${title}`, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l5 8"></path><path d="M17 5l-5 8"></path><path d="M12 13v6"></path></svg>' },
        { name: "Telegram", href: `https://t.me/share/url?url=${url}&text=${title}`, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4L3 11l6 2 2 6 10-15Z"></path><path d="M9 13l3-3"></path></svg>' },
        { name: "Email", href: `mailto:?subject=${title}&body=${url}`, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M4 7l8 6 8-6"></path></svg>' },
      ];

      grid.innerHTML = "";
      items.forEach((item) => {
        const link = doc.createElement("a");
        link.className = "share-card";
        link.href = item.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.innerHTML = `<span class="share-card__top"><span class="share-card__icon">${item.icon}</span><strong>${item.name}</strong></span><span>${item.name}</span>`;
        grid.appendChild(link);
      });

      const copy = doc.createElement("button");
      copy.type = "button";
      copy.className = "share-card";
      copy.innerHTML = '<span class="share-card__top"><span class="share-card__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="10" height="10" rx="2"></rect><rect x="5" y="5" width="10" height="10" rx="2"></rect></svg></span><strong>Copy link</strong></span><span>Copy the article URL</span>';
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(rawUrl);
          copy.querySelector("span").textContent = "Copied";
        } catch (error) {
          copy.querySelector("span").textContent = "Copy failed";
        }
      });
      grid.appendChild(copy);
    };

    opener.addEventListener("click", () => {
      render();
      modal.hidden = false;
    });
    modal.querySelectorAll("[data-close-share]").forEach((button) => button.addEventListener("click", close));
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) close();
    });
  };

  const initFigureZoom = () => {
    doc.querySelectorAll("[data-zoomable], .article-body img").forEach((image) => {
      image.addEventListener("click", () => {
        const overlay = doc.createElement("div");
        overlay.className = "lightbox";
        overlay.innerHTML = `<img src="${image.getAttribute("src")}" alt="${image.getAttribute("alt") || ""}">`;
        overlay.addEventListener("click", () => overlay.remove());
        doc.body.appendChild(overlay);
      });
    });
  };

  const initCodeBlocks = () => {
    const highlight = (text, language) => {
      const escapeHtml = (value) =>
        value
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

      let html = escapeHtml(text);
      html = html.replace(/(\/\/.*$|#.*$)/gm, '<span class="token comment">$1</span>');
      html = html.replace(/(\"(?:\\.|[^\"])*\"|\'(?:\\.|[^\'])*\')/g, '<span class="token string">$1</span>');
      html = html.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="token number">$1</span>');

      const keywordSets = {
        javascript: /\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|class|new|try|catch|throw)\b/g,
        typescript: /\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|class|new|try|catch|throw|interface|type|implements)\b/g,
        json: /\b(true|false|null)\b/g,
        html: /\b(html|head|body|div|span|section|article|main|header|footer|script|style)\b/g,
        css: /\b(display|grid|flex|color|background|padding|margin|border|position|width|height|font-family)\b/g,
        bash: /\b(if|then|fi|for|do|done|echo|export|cd|ls|cat)\b/g,
      };

      const resolved = keywordSets[language] || keywordSets.javascript;
      html = html.replace(resolved, '<span class="token keyword">$1</span>');
      return html;
    };

    doc.querySelectorAll(".article-body pre").forEach((pre) => {
      const code = pre.querySelector("code");
      const className = code?.className || "";
      const language = (className.match(/language-([a-z0-9]+)/i) || [])[1]?.toLowerCase() || "javascript";
      if (code) {
        code.innerHTML = highlight(code.textContent || "", language);
      }
      const wrapper = doc.createElement("div");
      wrapper.className = "code-toolbar";
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      const button = doc.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.textContent = "Copy";
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText((code || pre).textContent || "");
          button.textContent = "Copied";
          window.setTimeout(() => {
            button.textContent = "Copy";
          }, 1200);
        } catch (error) {
          button.textContent = "Failed";
        }
      });
      wrapper.appendChild(button);
    });
  };

  const initReferenceHints = () => {
    doc.querySelectorAll('a[href^="#ref-"]').forEach((anchor) => {
      const target = doc.querySelector(anchor.getAttribute("href"));
      if (target) anchor.title = target.textContent || "";
    });
  };

  const initQuote = async () => {
    const text = doc.querySelector("[data-hitokoto-text]");
    const source = doc.querySelector("[data-hitokoto-source]");
    if (!text || !source) return;
    const endpoint = body.dataset.quoteEndpoint || "https://v1.hitokoto.cn/";
    try {
      const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
      const data = await response.json();
      text.textContent = `"${data.hitokoto || data.text || "Knowledge grows through iteration."}"`;
      source.textContent = `— ${data.from || data.from_who || "Unknown"}`;
    } catch (error) {
      text.textContent = '"Knowledge grows through iteration."';
      source.textContent = "— halo-theme-nature";
    }
  };

  const normalizeLinks = (payload) => {
    const list = payload?.items || payload?.data?.items || payload?.data || payload || [];
    if (!Array.isArray(list)) return [];
    return list.map((item) => ({
      name: item?.name || item?.displayName || item?.spec?.displayName || item?.spec?.name || "Untitled",
      description: item?.description || item?.spec?.description || item?.status?.description || "",
      url: item?.url || item?.spec?.url || item?.spec?.link || item?.status?.url || "#",
      logo: item?.logo || item?.spec?.logo || item?.spec?.icon || item?.status?.logo || "",
    }));
  };

  const initFriends = async () => {
    const container = doc.querySelector("[data-friends-grid]");
    if (!container) return;
    const endpoints = [
      container.dataset.linksEndpoint,
      "/apis/api.plugin.halo.run/v1alpha1/plugins/PluginLinks/links",
      "/apis/api.plugin.links.halo.run/v1alpha1/links",
    ].filter(Boolean);

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
        if (!response.ok) continue;
        const data = await response.json();
        const links = normalizeLinks(data);
        if (!links.length) continue;
        container.innerHTML = "";
        links.forEach((item) => {
          const card = doc.createElement("a");
          card.className = "friend-card";
          card.href = item.url;
          card.target = "_blank";
          card.rel = "noopener noreferrer";
          card.innerHTML = `
            <div class="friend-card__header">
              <span class="friend-card__logo">${item.logo ? `<img src="${item.logo}" alt="${item.name}">` : ""}</span>
              <div>
                <h3 class="friend-card__title">${item.name}</h3>
                <p class="friend-card__desc">${item.url}</p>
              </div>
            </div>
            <p class="friend-card__desc">${item.description || ""}</p>
          `;
          container.appendChild(card);
        });
        return;
      } catch (error) {
        continue;
      }
    }

    container.innerHTML = '<article class="friend-card friend-card--placeholder"><p>Unable to load links from the Halo Links plugin API.</p></article>';
  };

  const initTagCloud = () => {
    const items = [...doc.querySelectorAll(".tag-cloud__item[data-count]")];
    if (!items.length) return;
    const counts = items.map((item) => Number(item.dataset.count || 1));
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    items.forEach((item) => {
      const count = Number(item.dataset.count || 1);
      const ratio = max === min ? 0.5 : (count - min) / (max - min);
      item.style.fontSize = `${1 + ratio * 1.2}rem`;
      item.style.opacity = `${0.72 + ratio * 0.28}`;
    });
  };

  doc.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initProgress();
    initReadingTime();
    initStructuredContent();
    initTOC();
    initSearchOverlay();
    initCopyInformation();
    initShareModal();
    initFigureZoom();
    initCodeBlocks();
    initReferenceHints();
    initQuote();
    initFriends();
    initTagCloud();
  });
})();
