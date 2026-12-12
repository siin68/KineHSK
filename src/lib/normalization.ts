export const nfc = (s: string) => s.normalize("NFC").trim().toLowerCase();
export function searchable(s: string) {
  return nfc(s)
    .replace(/u:|v|[üǖǘǚǜ]/g, "v")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[\s'1-5·]/g, "");
}
export const vietnamese = (s: string) =>
  nfc(s)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, "");
export const typed = (s: string) =>
  nfc(s)
    .replace(/\s+/g, "")
    .replace(/[。！？.!?]+$/u, "");
export const csv = (rows: unknown[][]) =>
  "\ufeff" +
  rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? "");
          return (
            '"' +
            (/^\s*[=+\-@\t\r]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
