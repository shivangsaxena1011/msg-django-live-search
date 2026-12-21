const searchForm = document.querySelector(".search-form");
const searchInput = document.getElementById("search-input");
const dropdown = document.getElementById("search-suggestions");

if (searchForm && searchInput && dropdown) {
    const suggestUrl = searchForm.dataset.suggestUrl;
    let timer = null;
    let selected = -1;
    let current = [];

    function closeMenu() {
        dropdown.hidden = true;
        dropdown.innerHTML = "";
        selected = -1;
        current = [];
    }

    function makeBoldName(text, q) {
        const span = document.createElement("span");
        span.className = "row-name";
        const idx = text.toLowerCase().indexOf(q.toLowerCase());
        if (idx === -1) {
            span.textContent = text;
            return span;
        }
        span.appendChild(document.createTextNode(text.slice(0, idx)));
        const strong = document.createElement("strong");
        strong.textContent = text.slice(idx, idx + q.length);
        span.appendChild(strong);
        span.appendChild(document.createTextNode(text.slice(idx + q.length)));
        return span;
    }

    function openItem(name) {
        searchInput.value = name;
        closeMenu();
        searchForm.submit();
    }

    function drawMenu(list, q) {
        dropdown.innerHTML = "";
        selected = -1;
        current = list;

        if (!list.length) {
            const li = document.createElement("li");
            li.className = "no-results";
            li.textContent = "No results";
            dropdown.appendChild(li);
            dropdown.hidden = false;
            return;
        }

        list.forEach((item) => {
            const li = document.createElement("li");
            li.className = "row";

            const left = document.createElement("div");
            left.className = "row-left";
            const icon = document.createElement("i");
            icon.className = "ri-search-line";
            left.appendChild(icon);
            left.appendChild(makeBoldName(item.name, q));

            const right = document.createElement("div");
            right.className = "row-right";
            const cat = document.createElement("span");
            cat.className = "row-cat";
            cat.textContent = item.category;
            const price = document.createElement("span");
            price.className = "row-price";
            price.textContent = "Rs. " + item.price;
            right.appendChild(cat);
            right.appendChild(price);

            li.appendChild(left);
            li.appendChild(right);
            li.addEventListener("mousedown", (e) => {
                e.preventDefault();
                openItem(item.name);
            });
            dropdown.appendChild(li);
        });

        dropdown.hidden = false;
    }

    function setActive(index) {
        const rows = dropdown.querySelectorAll("li.row");
        rows.forEach((r) => r.classList.remove("active"));
        selected = index;
        if (rows[selected]) {
            rows[selected].classList.add("active");
        }
    }

    searchInput.addEventListener("input", () => {
        const q = searchInput.value.trim();
        clearTimeout(timer);
        if (q.length < 2) {
            closeMenu();
            return;
        }
        timer = setTimeout(async () => {
            try {
                const res = await fetch(suggestUrl + "?q=" + encodeURIComponent(q));
                if (!res.ok) return closeMenu();
                const data = await res.json();
                drawMenu(data.results || [], q);
            } catch {
                closeMenu();
            }
        }, 300);
    });

    searchInput.addEventListener("keydown", (e) => {
        if (dropdown.hidden) return;

        if (e.key === "ArrowDown" && current.length) {
            e.preventDefault();
            setActive((selected + 1) % current.length);
        } else if (e.key === "ArrowUp" && current.length) {
            e.preventDefault();
            setActive((selected - 1 + current.length) % current.length);
        } else if (e.key === "Enter") {
            if (selected >= 0 && current[selected]) {
                e.preventDefault();
                openItem(current[selected].name);
            } else {
                closeMenu();
            }
        } else if (e.key === "Escape") {
            e.preventDefault();
            closeMenu();
        }
    });

    document.addEventListener("click", (e) => {
        if (!searchForm.contains(e.target)) closeMenu();
    });
}
