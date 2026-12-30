// The words of the waiting room (lobby.js), plain sums of who is there.

// The chapters by name, here once more: the page is there long before they are.
export const TITLES = ['Thành phố trống','Nước đứng','Bến du thuyền','Cuốn sổ','Đảo San Hô','Đường lên núi','Đường máu','Thành phố tối','Tổng hành dinh','Tháp Eiffel']
// Of a chapter this machine has not come to, only the number is shown.
export const nameOf = (n, known) => 'Chương '+n+(known ? ': '+TITLES[n-1] : '')
const list = names => names.length < 2 ? names[0] ?? '' : names.slice(0,-1).join(', ')+' và '+names.at(-1)
/* What stands by the big button, and on it: {line, button, off}, plain words.
   `lead`: whose word it is; `mine`: how far this page has loaded; `slow`: the
   names of others who have not; `many`: how many there are; `asked`: he has
   pressed once already. */
export function wordsFor({on = true, lead, leader, mine, slow = [], many, asked = false, note = ''}) {
  if (!on) return {line:note || 'Đang vào phòng…',button:null}
  if (!lead) return {line:mine < 100 ? 'Máy bạn đang tải '+mine+'%. Tải xong thì đợi '+leader+' bấm Bắt đầu.' : 'Máy bạn đã tải xong.',wait:'Đợi '+leader+' bấm Bắt đầu'}
  if (mine < 100) return {line:'Tải xong là bạn bấm được Bắt đầu.',button:'Đang tải '+mine+'%',off:true}
  if (slow.length && asked) return {line:list(slow)+' chưa tải xong. Bấm lần nữa để bắt đầu, '+(slow.length > 1 ? 'họ' : slow[0])+' sẽ vào sau.',button:'Vẫn bắt đầu',sure:true}
  if (slow.length) return {line:'Còn đợi '+list(slow)+' tải xong.',button:'Bắt đầu'}
  return {line:many < 2 ? 'Mới có mình bạn. Gửi link cho bạn bè rồi hãy bắt đầu.' : 'Cả '+many+' người đã sẵn sàng.',button:'Bắt đầu'}
}

/* What those read who stand still for want of the lead's word. `leader`: his
   name; `gone`: for how many seconds his line has been cut, or null; `loads`:
   how much of his city is there, or null; `paused`: his page said that it
   stands still; `long`: for so many seconds he is waited for (room.js, LEAD). */
export function heldFor({leader, gone = null, loads = null, paused = false, long = 8}) {
  const left = Math.ceil(long-gone)
  if (gone !== null) return leader+' (chủ phòng) bị rớt mạng. '+(left > 0 ? 'Đợi '+left+' giây nữa.' : 'Đang chọn chủ phòng khác…')
  if (loads !== null) return leader+' (chủ phòng) đang tải lại, '+loads+'%.'
  return paused ? leader+' (chủ phòng) đang tạm vắng.' : 'Đang đợi mạng của '+leader+' (chủ phòng)…'
}
