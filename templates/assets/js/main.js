;(function () {
  const doc = document;
  const body = doc.body;
  const themeConfig = window.HaloThemeNature || {};
  const locale = themeConfig.locale || doc.documentElement.lang || "en-US";
  const timeZone = themeConfig.timeZone || undefined;
  const defaultDateStyle = themeConfig.dateStyle || "long";
  const ui = Object.assign(
    {
      readingTime: "{minutes} min read",
      noSections: "No sections",
      searchPrompt: "Type to search the archive.",
      searching: "Searching…",
      searchResultCount: "{count} results",
      searchNoResults: "No matching articles found.",
      searchIndexedCount: "{count} articles indexed",
      searchMatchCount: "{count} matching articles",
      copyInformation: "Copy Information",
      copied: "Copied",
      copyFailed: "Copy failed",
      copy: "Copy",
      failed: "Failed",
      copyLink: "Copy link",
      copyArticleUrl: "Copy the article URL",
      loadingLinks: "Loading links…",
      unableLoadLinks: "Unable to load links from the Halo Links plugin API.",
      quoteFallback: "Knowledge grows through iteration.",
      quoteSourceFallback: "halo-theme-nature",
      unknownSource: "Unknown source",
    },
    themeConfig.ui || {}
  );

  const splitLines = (value) =>
    String(value || "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

  const splitKeywords = (value) =>
    String(value || "")
      .split(/[，,]/)
      .map((item) => item.trim())
      .filter(Boolean);

  const normalizeText = (value) => String(value || "").normalize("NFKC").toLocaleLowerCase(locale);

  const formatMessage = (template, values) =>
    String(template || "").replace(/\{(\w+)\}/g, (_, key) => (key in values ? values[key] : ""));

  const formatNumber = (value) => new Intl.NumberFormat(locale).format(Number(value || 0));

  const resolveDateOptions = (formatName) => {
    if (formatName === "month") {
      return { month: defaultDateStyle === "short" ? "short" : "long" };
    }
    if (formatName === "short-date" || defaultDateStyle === "short") {
      return { year: "numeric", month: "2-digit", day: "2-digit" };
    }
    if (formatName === "medium-date" || defaultDateStyle === "medium") {
      return { year: "numeric", month: "short", day: "numeric" };
    }
    return { year: "numeric", month: "long", day: "numeric" };
  };

  const formatDate = (value, formatName = "long-date") => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat(
        locale,
        Object.assign({}, resolveDateOptions(formatName), timeZone ? { timeZone } : {})
      ).format(date);
    } catch (error) {
      return new Intl.DateTimeFormat(locale, resolveDateOptions(formatName)).format(date);
    }
  };

  const writeClipboard = async (value) => {
    const text = String(value || "");
    if (!text) throw new Error("empty");
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = doc.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "readonly");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    doc.body.appendChild(textarea);
    textarea.select();
    const success = doc.execCommand("copy");
    textarea.remove();
    if (!success) throw new Error("copy_failed");
  };

  const getEditorialFallback = () => {
    const zhQuotes = [
      "写作让零散观察拥有了可以反复抵达的形状。",
      "归档不是终点，而是下一次阅读的起点。",
      "一篇文章的节奏，往往来自作者如何分配注意力。",
      "真正稳定的表达，通常经过了比发布更多次的删改。",
      "当问题被说清楚，文字才开始产生方向。",
    ];
    const enQuotes = [
      "The archive is not a shelf but a conversation that keeps moving.",
      "Good writing clarifies what attention was trying to say.",
      "Notes become essays when observation learns its rhythm.",
      "Every revision is a closer measurement of intent.",
      "Research changes shape when it meets a patient sentence.",
    ];
    const source = ui.quoteSourceFallback;
    const pool = locale.startsWith("zh") ? zhQuotes : enQuotes;
    const today = new Date();
    const index = (today.getFullYear() * 372 + (today.getMonth() + 1) * 31 + today.getDate()) % pool.length;
    return {
      text: pool[index] || ui.quoteFallback,
      source,
    };
  };

  const initLocalizedTimes = () => {
    doc.querySelectorAll("time[data-format]").forEach((node) => {
      const formatted = formatDate(node.getAttribute("datetime") || node.dataset.value || node.textContent, node.dataset.format || "long-date");
      if (formatted) node.textContent = formatted;
    });
  };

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
    slot.textContent = formatMessage(ui.readingTime, { minutes: formatNumber(Math.max(1, Math.round(words / 220))) });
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
      toc.innerHTML = "";
      const empty = doc.createElement("p");
      empty.textContent = ui.noSections;
      toc.appendChild(empty);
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
      authors: item?.authors || item?.post?.authors || "",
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
      const article = doc.createElement("article");
      article.className = "search-result";
      const excerpt = doc.createElement("p");
      excerpt.className = "search-result__excerpt";
      excerpt.textContent = ui.searchNoResults;
      article.appendChild(excerpt);
      target.appendChild(article);
      return;
    }
    items.slice(0, 8).forEach((item) => {
      const article = doc.createElement("article");
      article.className = "search-result";
      const title = doc.createElement("h3");
      title.className = "search-result__title";
      const link = doc.createElement("a");
      link.href = item.link;
      link.textContent = item.title;
      title.appendChild(link);
      const excerpt = doc.createElement("p");
      excerpt.className = "search-result__excerpt";
      excerpt.textContent = item.excerpt || "";
      article.appendChild(title);
      article.appendChild(excerpt);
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
        const haystack = normalizeText([item.title, item.excerpt, item.authors, item.keywords].join(" "));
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
      const query = normalizeText((input?.value || "").trim());
      if (!query) {
        status.textContent = ui.searchPrompt;
        results.innerHTML = "";
        return;
      }
      status.textContent = ui.searching;
      const items = await requestSearch(query);
      status.textContent = formatMessage(ui.searchResultCount, { count: formatNumber(items.length) });
      renderSearchResults(results, items);
    }, 180);

    input?.addEventListener("input", run);
  };

  const initCopyInformation = () => {
    const button = doc.querySelector("[data-copy-information]");
    if (!button) return;
    const label = button.querySelector("[data-tool-label]") || button;
    button.addEventListener("click", async () => {
      const authorValue = splitLines(button.dataset.authors).join(locale.startsWith("zh") ? "、" : ", ") || button.dataset.site || "Author";
      const publishedDate = formatDate(button.dataset.date, "long-date") || button.dataset.date || "";
      const accessDate = formatDate(new Date().toISOString(), "long-date");
      const citation = locale.startsWith("zh")
        ? `${authorValue}．《${button.dataset.title}》[EB/OL]．${button.dataset.site}，${publishedDate}［引用日期：${accessDate}］．${button.dataset.url}`
        : `${authorValue}. "${button.dataset.title}." ${button.dataset.site}, ${publishedDate}. ${button.dataset.url}`;
      try {
        await writeClipboard(citation);
        label.textContent = ui.copied;
        window.setTimeout(() => {
          label.textContent = ui.copyInformation;
        }, 1500);
      } catch (error) {
        label.textContent = ui.copyFailed;
      }
    });
  };

  const initCopyTextButtons = () => {
    doc.querySelectorAll("[data-copy-text]").forEach((button) => {
      const label = button.querySelector("span:last-child") || button;
      const defaultLabel = button.dataset.copyLabel || label.textContent;
      button.addEventListener("click", async () => {
        try {
          await writeClipboard(button.dataset.copyText || "");
          label.textContent = ui.copied;
          window.setTimeout(() => {
            label.textContent = defaultLabel;
          }, 1500);
        } catch (error) {
          label.textContent = ui.copyFailed;
          window.setTimeout(() => {
            label.textContent = defaultLabel;
          }, 1500);
        }
      });
    });
  };

  const initShareModal = () => {
    const modal = doc.querySelector("[data-share-modal]");
    const opener = doc.querySelector("[data-open-share]");
    const grid = doc.querySelector("[data-share-grid]");
    const extra = doc.querySelector("[data-share-extra]");
    if (!modal || !opener || !grid || !extra) return;

    const close = () => {
      modal.hidden = true;
      extra.hidden = true;
      extra.innerHTML = "";
    };

    const render = () => {
      const title = encodeURIComponent(opener.dataset.title || document.title);
      const url = encodeURIComponent(opener.dataset.url || window.location.href);
      const rawUrl = opener.dataset.url || window.location.href;
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(rawUrl)}`;
      const items = [
        { name: locale.startsWith("zh") ? "微信" : "WeChat", action: "qrcode", icon: '<i class="fa-brands fa-weixin"></i>' },
        { name: "微博", href: `https://service.weibo.com/share/share.php?url=${url}&title=${title}`, icon: '<i class="fa-brands fa-weibo"></i>' },
        { name: "QQ", href: `https://connect.qq.com/widget/shareqq/index.html?url=${url}&title=${title}`, icon: '<i class="fa-brands fa-qq"></i>' },
        { name: "Qzone", href: `https://sns.qzone.qq.com/cgi-bin/qzshare/cgi_qzshare_onekey?url=${url}&title=${title}`, icon: '<i class="fa-solid fa-star"></i>' },
        { name: "小红书", action: "copy-rich", icon: '<i class="fa-solid fa-note-sticky"></i>' },
        { name: "Telegram", href: `https://t.me/share/url?url=${url}&text=${title}`, icon: '<i class="fa-brands fa-telegram"></i>' },
      ];

      grid.innerHTML = "";
      extra.innerHTML = "";
      extra.hidden = true;
      items.forEach((item) => {
        const card = doc.createElement(item.href ? "a" : "button");
        card.className = "share-card";
        if (item.href) {
          card.href = item.href;
          card.target = "_blank";
          card.rel = "noopener noreferrer";
        } else {
          card.type = "button";
        }
        card.innerHTML = `<span class="share-card__top"><span class="share-card__icon">${item.icon}</span><strong>${item.name}</strong></span><span>${item.name}</span>`;
        if (item.action === "qrcode") {
          card.addEventListener("click", () => {
            extra.hidden = false;
            extra.innerHTML = `<div class="share-helper__card"><p>${locale.startsWith("zh") ? "请使用微信扫码后分享或打开" : "Scan with WeChat to open or share"}</p><img src="${qrUrl}" alt="QR code"><p class="share-helper__url">${rawUrl}</p></div>`;
          });
        }
        if (item.action === "copy-rich") {
          card.addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(`${opener.dataset.title || document.title}\n${rawUrl}`);
              card.querySelector("span:last-child").textContent = ui.copied;
            } catch (error) {
              card.querySelector("span:last-child").textContent = ui.copyFailed;
            }
          });
        }
        grid.appendChild(card);
      });

      const copy = doc.createElement("button");
      copy.type = "button";
      copy.className = "share-card";
      copy.innerHTML = `<span class="share-card__top"><span class="share-card__icon"><i class="fa-solid fa-copy"></i></span><strong>${ui.copyLink}</strong></span><span>${ui.copyArticleUrl}</span>`;
      copy.addEventListener("click", async () => {
        try {
          await writeClipboard(rawUrl);
          copy.querySelector("span:last-child").textContent = ui.copied;
        } catch (error) {
          copy.querySelector("span:last-child").textContent = ui.copyFailed;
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
      button.textContent = ui.copy;
      button.addEventListener("click", async () => {
        try {
          await writeClipboard((code || pre).textContent || "");
          button.textContent = ui.copied;
          window.setTimeout(() => {
            button.textContent = ui.copy;
          }, 1200);
        } catch (error) {
          button.textContent = ui.failed;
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
    const endpoints = locale.startsWith("zh")
      ? [body.dataset.quoteEndpointZh, "https://v1.hitokoto.cn/?encode=json"]
      : [body.dataset.quoteEndpointEn, "https://dummyjson.com/quotes/random", "https://v1.hitokoto.cn/?c=i&encode=json"];
    const uniqueEndpoints = [...new Set(endpoints.filter(Boolean))];

    for (const endpoint of uniqueEndpoints) {
      try {
        const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
        if (!response.ok) {
          continue;
        }
        const data = await response.json();
        const payload = Array.isArray(data) ? data[0] || {} : data;
        const quoteText =
          payload.hitokoto ||
          payload.text ||
          payload.q ||
          payload.quote ||
          ui.quoteFallback;
        const quoteSource =
          payload.from ||
          payload.from_who ||
          payload.a ||
          payload.author ||
          ui.unknownSource;

        if (!quoteText) {
          continue;
        }

        text.textContent = `"${quoteText}"`;
        source.textContent = `— ${quoteSource}`;
        return;
      } catch (error) {
        continue;
      }
    }

    const fallback = getEditorialFallback();
    text.textContent = `"${fallback.text}"`;
    source.textContent = `— ${fallback.source}`;
  };

  const normalizeLinks = (payload) => {
    const list = payload?.items || payload?.data?.items || payload?.data || payload || [];
    if (!Array.isArray(list)) return [];
    return list.map((item) => ({
      name: item?.name || item?.displayName || item?.spec?.displayName || item?.spec?.name || "Untitled",
      description: item?.description || item?.spec?.description || item?.status?.description || "",
      url: item?.url || item?.spec?.url || item?.spec?.link || item?.status?.url || "#",
      logo: item?.logo || item?.spec?.logo || item?.spec?.icon || item?.status?.logo || "",
      category:
        item?.group?.displayName ||
        item?.group?.spec?.displayName ||
        item?.category?.displayName ||
        item?.category?.spec?.displayName ||
        item?.spec?.groupName ||
        item?.spec?.group ||
        item?.spec?.categoryName ||
        item?.spec?.category ||
        item?.classification ||
        "",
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
        const uncategorizedLabel = locale.startsWith("zh") ? "未分类" : "Uncategorized";
        const groups = new Map();
        links.forEach((item) => {
          const category = item.category || uncategorizedLabel;
          if (!groups.has(category)) {
            groups.set(category, []);
          }
          groups.get(category).push(item);
        });

        groups.forEach((items, category) => {
          const section = doc.createElement("section");
          section.className = "friend-group";
          const title = doc.createElement("h2");
          title.className = "friend-group__title";
          title.textContent = category;
          const grid = doc.createElement("div");
          grid.className = "friends-grid";

          items.forEach((item) => {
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
            grid.appendChild(card);
          });

          section.appendChild(title);
          section.appendChild(grid);
          container.appendChild(section);
        });
        return;
      } catch (error) {
        continue;
      }
    }

    container.innerHTML = `<article class="friend-card friend-card--placeholder"><p>${ui.unableLoadLinks}</p></article>`;
  };

  const initSearchPage = () => {
    const page = doc.querySelector(".search-page");
    if (!page) return;
    const input = page.querySelector("[data-search-input]");
    const count = page.querySelector("[data-search-count]");
    const items = [...page.querySelectorAll("[data-search-item]")];
    if (!input || !count || !items.length) return;

    const update = () => {
      const query = normalizeText((input.value || "").trim());
      let visible = 0;
      items.forEach((item) => {
        const haystack = normalizeText([
          item.dataset.title,
          item.dataset.summary,
          item.dataset.authors,
          item.dataset.keywords,
        ].join(" "));
        const matched = !query || haystack.includes(query);
        item.hidden = !matched;
        if (matched) visible += 1;
      });
      count.textContent = query
        ? formatMessage(ui.searchMatchCount, { count: formatNumber(visible) })
        : formatMessage(ui.searchIndexedCount, { count: formatNumber(items.length) });
    };

    input.addEventListener("input", debounce(update, 120));
    update();
  };

  const initEditorialOrdering = () => {
    doc.querySelectorAll("[data-sort-editorial]").forEach((container) => {
      const items = Array.from(container.children).filter(
        (node) => node.matches("[data-editorial-item]") || node.matches("[data-search-item]")
      );
      if (items.length < 2) return;

      items
        .sort((left, right) => {
          const leftPinned = left.dataset.pinned === "true" ? 1 : 0;
          const rightPinned = right.dataset.pinned === "true" ? 1 : 0;
          if (leftPinned !== rightPinned) {
            return rightPinned - leftPinned;
          }

          const leftTime = Date.parse(left.dataset.sortTime || "") || 0;
          const rightTime = Date.parse(right.dataset.sortTime || "") || 0;
          return rightTime - leftTime;
        })
        .forEach((item) => container.appendChild(item));
    });
  };

  const initDoubanPage = () => {
    const app = doc.querySelector("[data-douban-app]");
    if (!app) return;

    const listNode = app.querySelector("[data-douban-list]");
    const emptyNode = app.querySelector("[data-douban-empty]");
    const summaryNode = app.querySelector("[data-douban-summary]");
    const paginationNode = app.querySelector("[data-douban-pagination]");
    const typesNode = app.querySelector("[data-douban-types]");
    const statusesNode = app.querySelector("[data-douban-statuses]");
    const genresNode = app.querySelector("[data-douban-genres]");

    const listEndpoint = body.dataset.doubanApi || "/apis/api.douban.moony.la/v1alpha1/doubanmovies";
    const genresEndpoint = body.dataset.doubanGenresApi || "/apis/api.douban.moony.la/v1alpha1/doubanmovies/-/genres";
    const isZh = locale.startsWith("zh");
    const typeLabels = {
      movie: isZh ? "电影" : "Movies",
      book: isZh ? "图书" : "Books",
      music: isZh ? "音乐" : "Music",
      game: isZh ? "游戏" : "Games",
      drama: isZh ? "舞台剧" : "Drama",
    };
    const statusLabels = {
      mark: isZh ? "想看" : "Plan",
      doing: isZh ? "在看" : "Doing",
      done: isZh ? "看过" : "Done",
    };

    const params = new URLSearchParams(window.location.search);
    const state = {
      page: Number(params.get("page") || "1") || 1,
      size: 24,
      type: params.get("type") || "movie",
      status: params.get("status") || "done",
      genre: params.get("genre") || "",
      genres: [],
    };

    const updateUrl = () => {
      const next = new URLSearchParams();
      if (state.page > 1) next.set("page", String(state.page));
      if (state.type) next.set("type", state.type);
      if (state.status) next.set("status", state.status);
      if (state.genre) next.set("genre", state.genre);
      const query = next.toString();
      const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
      window.history.replaceState({}, "", url);
    };

    const createChip = ({ text, active, onClick, meta }) => {
      const button = doc.createElement("button");
      button.type = "button";
      button.className = `filter-chip${active ? " is-active" : ""}`;
      button.textContent = text;
      if (meta) {
        const small = doc.createElement("small");
        small.textContent = meta;
        button.appendChild(small);
      }
      button.addEventListener("click", onClick);
      return button;
    };

    const renderTypes = () => {
      if (!typesNode) return;
      typesNode.innerHTML = "";
      Object.entries(typeLabels).forEach(([key, label]) => {
        typesNode.appendChild(
          createChip({
            text: label,
            active: state.type === key,
            onClick: () => {
              state.type = key;
              state.genre = "";
              state.page = 1;
              renderControls();
              loadGenres();
              loadEntries();
            },
          })
        );
      });
    };

    const renderStatuses = () => {
      if (!statusesNode) return;
      statusesNode.innerHTML = "";
      Object.entries(statusLabels).forEach(([key, label]) => {
        statusesNode.appendChild(
          createChip({
            text: label,
            active: state.status === key,
            onClick: () => {
              state.status = key;
              state.page = 1;
              renderControls();
              loadEntries();
            },
          })
        );
      });
    };

    const renderGenres = () => {
      if (!genresNode) return;
      genresNode.innerHTML = "";
      genresNode.appendChild(
        createChip({
          text: isZh ? "全部题材" : "All genres",
          active: !state.genre,
          onClick: () => {
            state.genre = "";
            state.page = 1;
            renderControls();
            loadEntries();
          },
        })
      );
      state.genres.forEach((genre) => {
        genresNode.appendChild(
          createChip({
            text: genre,
            active: state.genre === genre,
            onClick: () => {
              state.genre = genre;
              state.page = 1;
              renderControls();
              loadEntries();
            },
          })
        );
      });
    };

    const renderControls = () => {
      renderTypes();
      renderStatuses();
      renderGenres();
      updateUrl();
    };

    const renderSummary = (payload) => {
      if (!summaryNode) return;
      const total = Number(payload?.total || 0);
      const totalPages = Number(payload?.totalPages || 1);
      summaryNode.innerHTML = "";
      const meta = doc.createElement("div");
      meta.className = "douban-summary__meta";
      const count = doc.createElement("p");
      count.textContent = isZh
        ? `共 ${formatNumber(total)} 条记录`
        : `${formatNumber(total)} entries in total`;
      const page = doc.createElement("p");
      page.textContent = isZh
        ? `第 ${formatNumber(state.page)} 页，共 ${formatNumber(totalPages)} 页`
        : `Page ${formatNumber(state.page)} of ${formatNumber(totalPages)}`;
      meta.appendChild(count);
      meta.appendChild(page);
      summaryNode.appendChild(meta);
    };

    const renderList = (items) => {
      if (!listNode || !emptyNode) return;
      listNode.innerHTML = "";
      const hasItems = Array.isArray(items) && items.length > 0;
      listNode.hidden = !hasItems;
      emptyNode.hidden = hasItems;
      if (!hasItems) return;

      items.forEach((entry) => {
        const article = doc.createElement("article");
        article.className = "douban-card";
        const score = entry?.faves?.score || entry?.spec?.score || "";
        const genres = Array.isArray(entry?.spec?.genres) ? entry.spec.genres : [];
        const meta = [entry?.spec?.year, entry?.spec?.type].filter(Boolean);
        const markDate = entry?.faves?.createTime ? formatDate(entry.faves.createTime, "long-date") : "";
        const pubDate = entry?.spec?.pubdate ? formatDate(entry.spec.pubdate, "long-date") || entry.spec.pubdate : "";

        article.innerHTML = `
          ${entry?.spec?.poster ? `<a class="douban-card__poster" href="${entry?.spec?.link || "#"}" target="_blank" rel="noopener noreferrer"><img src="${entry.spec.poster}" alt="${entry?.spec?.name || ""}"></a>` : ""}
          <div class="douban-card__body">
            <div class="douban-card__meta">
              ${meta.map((item) => `<span class="meta-pill">${item}</span>`).join("")}
              ${score ? `<span class="douban-card__score">${isZh ? "评分 " : "Score "}${score}</span>` : ""}
            </div>
            <h2 class="douban-card__title">${entry?.spec?.name || (isZh ? "未命名条目" : "Untitled entry")}</h2>
            ${entry?.spec?.cardSubtitle ? `<p class="douban-card__description">${entry.spec.cardSubtitle}</p>` : ""}
            ${genres.length ? `<div class="douban-card__tags">${genres.map((genre) => `<span class="meta-pill">${genre}</span>`).join("")}</div>` : ""}
            ${entry?.faves?.remark ? `<p class="douban-card__remark">${entry.faves.remark}</p>` : ""}
            <div class="douban-card__meta">
              ${markDate ? `<span>${isZh ? "标记于 " : "Marked on "}${markDate}</span>` : ""}
              ${pubDate ? `<span>${isZh ? "出版于 " : "Published on "}${pubDate}</span>` : ""}
            </div>
            ${entry?.spec?.link ? `<div class="douban-card__actions"><a class="button-primary" href="${entry.spec.link}" target="_blank" rel="noopener noreferrer">${isZh ? "查看条目" : "Open entry"}</a></div>` : ""}
          </div>
        `;
        listNode.appendChild(article);
      });
    };

    const renderPagination = (payload) => {
      if (!paginationNode) return;
      const totalPages = Number(payload?.totalPages || 1);
      const hasPrevious = Boolean(payload?.hasPrevious);
      const hasNext = Boolean(payload?.hasNext);
      paginationNode.innerHTML = "";
      paginationNode.hidden = totalPages <= 1;
      if (totalPages <= 1) return;

      const createPageButton = (text, handler, disabled = false, active = false) => {
        const button = doc.createElement("button");
        button.type = "button";
        button.className = active ? "pagination__number is-active" : "pagination__button";
        if (active) button.className = "pagination__number is-active";
        if (!active) button.className = text.match(/^\d+$/) ? "pagination__number" : "pagination__button";
        button.textContent = text;
        button.disabled = disabled;
        button.addEventListener("click", handler);
        return button;
      };

      paginationNode.appendChild(
        createPageButton(isZh ? "上一页" : "Prev", () => {
          state.page -= 1;
          loadEntries();
        }, !hasPrevious)
      );

      for (let page = 1; page <= totalPages; page += 1) {
        paginationNode.appendChild(
          createPageButton(String(page), () => {
            state.page = page;
            loadEntries();
          }, false, page === state.page)
        );
      }

      paginationNode.appendChild(
        createPageButton(isZh ? "下一页" : "Next", () => {
          state.page += 1;
          loadEntries();
        }, !hasNext)
      );
    };

    const fetchJson = async (url, searchParams) => {
      const requestUrl = new URL(url, window.location.origin);
      Object.entries(searchParams || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          requestUrl.searchParams.set(key, String(value));
        }
      });
      const response = await fetch(requestUrl.toString(), {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
      }
      return response.json();
    };

    const loadGenres = async () => {
      try {
        const data = await fetchJson(genresEndpoint, { type: state.type });
        state.genres = Array.isArray(data) ? data : [];
      } catch (error) {
        state.genres = [];
      }
      renderGenres();
    };

    const loadEntries = async () => {
      if (summaryNode) {
        summaryNode.innerHTML = `<p>${isZh ? "正在加载豆瓣记录…" : "Loading Douban entries…"}</p>`;
      }
      try {
        const payload = await fetchJson(listEndpoint, {
          page: state.page,
          size: state.size,
          type: state.type,
          status: state.status,
          genre: state.genre || undefined,
        });
        renderControls();
        renderSummary(payload);
        renderList(payload?.items || []);
        renderPagination(payload || {});
      } catch (error) {
        if (summaryNode) {
          summaryNode.innerHTML = `<p>${isZh ? "无法加载豆瓣记录。" : "Unable to load Douban entries."}</p>`;
        }
        if (listNode) listNode.hidden = true;
        if (emptyNode) emptyNode.hidden = false;
        if (paginationNode) paginationNode.hidden = true;
      }
    };

    renderControls();
    loadGenres().then(loadEntries);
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

  const initBackToTop = () => {
    const button = doc.querySelector("[data-back-to-top]");
    if (!button) return;
    const update = () => {
      button.hidden = window.scrollY < 320;
    };
    button.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    update();
    window.addEventListener("scroll", update, { passive: true });
  };

  const initMobileNav = () => {
    const nav = doc.querySelector("[data-nav]");
    const toggle = doc.querySelector("[data-toggle-nav]");
    if (!nav || !toggle) return;
    const close = () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const next = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", next);
      toggle.setAttribute("aria-expanded", String(next));
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    window.addEventListener("resize", () => {
      if (window.innerWidth > 960) close();
    });
  };

  doc.addEventListener("DOMContentLoaded", () => {
    initLocalizedTimes();
    initTheme();
    initProgress();
    initReadingTime();
    initStructuredContent();
    initTOC();
    initSearchOverlay();
    initEditorialOrdering();
    initDoubanPage();
    initSearchPage();
    initCopyInformation();
    initCopyTextButtons();
    initShareModal();
    initFigureZoom();
    initCodeBlocks();
    initReferenceHints();
    initQuote();
    initFriends();
    initTagCloud();
    initBackToTop();
    initMobileNav();
  });
})();
