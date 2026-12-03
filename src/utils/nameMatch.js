// Do two names look like the same child? Used before a wali is linked and when a form's name is compared with the
// santri's: "Fatich" and "Muhammad Sayyid Al Fatich" yes, "Alfarizki" and "Al Fatich" no. A hint, never a refusal:
// a person always confirms. The same rule is in backend/src/utils/name_match.js (keep them alike).
const COMMON = new Set(["muhammad", "mohammad", "muhamad", "mochammad", "mohamad", "mochamad", "mohamed", "ahmad", "achmad", "moch", "moh", "muh", "much", "siti", "nur", "nurul", "binti", "bin", "putri", "putra", "abdul", "al", "el", "ananda", "adek", "adik", "mas", "mbak"]);

const plain = (s) => String(s ?? "").normalize("NFD").replace(/[^a-zA-Z\s]/g, " ").toLowerCase().replace(/\s+/g, " ").trim();
// spelling that differs from family to family: Rizqi / Rizki, Fatih / Fatich, Zahro / Zahra stays apart by one letter
const sound = (t) => t.replace(/kh|ch|q/g, "k").replace(/dh|dz/g, "d").replace(/ts|sy|sh/g, "s").replace(/ph|v/g, "f").replace(/(.)\1+/g, "$1");

function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

function alike(a, b) {
  if (a === b) return true;
  const short = Math.min(a.length, b.length);
  if (short >= 4 && (a.startsWith(b) || b.startsWith(a))) return true;
  if (short >= 5 && (a.endsWith(b) || b.endsWith(a))) return true; // "Alfatich" and "Al Fatich"
  if (short >= 5 && [...a].sort().join("") === [...b].sort().join("")) return true; // "Kenzei" and "Kenzie"
  return short >= 4 && distance(a, b) <= (short >= 7 ? 2 : 1);
}

function words(name) {
  const all = plain(name).split(" ").filter(Boolean).map(sound);
  const own = plain(name).split(" ").filter((w) => w.length >= 3 && !COMMON.has(w)).map(sound);
  return own.length ? own : all;
}

// others: more names of the second child (a nickname)
function sameName(a, b, ...others) {
  const left = words(a);
  if (!left.length) return true; // nothing to compare
  const right = [b, ...others].filter((x) => plain(x));
  if (!right.length) return true;
  return right.some((name) => {
    const list = words(name);
    if (left.some((x) => list.some((y) => alike(x, y)))) return true;
    return alike(sound(plain(a).replace(/ /g, "")), sound(plain(name).replace(/ /g, "")));
  });
}

export { sameName }
