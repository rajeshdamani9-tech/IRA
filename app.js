
(function () {
  function start() {
    var screen = document.createElement("div");
    screen.hidden = true;
    document.body.appendChild(screen);

    function addSettingsTools(note, back) {
      note.textContent = "Backup and storage";

      var status = document.createElement("p");
      var taskStatus = document.createElement("p");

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

      var taskBtn = document.createElement("button");
      taskBtn.className = "card";
      taskBtn.dataset.action = "task-test";
      taskBtn.textContent = "Save Test Task";

      var delBtn = document.createElement("button");
      delBtn.className = "card";
      delBtn.dataset.action = "task-delete";
      delBtn.textContent = "Delete Test Task";

      var fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".json,application/json";
      fileInput.style.display = "none";

      screen.insertBefore(status, back);
      screen.insertBefore(taskStatus, back);
      screen.insertBefore(exportBtn, back);
      screen.insertBefore(importBtn, back);
      screen.insertBefore(testBtn, back);
      screen.insertBefore(taskBtn, back);
      screen.insertBefore(delBtn, back);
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

      // ----- test tasks (Step 1 check of the new storage boxes) -----

      var newTools = typeof IRADB.createRecord === "function";

      function showTaskCounts(prefix) {
        return IRADB.listRecords("tasks", true).then(function (list) {
          var mine = list.filter(function (t) { return t.title === "Test task"; });
          var deleted = mine.filter(function (t) { return t.deleted; }).length;
          taskStatus.textContent = (prefix ? prefix + " " : "") +
            "Test tasks: " + (mine.length - deleted) + " active, " +
            deleted + " deleted (kept in backup).";
        }, function () {
          taskStatus.textContent = "Test tasks could not be read.";
        });
      }

      if (!newTools) {
        taskStatus.textContent = "Please replace db.js with the new version.";
      } else {
        showTaskCounts("");
      }

      taskBtn.addEventListener("click", function () {
        if (!newTools) {
          taskStatus.textContent = "Please replace db.js with the new version.";
          return;
        }
        IRADB.createRecord("tasks", {
          project: "IRA test",
          title: "Test task",
          status: "Draft"
        }).then(function (task) {
          return IRADB.checkGate(task.id).then(function (g) {
            return showTaskCounts("Test task saved. Approval check: " +
              (g.allowed ? "ALLOWED (unexpected)" : "refused, as it should be") + ".");
          });
        }).catch(function (err) {
          taskStatus.textContent = "Test task could not be saved: " + err.message;
        });
      });

      delBtn.addEventListener("click", function () {
        if (!newTools) {
          taskStatus.textContent = "Please replace db.js with the new version.";
          return;
        }
        IRADB.listRecords("tasks", false).then(function (list) {
          var mine = list.filter(function (t) { return t.title === "Test task"; });
          if (!mine.length) {
            taskStatus.textContent = "No test task to delete.";
            return;
          }
          var last = mine[mine.length - 1];
          return IRADB.markDeleted("tasks", last.id).then(function () {
            return showTaskCounts("Test task marked deleted.");
          });
        }).catch(function (err) {
          taskStatus.textContent = "Could not delete the test task: " + err.message;
        });
      });

      // ----- backup and storage test (as before) -----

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
        IRADB.importBackup(file).then(function (r) {
          var n = (r && typeof r === "object") ? r.count : r;
          var msg = "Backup imported: " + n + " items";
          if (r && r.skipped) {
            msg += " (" + r.skipped + " kept because newer data was already here)";
          }
          if (r && r.safetyCopy) {
            msg += ". A safety copy of your earlier data was saved first.";
          }
          status.textContent = msg;
          if (newTools) showTaskCounts("");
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
      if (!btn) return;
      if (btn.dataset.action || btn.hasAttribute("download")) return;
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
