// db.js - IRA storage and backup (Batch 0)
var IRADB = (function () {
  var DB_NAME = "ira-db";
  var DB_VERSION = 1;
  var STORE = "records";
  var dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("Storage not supported"));
        return;
      }
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "key" });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }

  function save(key, value) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({ key: key, value: value });
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function load(key) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
        req.onsuccess = function () {
          resolve(req.result ? req.result.value : null);
        };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function loadAll() {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function two(n) { return n < 10 ? "0" + n : "" + n; }

  function exportBackup() {
    return loadAll().then(function (records) {
      var d = new Date();
      var stamp = d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" +
        two(d.getDate()) + "_" + two(d.getHours()) + "-" + two(d.getMinutes());
      var data = {
        app: "IRA",
        createdAt: d.toString(),
        records: records
      };
      var blob = new Blob([JSON.stringify(data, null, 2)],
        { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "IRA-backup-" + stamp + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return { fileName: a.download, count: records.length };
    });
  }

  function importBackup(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(reader.result);
          if (!data || data.app !== "IRA" || !Array.isArray(data.records)) {
            reject(new Error("This is not an IRA backup file"));
            return;
          }
          var chain = Promise.resolve();
          data.records.forEach(function (r) {
            chain = chain.then(function () { return save(r.key, r.value); });
          });
          chain.then(function () { resolve(data.records.length); }, reject);
        } catch (e) {
          reject(new Error("Could not read this file"));
        }
      };
      reader.onerror = function () { reject(new Error("Could not read this file")); };
      reader.readAsText(file);
    });
  }

  function keepStorageSafe() {
    if (navigator.storage && navigator.storage.persist) {
      return navigator.storage.persist();
    }
    return Promise.resolve(false);
  }

  return {
    save: save,
    load: load,
    loadAll: loadAll,
    exportBackup: exportBackup,
    importBackup: importBackup,
    keepStorageSafe: keepStorageSafe
  };
})();
