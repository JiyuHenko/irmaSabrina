(() => {
    const toggle = document.getElementById("siteNavToggler");
    const menu = document.getElementById("siteNav");
    const compact = window.matchMedia("(max-width: 850px)");
    const menuParameter = new URLSearchParams(location.search).get("nav");

    function setMenu(open) {
        document.body.classList.toggle("siteNav-off", !open);
        toggle.setAttribute("aria-expanded", String(open));
        menu.hidden = !open;
    }

    toggle.hidden = false;
    setMenu(menuParameter === null ? !compact.matches : menuParameter === "true");
    toggle.addEventListener("click", () => setMenu(menu.hidden));
    compact.addEventListener("change", () => setMenu(!compact.matches));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && compact.matches && !menu.hidden) {
            setMenu(false);
            toggle.focus();
        }
    });

    for (const button of document.querySelectorAll(".box-toggle")) {
        const article = button.closest("article");
        const content = article.querySelector(".box-content");
        content.id ||= article.id + "-content";
        button.setAttribute("aria-controls", content.id);
        button.setAttribute("aria-expanded", "true");
        new MutationObserver(() => {
            button.setAttribute("aria-expanded", String(!article.classList.contains("minimized")));
        }).observe(article, { attributes: true, attributeFilter: ["class"] });
    }
})();
