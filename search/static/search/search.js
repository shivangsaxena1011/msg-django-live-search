(function () {
    const form = document.querySelector(".search-form");
    const input = document.getElementById("search-input");
    const dropdown = document.getElementById("search-suggestions");

    if (!form || !input || !dropdown) {
        return;
    }

    const suggestUrl = form.dataset.suggestUrl;
    const DEBOUNCE_MS = 300;

    let timerId = null;
    let activeController = null;
    let activeIndex = -1;
    let currentItems = [];

    function closeDropdown() {
        dropdown.hidden = true;
        dropdown.innerHTML = "";
        input.setAttribute("aria-expanded", "false");
        activeIndex = -1;
        currentItems = [];
    }

    function openDropdown() {
        dropdown.hidden = false;
        input.setAttribute("aria-expanded", "true");
    }

    function buildHighlightedTitle(text, query) {
        const span = document.createElement("span");
        span.className = "suggestion-title";

        const lowerText = text.toLowerCase();
        const lowerQuery = query.toLowerCase();
        const matchStart = lowerText.indexOf(lowerQuery);

        if (matchStart === -1 || !query) {
            span.textContent = text;
            return span;
        }

        const matchEnd = matchStart + query.length;
        if (matchStart > 0) {
            span.appendChild(document.createTextNode(text.slice(0, matchStart)));
        }

        const strong = document.createElement("strong");
        strong.textContent = text.slice(matchStart, matchEnd);
        span.appendChild(strong);

        if (matchEnd < text.length) {
            span.appendChild(document.createTextNode(text.slice(matchEnd)));
        }
        return span;
    }

    function renderSuggestions(items, query) {
        dropdown.innerHTML = "";
        activeIndex = -1;
        currentItems = items;

        if (!items.length) {
            const emptyLi = document.createElement("li");
            emptyLi.className = "suggestion-empty";
            emptyLi.textContent = "No results";
            dropdown.appendChild(emptyLi);
            openDropdown();
            return;
        }

        items.forEach(function (item, idx) {
            const li = document.createElement("li");
            li.className = "suggestion-item";
            li.setAttribute("role", "option");
            li.setAttribute("aria-selected", "false");
            li.dataset.index = String(idx);

            const main = document.createElement("div");
            main.className = "suggestion-main";

            const icon = document.createElement("i");
            icon.className = "ri-search-line";
            icon.setAttribute("aria-hidden", "true");

            main.appendChild(icon);
            main.appendChild(buildHighlightedTitle(item.name, query));

            const meta = document.createElement("div");
            meta.className = "suggestion-meta";

            const cat = document.createElement("span");
            cat.className = "suggestion-category";
            cat.textContent = item.category;

            const price = document.createElement("span");
            price.className = "suggestion-price";
            price.textContent = "Rs. " + item.price;

            meta.appendChild(cat);
            meta.appendChild(price);

            li.appendChild(main);
            li.appendChild(meta);

            li.addEventListener("mousedown", function (event) {
                // Prevent input blur from closing the list before navigation.
                event.preventDefault();
                selectSuggestion(item.name);
            });

            dropdown.appendChild(li);
        });

        openDropdown();
    }

    function selectSuggestion(name) {
        input.value = name;
        closeDropdown();
        form.submit();
    }

    function updateActiveItem(nextIndex) {
        const rows = dropdown.querySelectorAll(".suggestion-item");
        if (!rows.length) {
            return;
        }

        rows.forEach(function (row) {
            row.classList.remove("is-active");
            row.setAttribute("aria-selected", "false");
        });

        if (nextIndex < 0 || nextIndex >= rows.length) {
            activeIndex = -1;
            return;
        }

        activeIndex = nextIndex;
        const activeRow = rows[activeIndex];
        activeRow.classList.add("is-active");
        activeRow.setAttribute("aria-selected", "true");
        activeRow.scrollIntoView({ block: "nearest" });
    }

    async function fetchSuggestions(query) {
        if (activeController) {
            activeController.abort();
        }
        activeController = new AbortController();

        try {
            const url = suggestUrl + "?q=" + encodeURIComponent(query);
            const response = await fetch(url, {
                signal: activeController.signal,
                headers: { Accept: "application/json" },
            });
            if (!response.ok) {
                closeDropdown();
                return;
            }
            const data = await response.json();
            renderSuggestions(data.results || [], query);
        } catch (err) {
            if (err.name !== "AbortError") {
                closeDropdown();
            }
        }
    }

    input.addEventListener("input", function () {
        const query = input.value.trim();
        clearTimeout(timerId);

        if (query.length < 2) {
            if (activeController) {
                activeController.abort();
            }
            closeDropdown();
            return;
        }

        timerId = setTimeout(function () {
            fetchSuggestions(query);
        }, DEBOUNCE_MS);
    });

    input.addEventListener("keydown", function (event) {
        if (dropdown.hidden) {
            return;
        }

        if (event.key === "ArrowDown") {
            if (!currentItems.length) {
                return;
            }
            event.preventDefault();
            const next = activeIndex + 1 >= currentItems.length ? 0 : activeIndex + 1;
            updateActiveItem(next);
        } else if (event.key === "ArrowUp") {
            if (!currentItems.length) {
                return;
            }
            event.preventDefault();
            const prev = activeIndex - 1 < 0 ? currentItems.length - 1 : activeIndex - 1;
            updateActiveItem(prev);
        } else if (event.key === "Enter") {
            if (activeIndex >= 0 && currentItems[activeIndex]) {
                event.preventDefault();
                selectSuggestion(currentItems[activeIndex].name);
            } else {
                closeDropdown();
            }
        } else if (event.key === "Escape") {
            event.preventDefault();
            closeDropdown();
        }
    });

    document.addEventListener("click", function (event) {
        if (!form.contains(event.target)) {
            closeDropdown();
        }
    });
})();
