import { downloadFile } from "./download";

export function downloadCsv(filename, rows) {
  const cell = (value) => {
    const text = String(value ?? "");
    const safe = /^\s*[=+@-]|^[\t\r\n]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const file = new Blob(
    ["\uFEFF", rows.map((row) => row.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
  downloadFile(filename, file);
}
