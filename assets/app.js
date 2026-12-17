(function () {
  const cfg = window.ARCHIVE_CONFIG || {};
  const state = {
    items: [],
    category: "全部",
    subject: "ALL",
    course: "ALL",
    year: "ALL",
    tag: "ALL",
    ext: "ALL",
    sort: "year_desc",
    query: "",
    page: 1,
    pageSize: 50,
    mirrorIdx: 0,
    unlocked: !cfg.accessPasscode
  };

  function fmtSize(bytes) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    let i = 0;
    let val = bytes;
    while (val >= 1024 && i < units.length - 1) {
      val /= 1024;
      i++;
    }
    return val.toFixed(i === 0 ? 0 : 1) + " " + units[i];
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function encodeRelPath(rel) {
    return rel.split("/").map(encodeURIComponent).join("/");
  }

  function buildDirectUrl(rel) {
    if (!cfg.directBaseUrl) return "";
    return cfg.directBaseUrl.replace(/\/+$/, "") + "/" + encodeRelPath(rel);
  }

  function buildReleaseUrl(zipName) {
    if (!cfg.githubRepo) return "";
    const tag = cfg.releaseTag || "v1.0";
    const raw = `https://github.com/${cfg.githubRepo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(zipName)}`;
    const mirrors = cfg.githubMirrors || [];
    const prefix = (mirrors[state.mirrorIdx] && mirrors[state.mirrorIdx].prefix) || "";
    return prefix + raw;
  }

  function packNameForCategory(cat, file) {
    if (cat === "真题") return "01_课程真题.zip";
    if (cat === "笔记") return "02_课程笔记.zip";
    if (cat === "考证") {
      return /\.(mp3|m4a)$/i.test(file) || /听力音频/.test(file)
        ? "04_四六级听力音频.zip"
        : "03_四六级真题与解析.zip";
    }
    return "";
  }

  function shortPackLabel(packFile) {
    const map = {
      "01_课程真题.zip": "真题包",
      "02_课程笔记.zip": "笔记包",
      "03_四六级真题与解析.zip": "四六级卷包",
      "04_四六级听力音频.zip": "听力音频包"
    };
    return map[packFile] || packFile;
  }

  function renderPacks() {
    const host = document.getElementById("packs-section");
    const hasGithub = Boolean(cfg.githubRepo);
    const hasNetdisk = Array.isArray(cfg.netdiskLinks) && cfg.netdiskLinks.length > 0;
    if (!hasGithub && !hasNetdisk) {
      host.style.display = "none";
      return;
    }
    host.style.display = "block";

    const mirrorSel = document.getElementById("mirror-select");
    const mirrorWrap = document.getElementById("mirror-wrap");
    if (hasGithub && Array.isArray(cfg.githubMirrors) && cfg.githubMirrors.length > 0) {
      mirrorWrap.style.display = "flex";
      mirrorSel.innerHTML = cfg.githubMirrors
        .map((m, i) => `<option value="${i}">${escapeHtml(m.label)}</option>`)
        .join("");
      mirrorSel.value = String(state.mirrorIdx);
      mirrorSel.onchange = () => {
        state.mirrorIdx = Number(mirrorSel.value) || 0;
        renderPackCards();
        renderTable();
      };
    } else {
      mirrorWrap.style.display = "none";
    }
    renderPackCards();
  }

  function renderPackCards() {
    const grid = document.getElementById("packs-grid");
    const cards = [];

    if (cfg.githubRepo && Array.isArray(cfg.releasePacks)) {
      for (const p of cfg.releasePacks) {
        const url = buildReleaseUrl(p.file);
        cards.push(`
          <div class="pack-card">
            <div>
              <div class="pack-title">${escapeHtml(p.name)}</div>
              <div class="pack-desc">${escapeHtml(p.desc)}</div>
            </div>
            <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">下载整包 (${escapeHtml(p.file)})</a>
          </div>
        `);
      }
    }

    if (Array.isArray(cfg.netdiskLinks)) {
      for (const n of cfg.netdiskLinks) {
        const codeText = n.code ? ` · 提取码：${escapeHtml(n.code)}` : "";
        cards.push(`
          <div class="pack-card">
            <div>
              <div class="pack-title">${escapeHtml(n.name)}</div>
              <div class="pack-desc">网盘在线预览 / 转存${codeText}</div>
            </div>
            <a class="btn" href="${n.url}" target="_blank" rel="noopener">打开网盘</a>
          </div>
        `);
      }
    }

    grid.innerHTML = cards.join("");
  }

  function renderStats() {
    const bar = document.getElementById("stats-bar");
    const cats = ["真题", "笔记", "考证"];
    const totalSize = state.items.reduce((s, x) => s + (x.size || 0), 0);
    const pills = [`<span class="stat-pill">总计 <strong>${state.items.length}</strong> 份 · ${fmtSize(totalSize)}</span>`];
    for (const c of cats) {
      const sub = state.items.filter(x => x.category === c);
      const sz = sub.reduce((s, x) => s + (x.size || 0), 0);
      pills.push(`<span class="stat-pill">${c} <strong>${sub.length}</strong> 份 · ${fmtSize(sz)}</span>`);
    }
    bar.innerHTML = pills.join("");

    // Also show counts on top category tabs
    document.querySelectorAll("#cat-tabs .tab").forEach(tab => {
      const c = tab.getAttribute("data-cat");
      const cnt = c === "全部"
        ? state.items.length
        : state.items.filter(x => x.category === c).length;
      tab.textContent = `${c} (${cnt})`;
    });
  }

  function itemsMatchingScope(omitField) {
    const tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return state.items.filter(it => {
      if (omitField !== "category" && state.category !== "全部" && it.category !== state.category) return false;
      if (omitField !== "subject" && state.subject !== "ALL" && it.subject !== state.subject) return false;
      if (omitField !== "course" && state.course !== "ALL" && it.course !== state.course) return false;
      if (omitField !== "year" && state.year !== "ALL") {
        if (state.year === "OLDER") {
          if (!it.year || it.year > 2019) return false;
        } else if (state.year === "NONE") {
          if (it.year) return false;
        } else {
          if (String(it.year) !== state.year) return false;
        }
      }
      if (omitField !== "tag" && state.tag !== "ALL") {
        if (!Array.isArray(it.tags) || !it.tags.includes(state.tag)) return false;
      }
      if (omitField !== "ext" && state.ext !== "ALL" && it.ext !== state.ext) return false;
      if (tokens.length > 0) {
        const hay = `${it.category} ${it.subject || ""} ${it.course || ""} ${it.displayTitle || it.title} ${(it.tags || []).join(" ")} ${it.ext}`.toLowerCase();
        for (const t of tokens) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });
  }

  function renderChipBar() {
    const bar = document.getElementById("subject-bar");
    const base = state.category === "全部"
      ? state.items
      : state.items.filter(x => x.category === state.category);

    // When 考证 is selected, show quick CET level & material chips instead of 学科群
    if (state.category === "考证") {
      const cetCourses = ["英语四级", "英语六级"];
      const cetTags = ["原卷真题", "答案解析", "听力音频"];
      const chips = [`<button class="chip ${state.course === "ALL" && state.tag === "ALL" ? "active" : ""}" data-cet-reset="1">全部考证 (${base.length})</button>`];
      for (const cname of cetCourses) {
        const cnt = base.filter(x => x.course === cname).length;
        chips.push(`<button class="chip ${state.course === cname ? "active" : ""}" data-cet-course="${escapeHtml(cname)}">${cname} (${cnt})</button>`);
      }
      for (const tg of cetTags) {
        const cnt = base.filter(x => (x.tags || []).includes(tg)).length;
        chips.push(`<button class="chip ${state.tag === tg ? "active" : ""}" data-cet-tag="${escapeHtml(tg)}">${tg} (${cnt})</button>`);
      }
      bar.innerHTML = chips.join("");
      bar.querySelectorAll("[data-cet-reset]").forEach(b => b.addEventListener("click", () => {
        state.course = "ALL";
        state.tag = "ALL";
        state.page = 1;
        syncAndRender();
      }));
      bar.querySelectorAll("[data-cet-course]").forEach(b => b.addEventListener("click", () => {
        const v = b.getAttribute("data-cet-course");
        state.course = state.course === v ? "ALL" : v;
        state.page = 1;
        syncAndRender();
      }));
      bar.querySelectorAll("[data-cet-tag]").forEach(b => b.addEventListener("click", () => {
        const v = b.getAttribute("data-cet-tag");
        state.tag = state.tag === v ? "ALL" : v;
        state.page = 1;
        syncAndRender();
      }));
      return;
    }

    const subjects = ["数学统计", "理化生农", "计算机与信息", "思政与通识", "人文社科与经管法", "英语四六级"];
    const chips = [`<button class="chip ${state.subject === "ALL" ? "active" : ""}" data-sub="ALL">全部学科 (${base.length})</button>`];
    for (const s of subjects) {
      const cnt = base.filter(x => x.subject === s).length;
      if (cnt === 0) continue;
      chips.push(`<button class="chip ${state.subject === s ? "active" : ""}" data-sub="${escapeHtml(s)}">${s} (${cnt})</button>`);
    }
    bar.innerHTML = chips.join("");
    bar.querySelectorAll("[data-sub]").forEach(b => b.addEventListener("click", () => {
      const v = b.getAttribute("data-sub");
      state.subject = (state.subject === v && v !== "ALL") ? "ALL" : v;
      state.course = "ALL";
      state.page = 1;
      syncAndRender();
    }));
  }

  function renderFilterOptions() {
    // 1. Courses scoped to category + subject
    const courseScope = state.items.filter(it => {
      if (state.category !== "全部" && it.category !== state.category) return false;
      if (state.subject !== "ALL" && it.subject !== state.subject) return false;
      return true;
    });
    const courseCounts = new Map();
    for (const it of courseScope) {
      courseCounts.set(it.course, (courseCounts.get(it.course) || 0) + 1);
    }
    const sortedCourses = [...courseCounts.entries()].sort((a, b) => b[1] - a[1]);
    if (state.course !== "ALL" && !courseCounts.has(state.course)) {
      state.course = "ALL";
    }
    const courseSel = document.getElementById("course-select");
    courseSel.innerHTML = `<option value="ALL">全部课程 (${courseScope.length})</option>` +
      sortedCourses.map(([c, n]) => `<option value="${escapeHtml(c)}">${escapeHtml(c)} (${n})</option>`).join("");
    courseSel.value = state.course;

    // 2. Years scoped to category + subject + course
    const yearScope = courseScope.filter(it => state.course === "ALL" || it.course === state.course);
    const yearCounts = new Map();
    let olderCnt = 0;
    let noneCnt = 0;
    for (const it of yearScope) {
      if (!it.year) {
        noneCnt++;
      } else if (it.year <= 2019) {
        olderCnt++;
      } else {
        const y = String(it.year);
        yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
      }
    }
    const yearsDesc = [...yearCounts.keys()].sort((a, b) => Number(b) - Number(a));
    const yearSel = document.getElementById("year-select");
    let yearOpts = `<option value="ALL">全部年份</option>`;
    for (const y of yearsDesc) {
      yearOpts += `<option value="${y}">${y}年 (${yearCounts.get(y)})</option>`;
    }
    if (olderCnt > 0) yearOpts += `<option value="OLDER">2019年及更早 (${olderCnt})</option>`;
    if (noneCnt > 0) yearOpts += `<option value="NONE">未标注年份 (${noneCnt})</option>`;
    yearSel.innerHTML = yearOpts;
    if (![...yearSel.options].some(o => o.value === state.year)) state.year = "ALL";
    yearSel.value = state.year;

    // 3. Tags scoped to courseScope
    const tagCounts = new Map();
    for (const it of yearScope) {
      for (const tg of (it.tags || [])) {
        tagCounts.set(tg, (tagCounts.get(tg) || 0) + 1);
      }
    }
    const sortedTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]);
    const tagSel = document.getElementById("tag-select");
    tagSel.innerHTML = `<option value="ALL">全部属性</option>` +
      sortedTags.map(([tg, n]) => `<option value="${escapeHtml(tg)}">${escapeHtml(tg)} (${n})</option>`).join("");
    if (state.tag !== "ALL" && !tagCounts.has(state.tag)) state.tag = "ALL";
    tagSel.value = state.tag;

    // 4. Exts scoped to yearScope
    const extCounts = new Map();
    for (const it of yearScope) {
      extCounts.set(it.ext, (extCounts.get(it.ext) || 0) + 1);
    }
    const extSel = document.getElementById("ext-select");
    extSel.innerHTML = `<option value="ALL">全部格式</option>` +
      ["PDF", "DOCX", "MP3", "M4A"]
        .filter(e => extCounts.has(e))
        .map(e => `<option value="${e}">${e} (${extCounts.get(e)})</option>`).join("");
    if (state.ext !== "ALL" && !extCounts.has(state.ext)) state.ext = "ALL";
    extSel.value = state.ext;
  }

  function renderActiveFilters() {
    const host = document.getElementById("active-filters");
    const chips = [];
    if (state.category !== "全部") chips.push({ key: "category", label: `分类：${state.category}` });
    if (state.subject !== "ALL") chips.push({ key: "subject", label: `学科：${state.subject}` });
    if (state.course !== "ALL") chips.push({ key: "course", label: `课程：${state.course}` });
    if (state.year !== "ALL") {
      const yLabel = state.year === "OLDER" ? "2019及更早" : (state.year === "NONE" ? "未标注年份" : `${state.year}年`);
      chips.push({ key: "year", label: `年份：${yLabel}` });
    }
    if (state.tag !== "ALL") chips.push({ key: "tag", label: `属性：${state.tag}` });
    if (state.ext !== "ALL") chips.push({ key: "ext", label: `格式：${state.ext}` });
    if (state.query.trim()) chips.push({ key: "query", label: `关键词：${state.query.trim()}` });

    if (chips.length === 0) {
      host.style.display = "none";
      host.innerHTML = "";
      return;
    }

    host.style.display = "flex";
    host.innerHTML = `<span style="color:var(--muted);">已选条件：</span>` +
      chips.map(c => `<span class="active-chip">${escapeHtml(c.label)}<button type="button" data-clear="${c.key}" title="移除">×</button></span>`).join("") +
      `<button type="button" class="reset-link" id="reset-all-btn">重置全部</button>`;

    host.querySelectorAll("[data-clear]").forEach(btn => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-clear");
        if (k === "category") state.category = "全部";
        else if (k === "query") {
          state.query = "";
          document.getElementById("search-input").value = "";
          document.getElementById("search-clear").style.display = "none";
        } else {
          state[k] = "ALL";
        }
        state.page = 1;
        syncAndRender();
      });
    });

    document.getElementById("reset-all-btn").addEventListener("click", () => {
      state.category = "全部";
      state.subject = "ALL";
      state.course = "ALL";
      state.year = "ALL";
      state.tag = "ALL";
      state.ext = "ALL";
      state.query = "";
      state.page = 1;
      document.getElementById("search-input").value = "";
      document.getElementById("search-clear").style.display = "none";
      syncAndRender();
    });
  }

  function sortItems(list) {
    const arr = [...list];
    switch (state.sort) {
      case "year_desc":
        arr.sort((a, b) => (b.yearSort || 0) - (a.yearSort || 0) || (a.displayTitle || a.title).localeCompare(b.displayTitle || b.title, "zh-CN"));
        break;
      case "year_asc":
        arr.sort((a, b) => {
          const ya = a.yearSort || 999999;
          const yb = b.yearSort || 999999;
          return ya - yb || (a.displayTitle || a.title).localeCompare(b.displayTitle || b.title, "zh-CN");
        });
        break;
      case "size_asc":
        arr.sort((a, b) => (a.size || 0) - (b.size || 0));
        break;
      case "size_desc":
        arr.sort((a, b) => (b.size || 0) - (a.size || 0));
        break;
      case "title_asc":
      default:
        arr.sort((a, b) => (a.displayTitle || a.title).localeCompare(b.displayTitle || b.title, "zh-CN"));
        break;
    }
    return arr;
  }

  function openPreview(item) {
    const url = buildDirectUrl(item.file);
    if (!url) return;
    const modal = document.getElementById("preview-modal");
    const titleEl = document.getElementById("modal-title");
    const bodyEl = document.getElementById("modal-body");
    const dlEl = document.getElementById("modal-download");

    const showName = `${item.displayTitle || item.title}.${item.ext.toLowerCase()}`;
    titleEl.textContent = showName;
    dlEl.href = url;
    dlEl.setAttribute("download", showName);

    if (item.ext === "PDF") {
      bodyEl.innerHTML = `<iframe src="${url}" title="PDF 预览"></iframe>`;
    } else if (item.ext === "MP3" || item.ext === "M4A") {
      bodyEl.innerHTML = `
        <div class="audio-box">
          <div>正在播放：<strong>${escapeHtml(item.displayTitle || item.title)}</strong></div>
          <audio controls autoplay src="${url}">浏览器不支持音频播放</audio>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `<div class="audio-box"><p>该格式（${item.ext}）不支持浏览器内直接预览，请点击右上角下载后查看。</p></div>`;
    }
    modal.classList.add("open");
  }

  function renderTagBadge(tg) {
    const okTags = new Set(["含答案", "答案解析"]);
    const warnTags = new Set(["A卷", "B卷", "C卷", "听力音频"]);
    const cls = okTags.has(tg) ? "badge badge-ok" : (warnTags.has(tg) ? "badge badge-warn" : "badge");
    return `<span class="${cls}">${escapeHtml(tg)}</span>`;
  }

  function renderTable() {
    const filtered = sortItems(itemsMatchingScope(null));
    const total = filtered.length;
    const totalSize = filtered.reduce((s, x) => s + (x.size || 0), 0);
    document.getElementById("result-meta").textContent = `当前匹配 ${total} 份资料（共 ${fmtSize(totalSize)}）`;

    const hasDirect = Boolean(cfg.directBaseUrl);
    const hasGithub = Boolean(cfg.githubRepo);
    const hintEl = document.getElementById("direct-hint");
    if (!hasDirect) {
      hintEl.style.display = "block";
      hintEl.textContent = hasGithub
        ? "当前为目录检索 + 整包下载模式：找到对应课程后，点击右侧按钮即可下载所属分类压缩包；若在 config.js 填入直连存储地址，还可直接在线看 PDF 和听听力。"
        : "当前为纯目录索引预览模式：请在 config.js 中填入直连存储前缀或 GitHub Releases / 网盘链接以启用下载按钮。";
    } else {
      hintEl.style.display = "none";
    }

    const pageSize = state.pageSize;
    const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = pageSize > 0 ? (state.page - 1) * pageSize : 0;
    const pageList = pageSize > 0 ? filtered.slice(startIdx, startIdx + pageSize) : filtered;

    const tbody = document.getElementById("file-tbody");
    if (pageList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state">没有找到符合条件的资料，试试放宽年份/标签或更换关键词</div></td></tr>`;
      document.getElementById("pagination-bar").style.display = "none";
      return;
    }

    const rows = pageList.map((it, idx) => {
      const directUrl = buildDirectUrl(it.file);
      let actionHtml = "";
      if (hasDirect) {
        const canPreview = it.ext === "PDF" || it.ext === "MP3" || it.ext === "M4A";
        const previewBtn = canPreview ? `<button class="btn" data-preview="${idx}">预览</button>` : "";
        actionHtml = `${previewBtn}<a class="btn btn-primary" href="${directUrl}" download target="_blank" rel="noopener">下载</a>`;
      } else {
        const packFile = packNameForCategory(it.category, it.file);
        if (hasGithub && packFile) {
          actionHtml = `<a class="btn" href="${buildReleaseUrl(packFile)}" target="_blank" rel="noopener">${escapeHtml(shortPackLabel(packFile))}</a>`;
        } else {
          actionHtml = `<span class="badge">${escapeHtml(shortPackLabel(packFile) || "待配置")}</span>`;
        }
      }

      const tagsHtml = (it.tags || []).map(renderTagBadge).join("");
      const courseTag = it.course ? `<span class="badge">${escapeHtml(it.course)}</span>` : "";

      return `
        <tr>
          <td class="col-cat">
            <span class="badge badge-cat">${escapeHtml(it.category)}</span>
            <span class="sub-label">${escapeHtml(it.subject || "")}</span>
          </td>
          <td class="title-cell">
            <div class="title-main">${escapeHtml(it.displayTitle || it.title)}</div>
            <div class="title-tags">
              <span class="mobile-meta">${escapeHtml(it.ext)} · ${fmtSize(it.size)}</span>
              ${courseTag}${tagsHtml}
            </div>
          </td>
          <td class="col-ext"><span class="badge">${escapeHtml(it.ext)}</span></td>
          <td class="col-size">${fmtSize(it.size)}</td>
          <td><div class="actions-cell">${actionHtml}</div></td>
        </tr>
      `;
    });

    tbody.innerHTML = rows.join("");
    if (hasDirect) {
      tbody.querySelectorAll("[data-preview]").forEach(btn => {
        btn.addEventListener("click", () => {
          const item = pageList[Number(btn.getAttribute("data-preview"))];
          if (item) openPreview(item);
        });
      });
    }

    renderPagination(total, totalPages, startIdx, pageList.length);
  }

  function renderPagination(total, totalPages, startIdx, shownCount) {
    const bar = document.getElementById("pagination-bar");
    if (totalPages <= 1) {
      bar.style.display = "none";
      return;
    }
    bar.style.display = "flex";
    const endIdx = startIdx + shownCount;
    bar.innerHTML = `
      <div>显示第 ${startIdx + 1}–${endIdx} 条，共 ${total} 条（第 ${state.page} / ${totalPages} 页）</div>
      <div class="pagination-btns">
        <button class="btn" id="pg-prev" ${state.page <= 1 ? "disabled" : ""}>上一页</button>
        <button class="btn" id="pg-next" ${state.page >= totalPages ? "disabled" : ""}>下一页</button>
      </div>
    `;
    document.getElementById("pg-prev").addEventListener("click", () => {
      if (state.page > 1) {
        state.page--;
        renderTable();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    document.getElementById("pg-next").addEventListener("click", () => {
      if (state.page < totalPages) {
        state.page++;
        renderTable();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  function syncTabActive() {
    document.querySelectorAll("#cat-tabs .tab").forEach(t => {
      t.classList.toggle("active", t.getAttribute("data-cat") === state.category);
    });
  }

  function syncAndRender() {
    syncTabActive();
    renderChipBar();
    renderFilterOptions();
    renderActiveFilters();
    renderTable();
  }

  function bindEvents() {
    document.querySelectorAll("#cat-tabs .tab").forEach(tab => {
      tab.addEventListener("click", () => {
        state.category = tab.getAttribute("data-cat");
        state.subject = "ALL";
        state.course = "ALL";
        state.tag = "ALL";
        state.page = 1;
        syncAndRender();
      });
    });

    const searchInput = document.getElementById("search-input");
    const clearBtn = document.getElementById("search-clear");
    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      clearBtn.style.display = state.query ? "block" : "none";
      state.page = 1;
      renderActiveFilters();
      renderTable();
    });
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      state.query = "";
      clearBtn.style.display = "none";
      state.page = 1;
      renderActiveFilters();
      renderTable();
    });

    document.getElementById("course-select").addEventListener("change", e => {
      state.course = e.target.value;
      state.page = 1;
      syncAndRender();
    });
    document.getElementById("year-select").addEventListener("change", e => {
      state.year = e.target.value;
      state.page = 1;
      renderActiveFilters();
      renderTable();
    });
    document.getElementById("tag-select").addEventListener("change", e => {
      state.tag = e.target.value;
      state.page = 1;
      renderChipBar();
      renderActiveFilters();
      renderTable();
    });
    document.getElementById("ext-select").addEventListener("change", e => {
      state.ext = e.target.value;
      state.page = 1;
      renderActiveFilters();
      renderTable();
    });
    document.getElementById("sort-select").addEventListener("change", e => {
      state.sort = e.target.value;
      state.page = 1;
      renderTable();
    });
    document.getElementById("page-size-select").addEventListener("change", e => {
      state.pageSize = Number(e.target.value);
      state.page = 1;
      renderTable();
    });

    const modal = document.getElementById("preview-modal");
    document.getElementById("modal-close").addEventListener("click", () => {
      modal.classList.remove("open");
      document.getElementById("modal-body").innerHTML = "";
    });
    modal.addEventListener("click", e => {
      if (e.target === modal) {
        modal.classList.remove("open");
        document.getElementById("modal-body").innerHTML = "";
      }
    });
  }

  async function initApp() {
    document.getElementById("site-title").textContent = cfg.siteTitle || "公共学习资料归档站";
    document.getElementById("site-subtitle").textContent = cfg.siteSubtitle || "";
    document.title = cfg.siteTitle || "公共学习资料归档站";

    const gateEl = document.getElementById("passcode-gate");
    const mainEl = document.getElementById("main-app");
    if (!state.unlocked) {
      gateEl.style.display = "block";
      mainEl.style.display = "none";
      document.getElementById("gate-form").addEventListener("submit", e => {
        e.preventDefault();
        const val = document.getElementById("gate-input").value.trim();
        if (val === cfg.accessPasscode) {
          state.unlocked = true;
          gateEl.style.display = "none";
          mainEl.style.display = "block";
          loadCatalog();
        } else {
          document.getElementById("gate-err").textContent = "口令不正确，请重试";
        }
      });
      return;
    }

    gateEl.style.display = "none";
    mainEl.style.display = "block";
    loadCatalog();
  }

  async function loadCatalog() {
    try {
      const resp = await fetch("./data/catalog.json");
      state.items = await resp.json();
      renderStats();
      renderPacks();
      bindEvents();
      syncAndRender();
    } catch (err) {
      document.getElementById("result-meta").textContent = "加载清单失败，请通过本地/线上 HTTP 服务访问（勿直接双击 file:// 打开）";
    }
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();
