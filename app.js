(function () {
  function start() {
    var screen = document.createElement("div");
    screen.hidden = true;
    document.body.appendChild(screen);

    function addSettingsTools(note, back) {
      note.textContent = "Backup and storage";

      var status = document.createElement("p");

      var exportBtn = document.createElement("button");
      exportBtn.className = "card";
      exportBtn.dataset.action = "export";
      exportBtn.textContent = "Export Backup";

      var importBtn = document.createElement("button");
      importBtn.className = "card";
      importBtn.dataset.action = "import";
      importBtn.textContent = "Import Backup";

      var testBtn = document.createElement("button");
      testBtn.className = "card";
      testBtn.dataset.action = "test";
      testBtn.textContent = "Save Storage Test";

      var fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".json,application/json";
      fileInput.style.display = "none";

      screen.insertBefore(status, back);
      screen.insertBefore(exportBtn, back);
      screen.insertBefore(importBtn, back);
      screen.insertBefore(testBtn, back);
      screen.insertBefore(fileInput, back);

      if (!window.IRADB) {
        status.textContent = "Storage file (db.js) did not load.";
        return;
      }

      IRADB.keepStorageSafe();

      IRADB.load("storage-test").then(function (v) {
        status.textContent = v ? "Last test saved: " + v : "No test saved yet.";
      }, function () {
        status.textContent = "Storage is not available.";
      });

      exportBtn.addEventListener("click", function () {
        IRADB.exportBackup().then(function (r) {
          status.textContent = "Backup saved: " + r.fileName + " (" + r.count + " items)";
        }, function () {
          status.textContent = "Backup failed. Please try again.";
        });
      });

      importBtn.addEventListener("click", function () {
        fileInput.click();
      });

      fileInput.addEventListener("change", function () {
        var file = fileInput.files[0];
        if (!file) return;
        IRADB.importBackup(file).then(function (n) {
          status.textContent = "Backup imported: " + n + " items";
        }, function (err) {
          status.textContent = err.message;
        });
        fileInput.value = "";
      });

      testBtn.addEventListener("click", function () {
        var now = new Date().toString();
        IRADB.save("storage-test", now).then(function () {
          status.textContent = "Test saved: " + now;
        }, function () {
          status.textContent = "Test could not be saved.";
        });
      });
    }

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
      if (name === "Settings") addSettingsTools(note, back);
      window.scrollTo(0, 0);
    }

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("button, a");
            if (btn.dataset.action || btn.hasAttribute("download")) return;
      if (btn.dataset.action) return;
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
