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

      // 2) Split into lines and merge any line that does NOT start with a SKU
      const rawLines = text.split("\n");
      const mergedLines = [];
      const skuRegex = /^\s*\d{7,14};/; // line starting with 7–14 digits followed by ;

      for (let raw of rawLines) {
        if (raw === "") continue;
        const line = raw.replace(/\r/g, "").trimEnd();

        if (skuRegex.test(line)) {
          // New record starting with SKU
          mergedLines.push(line);
        } else if (mergedLines.length > 0) {
          // Continuation of previous record: append to last line
          mergedLines[mergedLines.length - 1] += " " + line.trim();
        } else {
          // No previous line, just start with this (fallback)
          mergedLines.push(line);
        }
      }

      // 3) Clean fields and duplicate SKU rows with leading zeros
      const outputLines = [];

      for (let line of mergedLines) {
        const cols = line.split(";");
        if (!cols.length) continue;

        // First column: SKU (keep digits, remove quotes, keep semicolon as separator)
        const rawSku = cols[0].trim().replace(/"/g, "");

        // Other columns: remove quotes, semicolons and slashes from the text
        const otherCols = cols.slice(1).map((c) =>
          c.replace(/[";]/g, "").replace(/\//g, "")
        );

        const isNumericSku = /^\d+$/.test(rawSku);

        if (isNumericSku) {
          // Base SKU plus two variants with leading zeros
          const variants = [rawSku, "0" + rawSku, "00" + rawSku];
          for (const skuVariant of variants) {
            const rowCols = [skuVariant, ...otherCols];
            outputLines.push(rowCols.join(";"));
          }
        } else {
          // Non-numeric SKU: just one row
          outputLines.push([rawSku, ...otherCols].join(";"));
        }
      }

      const outputText = outputLines.join("\n");

      fixedBlob = new Blob([outputText], { type: "text/csv;charset=windows-1252" });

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

  reader.readAsText(file, "windows-1252");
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