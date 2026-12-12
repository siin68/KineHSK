const user = localStorage.getItem("kine-user");
function el(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}
if (user) {
  const request = indexedDB.open("kinehsk");
  request.onupgradeneeded = () => request.transaction.abort();
  request.onsuccess = () => {
    const db = request.result;
    db.onversionchange = () => db.close();
    if (!db.objectStoreNames.contains("lessons")) return;
    const get = db
      .transaction("lessons")
      .objectStore("lessons")
      .index("userId")
      .getAll(user);
    get.onsuccess = () => {
      for (const item of get.result) {
        const card = el("details", "");
        card.append(el("summary", item.title), el("p", item.text));
        document.getElementById("saved").append(card);
      }
    };
    if (!db.objectStoreNames.contains("decks")) return;
    const getCards = db
      .transaction("decks")
      .objectStore("decks")
      .index("userId")
      .getAll(user);
    getCards.onsuccess = () => {
      const cards = getCards.result;
      const panel = document.getElementById("review");
      if (!cards.length) return;
      function next() {
        const current = cards.shift();
        panel.replaceChildren(el("h2", "Ôn thẻ ngoại tuyến"));
        if (!current) {
          panel.append(
            el("p", "Đã ôn hết thẻ đã tải. Kết nối lại để cập nhật lịch."),
          );
          return;
        }
        const button = el("button", "Lật thẻ");
        panel.append(el("h3", current.front), button);
        button.onclick = () => {
          button.remove();
          panel.append(el("p", current.back));
          for (const [i, title] of ["Học lại", "Khó", "Nhớ", "Dễ"].entries()) {
            const rate = el("button", title);
            rate.onclick = () => {
              if (user !== localStorage.getItem("kine-user"))
                return location.reload();
              const tx = db.transaction(["reviews", "decks"], "readwrite");
              tx.objectStore("reviews").add({
                userId: user,
                cardId: current.cardId,
                rating: i + 1,
                expectedVersion: current.version,
                requestId: crypto.randomUUID(),
                created: Date.now(),
              });
              tx.objectStore("decks").delete(current.cardId);
              tx.oncomplete = next;
              tx.onabort = () =>
                panel.replaceChildren(
                  el("p", "Không thể lưu lượt ôn. Kết nối lại rồi thử lại."),
                );
              for (const btn of panel.querySelectorAll("button"))
                btn.disabled = true;
            };
            panel.append(rate);
          }
        };
      }
      next();
    };
  };
}
window.addEventListener("storage", (e) => {
  if (e.key === "kine-user" && e.newValue !== user) location.reload();
});
