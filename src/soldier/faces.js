// The face beside what someone says (status.js): one picture for all of them,
// tiles in rows of five (tools/soldier/faces.py and faces.mjs make it), each
// with the colour of whoever it is. One not known here is a shape in the dark.
import {streetFile} from '../render/kit.js'

export const TILES = ['vy','lam','khoi','ha','tin','nguyet','ut','lai','do','ca','me','xe','dan','linh','soldier','en','yen','ung','bang','la','dai','vac','ken','nhan']
export const WIDE = 5, TALL = Math.ceil(TILES.length/WIDE)
const WHITE = '#d9d6cc'
// By the name the line goes by: [tile, colour, how it is shown].
export const FACES = {
  'Vy':['vy','#ffc83d'],'Vy (băng ghi)':['vy','#ffc83d','tape'],'Lâm':['lam','#6fb8ff'],'Khôi':['khoi','#ff5a4d'],
  'Hà':['ha','#e7a6c8'],'Kỹ sư Hà':['ha','#e7a6c8'],'Kỹ sư Tín':['tin','#c9b48a'],'Kỹ sư Nguyệt':['nguyet','#e7a6c8'],
  'Em trai Vy':['ut','#9fd08a'],'Người lái thuyền':['lai',WHITE],'Ông Tư':['do',WHITE],'Người đánh cá':['ca',WHITE],'Người mẹ':['me',WHITE],
  'Vạc':['vac','#d6b98c'],'Kền':['ken','#e08058'],'Nhạn':['nhan','#cfd6e4'],
  'Người đàn ông':['dan',WHITE],'Người phụ nữ':['xe',WHITE],'Cô gái':['me',WHITE],'Ông cụ':['ca',WHITE],
  'Bác Mẫn':['lai','#a9c7c4'],'Người chèo thuyền':['dan',WHITE],
  'Người trên xe':['xe',WHITE],'Người dân':['dan',WHITE],'Bà con':['me',WHITE],'Cô Thảo':['me','#e9c7a0'],'Giọng lính':['linh','#ff8a7d'],'Lính Khôi':['linh','#ff8a7d'],'Giọng lạ':['la','#ff8a7d'],'Giọng trên sóng':['la','#ffc83d'],
  'Giọng trầm':['la','#ff8a7d'],'Giọng cười':['la','#ff8a7d'],'Giọng con gái':['la','#ff8a7d'],'Đài Hoàn Cầu':['dai','#8fd6ff']}
// The player's own, by the character he has chosen (../squad/looks.js, WHO).
const OWN = ['soldier','en','yen','ung','bang']

/* → {x, y: where in the picture, in hundredths, as CSS counts them, colour,
   style}. `look`: that of the one who speaks for the players, the lead. */
export function faceOf(who, look = null) {
  const [tile,colour,style = ''] = who === 'Cắt' ? [OWN[look?.who] ?? OWN[0],look?.hue ?? '#1fd9c4'] : FACES[who] ?? ['la',WHITE], k = TILES.indexOf(tile)
  return {x:k%WIDE*100/(WIDE-1),y:Math.floor(k/WIDE)*100/(TALL-1),colour,style}
}
export const facesFile = () => streetFile('faces.webp')
