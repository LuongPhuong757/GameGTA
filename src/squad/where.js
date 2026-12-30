// Where the others find this game: what the server that gave this page says
// (/squad/where in scripts/squad.mjs). On his own network by this computer's
// address there; from anywhere by a way through the net that is opened for the
// evening (scripts/online.mjs), which takes some minutes: asked anew till then.
const AGAIN = 4000

// `urls`: null while asked for, false where the server has no rooms.
// `online`: null, or {state: opening | open | failed, url, since: seconds}.
export function createWhere({ask = () => fetch('/squad/where',{cache:'no-store'}), changed = () => {}, later = setTimeout, place = globalThis.location} = {}) {
  let busy = false, due = false
  const where = {urls:null,online:null,
    async ask() {
      if (busy) return
      busy = true
      try {
        const r = await ask(), said = r.ok ? await r.json() : null
        where.urls = said ? said.urls ?? [] : false
        where.online = said?.online ?? null
      } catch { where.urls ??= false }
      busy = false
      if (where.online?.state === 'opening' && !due) { due = true; later(() => { due = false; where.ask() },AGAIN) }
      changed()
    },
    // This page's address as the others can open it.
    get base() {
      const far = where.online?.state === 'open' && where.online.url, near = /^(localhost|127\.)/.test(place.hostname) && where.urls?.[0]
      return far || near ? new URL(place.pathname+place.search,far || near).href : place.href
    },
    // What is to be said beside the link.
    get line() {
      const {online,urls} = where
      if (online?.state === 'opening') return `Đang mở đường cho người ở xa, mất khoảng 5 phút (đã ${span(online.since)}). Xong thì link ở đây tự đổi.`
      if (online?.state === 'failed') return 'Chưa mở được đường cho người ở xa. Link này chỉ dùng được khi cùng wifi.'
      if (online?.state === 'open') return 'Link này vào được từ bất cứ đâu.'
      return urls && !urls.length ? 'Máy chủ này chỉ mở cho riêng máy bạn. Để người khác vào: npm run lan (cùng wifi) hoặc npm run online (ở xa).' : ''
    }}
  return where
}
const span = s => s < 60 ? 'chưa đầy 1 phút' : Math.floor(s/60)+' phút'
