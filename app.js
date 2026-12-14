(function () {
  function start() {
    var screen = document.createElement("div");
    screen.hidden = true;
    document.body.appendChild(screen);

    function show() {
      var name = decodeURIComponent(location.hash.slice(1));
      Array.from(document.body.children).forEach(function (el) {
        if (el !== screen && el.tagName !== "SCRIPT") {
          el.style.display = name ? "none" : "";
        }
      });
      screen.hidden = !name;
      screen.innerHTML = "";
      if (!name) return;

      var title = document.createElement("h2");
      title.textContent = name;
      var note = document.createElement("p");
      note.textContent = "This workspace is empty for now.";
      var back = document.createElement("button");
      back.id = "ira-back";
      back.textContent = "Back";
      screen.append(title, note, back);
      window.scrollTo(0, 0);
    }

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("button, a");
      if (!btn) return;
      e.preventDefault();
      var name = btn.textContent.trim();
      if (btn.id === "ira-back" || name === "Home") {
        location.hash = "";
      } else {
        location.hash = encodeURIComponent(name);
      }
    });

    window.addEventListener("hashchange", show);
    show();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
