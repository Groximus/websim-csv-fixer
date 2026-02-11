const fileInput = document.getElementById("fileInput");
const downloadBtn = document.getElementById("downloadBtn");
const statusEl = document.getElementById("status");

let fixedBlob = null;
let fixedName = "fixed.csv";

function setStatus(message, type = "") {
  statusEl.textContent = message || "";
  statusEl.className = "status" + (type ? " " + type : "");
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files && fileInput.files[0];
  fixedBlob = null;
  downloadBtn.disabled = true;

  if (!file) {
    setStatus("");
    return;
  }

  setStatus("Processing…");
  const reader = new FileReader();

  reader.onload = () => {
    try {
      const originalText = reader.result || "";

      // 1) Normalize line endings
      let text = String(originalText).replace(/\r\n/g, "\n").replace(/\r/g, "\n");

      // 2) Remove all double quotes
      text = text.replace(/"/g, "");

      // 3) Trim trailing empty lines
      text = text
        .split("\n")
        .map(line => line.trimEnd())
        .filter((line, idx, arr) => !(line === "" && idx === arr.length - 1))
        .join("\n");

      fixedBlob = new Blob([text], { type: "text/csv;charset=utf-8" });

      const baseName = file.name.replace(/\.[^/.]+$/, "");
      fixedName = baseName + "_fixed.csv";

      downloadBtn.disabled = false;
      setStatus("Ready. Tap “Download cleaned CSV”.", "success");
    } catch (e) {
      console.error(e);
      setStatus("Could not process this file.", "error");
      fixedBlob = null;
      downloadBtn.disabled = true;
    }
  };

  reader.onerror = () => {
    setStatus("Error reading file.", "error");
    fixedBlob = null;
    downloadBtn.disabled = true;
  };

  reader.readAsText(file);
});

downloadBtn.addEventListener("click", () => {
  if (!fixedBlob) return;

  const url = URL.createObjectURL(fixedBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fixedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});