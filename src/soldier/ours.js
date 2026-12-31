// What this game says of where it comes from, in place of the links of the one
// it is built on: no card or corner sends anyone to its author's other things,
// and the pause menu names that game and all whose work is in this one
// (scripts/credits.mjs).
export const BASE = 'https://github.com/earthtojake/swingverse', CREDITS = './ghi-cong'
const link = (cls, href, words) => `<a class="${cls}" href="${href}" target="_blank" rel="noopener" data-pad><span>${words}</span></a>`
export const credit = link('source',BASE,'Dựng từ swingverse')+link('thanks',CREDITS,'Nguồn & ghi công')

export function ours(page = document) {
  for (const id of ['dawn-made','made-with']) page.getElementById(id)?.remove()
  for (const foot of page.querySelectorAll('.stub .credit')) foot.innerHTML = credit
}
