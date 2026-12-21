const form = document.querySelector(".search-form");
const input = document.getElementById("search-input");
const list = document.getElementById("search-suggestions");

if (form && input && list) {
    const endpoint = form.dataset.suggestUrl;
    let debounceTimer = null;
    let inflight = null;
    let activeIdx = -1;
    let items = [];

    function hideList() {
        list.hidden = true;
        list.innerHTML = "";
        input.setAttribute("aria-expanded", "false");
        activeIdx = -1;
        items = [];
    }

    // Wrap only the matched slice in <strong> without injecting raw HTML
    function highlightMatch(name, q) {
        const span = document.createElement("span");
        span.className = "suggestion-title";

        const pos = name.toLowerCase().indexOf(q.toLowerCase());
        if (pos === -1 || !q) {
            span.textContent = name;
            return span;
        }

        if (pos > 0) {
            span.appendChild(document.createTextNode(name.slice(0, pos)));
        }
        const bold = document.createElement("strong");
        bold.textContent = name.slice(pos, pos + q.length);
        span.appendChild(bold);

        if (pos + q.length < name.length) {
            span.appendChild(document.createTextNode(name.slice(pos + q.length)));
        }
        return span;
    }

    function pickItem(name) {
        input.value = name;
        hideList();
        form.submit();
    }

    function showList(results, q) {
        list.innerHTML = "";
        activeIdx = -1;
        items = results;

        if (!results.length) {
            const li = document.createElement("li");
            li.className = "suggestion-empty";
            li.textContent = "No results";
            list.appendChild(li);
            list.hidden = false;
            input.setAttribute("aria-expanded", "true");
            return;
        }

        results.forEach((item, i) => {
            const li = document.createElement("li");
            li.className = "suggestion-item";
            li.setAttribute("role", "option");
            li.setAttribute("aria-selected", "false");

            const left = document.createElement("div");
            left.className = "suggestion-main";
            const icon = document.createElement("i");
            icon.className = "ri-search-line";
            icon.setAttribute("aria-hidden", "true");
            left.appendChild(icon);
            left.appendChild(highlightMatch(item.name, q));

            const right = document.createElement("div");
            right.className = "suggestion-meta";
            const cat = document.createElement("span");
            cat.className = "suggestion-category";
            cat.textContent = item.category;
            const price = document.createElement("span");
            price.className = "suggestion-price";
            price.textContent = "$" + item.price;
            right.append(cat, price);

            li.append(left, right);
            li.addEventListener("mousedown", (e) => {
                // Keep focus from closing the dropdown before submit runs
                e.preventDefault();
                pickItem(item.name);
            });
            list.appendChild(li);
        });

        list.hidden = false;
        input.setAttribute("aria-expanded", "true");
    }

    function moveSelection(next) {
        const rows = list.querySelectorAll(".suggestion-item");
        if (!rows.length) return;

        rows.forEach((r) => {
            r.classList.remove("is-active");
            r.setAttribute("aria-selected", "false");
        });

        activeIdx = next;
        const row = rows[activeIdx];
        row.classList.add("is-active");
        row.setAttribute("aria-selected", "true");
        row.scrollIntoView({ block: "nearest" });
    }

    async function loadSuggestions(q) {
        if (inflight) inflight.abort();
        inflight = new AbortController();

        try {
            const res = await fetch(`${endpoint}?q=${encodeURIComponent(q)}`, {
                signal: inflight.signal,
                headers: { Accept: "application/json" },
            });
            if (!res.ok) {
                hideList();
                return;
            }
            const payload = await res.json();
            showList(payload.results || [], q);
        } catch (err) {
            if (err.name !== "AbortError") hideList();
        }
    }

    // Wait 300 ms so we don't hit the server on every keystroke
    input.addEventListener("input", () => {
        const q = input.value.trim();
        clearTimeout(debounceTimer);

        if (q.length < 2) {
            if (inflight) inflight.abort();
            hideList();
            return;
        }
        debounceTimer = setTimeout(() => loadSuggestions(q), 300);
    });

    input.addEventListener("keydown", (e) => {
        if (list.hidden) return;

        if (e.key === "ArrowDown" && items.length) {
            e.preventDefault();
            moveSelection(activeIdx + 1 >= items.length ? 0 : activeIdx + 1);
        } else if (e.key === "ArrowUp" && items.length) {
            e.preventDefault();
            moveSelection(activeIdx - 1 < 0 ? items.length - 1 : activeIdx - 1);
        } else if (e.key === "Enter") {
            if (activeIdx >= 0 && items[activeIdx]) {
                e.preventDefault();
                pickItem(items[activeIdx].name);
            } else {
                hideList();
            }
        } else if (e.key === "Escape") {
            e.preventDefault();
            hideList();
        }
    });

    document.addEventListener("click", (e) => {
        if (!form.contains(e.target)) hideList();
    });
}
