// What a choice has cost, told at the end of the chapter it was made in: once
// all is done and before the card, a place somebody has left, or come home to,
// and a line or two. First whoever was saved, then whoever was not. Plain
// data and sums, the same on every machine; closing.js shows it.
//
// Only where a choice left somebody behind; what was lost with a riddle was
// told where it happened. What is not settled has no scene, so a chapter that
// is played by itself, or an old run, has none.
import {plan} from '../film/plan.js'
import {lengthOf} from '../speech.js'
import {met} from './director.js'
import {HA,LAM} from './saga.js'

// Who speaks in 5: she does not say more to him than she must, where her
// brother is dead by his hand.
const TALKS = {brother:['friend','bound',null]}, SILENT = {brother:'dead'}
// `his`: where he would put it in other words: to listen for a signal is her work.
const both = (text, when = {}, his = text) => [['Vy',text,{...when,...TALKS}],['Cắt',his,{...when,...SILENT}]]
const carried = (who, when) => both(`Ca nô chở ${who} đi mất rồi. Tôi dò mãi, không thấy sóng nào.`,when,`Ca nô chở ${who} đi mất rồi. Ra tới bãi chỉ còn vệt nước.`)
// Over so many seconds the city is gone, black lies between two pictures, and
// it is black after the last; and how long the pictures of one chapter may
// take together (16 was meant; as it is spoken chapter 1 takes 19, and may be
// skipped). A line that nobody has spoken stands just long enough to be read.
export const EDGE = {first:.9,between:.35,last:.55}, MOST = 19.5
const long = (who, text) => lengthOf(who,text) || .9+.047*text.length
const WARM = {warm:true,least:4.4,after:.7}, SAD = {least:7.4,after:1.5}

/* {id, when, lines, least and after: as a picture of a film has them
   (../film/plan.js); `a`: the picture, `b`: the same in its other light, laid
   over it by `light` (closing.js); `about`: where it is drawn near to; `glow`,
   `steam`, `smoke`: [x, y, wide, high], `dust`: the same, all in its own
   pixels, 1920 by 804; `sound`: what is heard of the place (../film/sounds.js)} */
export const SCENES = {
  1:[
    {id:'supper',when:{family:'saved'},...WARM,a:'supper-a',about:[1130,330],glow:[757,190,1040,720],steam:[[462,470,120,250],[992,402,110,230],[1417,452,110,230]],sound:'china',lines:[
      ['Vy','Ba người anh cứu đã đến chỗ an toàn. Họ gói phần anh nắm cơm.']]},
    {id:'door',when:{family:'saved'},...SAD,a:'door-a',b:'door-b',light:'out',about:[1120,60],smoke:[659,408,60,260],sound:'wind',lines:[
      ['Vy','Chúng bày thùng khí giả trước nhà hai ông bà già.',null,{wait:.8}],
      ['Vy','Ông bà tưởng có khí độc thật, dán kín cửa rồi đốt bếp than. ...Cả hai mất rồi.']]},
    {id:'chairs',when:{family:'lost'},...SAD,a:'chairs-a',b:'chairs-b',light:'away',about:[1010,260],dust:[620,40,680,520],sound:'engine',lines:[
      ['Vy','Lúc ta giữ xe thùng, chúng chở ba người nhà này đi. ...Tôi gọi mãi, không ai bắt máy.',null,{wait:1.4}]]}
  ],
  3:[
    {id:'mooring',when:{boatmen:'saved'},...WARM,a:'mooring-a',about:[1330,300],glow:[1450,250,900,700],steam:[[1042,470,90,180],[1106,540,90,180]],sound:'water',lines:[
      ['Vy','Hai người lái thuyền thoát rồi. Đêm nay đèn thuyền họ lại sáng.']]},
    {id:'boat',when:{boatmen:'saved'},...SAD,a:'boat-a',b:'boat-b',light:'die',about:[820,380],steam:[[800,400,130,300]],sound:'water',lines:[
      ['Vy','Tàu đạn chạy thoát, bắn quét cả khúc sông. Bà cụ bán cháo mất rồi.',null,{wait:1.2}]]},
    {id:'oars',when:{boatmen:'lost'},...SAD,a:'oars-a',b:'oars-b',light:'play',about:[620,260],sound:'water',lines:[
      ['Vy','Tàu đạn chìm rồi. Nhưng hai người lái thuyền bị bắn chết trong nhà thuyền.',null,{wait:1.4}]]}
  ],
  5:[
    {id:'bench-ha',when:{engineer:'radio',...LAM},...WARM,a:'bench-ha-a',about:[830,330],glow:[620,330,1000,640],steam:[[1560,400,110,230]],sound:'hum',lines:both('Kỹ sư Hà an toàn rồi. Vừa đến nơi cô ấy đã ngồi vào máy.')},
    {id:'bench-nguyet',when:{engineer:'radio',...HA},...WARM,a:'bench-nguyet-a',about:[850,430],glow:[620,330,1000,640],steam:[[1560,400,110,230]],sound:'hum',lines:both('Cô kỹ sư sóng an toàn rồi. Vừa đến nơi cô ấy đã ngồi vào máy.')},
    {id:'bench-tin',when:{engineer:'power'},...WARM,a:'bench-tin-a',about:[940,430],glow:[620,330,1000,640],steam:[[1560,400,110,230]],sound:'hum',lines:both('Kỹ sư điện an toàn rồi. Vừa đến nơi anh ấy đã vẽ lại lưới điện.')},
    {id:'cell-open',when:{engineer:['radio','power'],bombs:'clear'},...SAD,a:'cell-open-a',b:'cell-open-b',light:'away',about:[700,420],dust:[900,40,420,620],sound:'engine',lines:[
      ...carried('anh kỹ sư điện',{engineer:'radio'}),
      ...carried('kỹ sư Hà',{engineer:'power',...LAM}),
      ...carried('cô kỹ sư sóng',{engineer:'power',...HA})]},
    {id:'cell-shut',when:{engineer:['radio','power'],bombs:'lost'},...SAD,a:'cell-shut-a',b:'cell-shut-b',light:'sway',about:[1000,300],sound:'creak',lines:[
      ...both('Anh kỹ sư điện bị bắn trong nhà giam bên kia. Ta chỉ kịp cứu một người.',{engineer:'radio'}),
      ...both('Kỹ sư Hà bị bắn trong nhà giam bên kia. Ta chỉ kịp cứu một người.',{engineer:'power',...LAM}),
      ...both('Cô kỹ sư sóng bị bắn trong nhà giam bên kia. Ta chỉ kịp cứu một người.',{engineer:'power',...HA})]}
  ],
  // From here to the end of 7 she is not to be heard: he says it himself.
  6:[
    {id:'cot-lam',when:{...LAM,lam:'alive'},...WARM,a:'cot-lam-a',about:[760,430],glow:[1240,170,900,700],steam:[[556,498,110,240]],sound:'water',lines:[
      ['Cắt','Lâm sống rồi. Anh ấy ngủ trên thuyền cứu thương, ngoài hồ.']]},
    {id:'cot-ha',when:{...HA,ha:'alive'},...WARM,a:'cot-ha-a',about:[760,430],glow:[1240,170,900,700],steam:[[556,498,110,240]],sound:'water',lines:[
      ['Cắt','Hà sống rồi. Cô ấy ngủ trên thuyền cứu thương, ngoài hồ.']]},
    {id:'car',when:{khoi:'free'},...SAD,a:'car-a',b:'car-b',light:'fail',about:[1260,330],sound:'wind',lines:[
      ['Cắt','Khôi thoát, ra lệnh bắn mọi xe trên đại lộ.',null,{wait:.8}],
      ['Cắt','Bác tài quay lại đón người kẹt trên đó. ...Bác ấy mất rồi.']]},
    {id:'phone',when:{...LAM,lam:'dead',khoi:'hurt'},...SAD,least:8,a:'phone-a',b:'phone-b',light:'dawn',about:[830,330],dust:[60,60,700,560],sound:'clock',lines:[
      ['Cắt','Khôi rơi xuống hồ rồi. Còn Lâm nằm lại trong sân lâu đài.',null,{wait:1.6}]]},
    {id:'slate',when:{...HA,ha:'dead',khoi:'hurt'},...SAD,least:8,a:'slate-a',b:'slate-b',light:'die',about:[940,300],sound:'wind',lines:[
      ['Cắt','Khôi rơi xuống hồ rồi. Còn Hà nằm lại trong sân lâu đài.',null,{wait:1.6}]]}
  ],
  7:[
    {id:'seven',when:{bus:'stay',folk:'saved'},...WARM,a:'seven-a',about:[900,420],glow:[1400,320,1000,680],steam:[[272,440,100,220],[690,390,100,210],[1026,350,100,210]],sound:'china',lines:[
      ['Cắt','Bảy người trên xe buýt sống cả.']]},
    {id:'shelf',when:{bus:'stay',folk:'saved'},...SAD,a:'shelf-a',b:'shelf-b',light:'die',about:[900,420],smoke:[1120,560,160,420],sound:'fire',lines:[
      ['Cắt','Băng của Vy cháy hết. Bốn năm Lâm gọi lúc sáu giờ, không còn cuộn nào.',null,{wait:1.2}]]},
    {id:'bus',when:{bus:'on'},...SAD,least:8,a:'bus-a',about:[800,420],smoke:[1130,250,260,420],sound:'wind',lines:[
      ['Cắt','Tôi chạy tiếp để giữ băng. ...Bảy người trên xe buýt chết cả rồi.',null,{wait:1.6}]]}
  ]
}
// Where a picture of theirs lies.
const STAMP = typeof __CODA__ === 'undefined' ? '' : '?v='+__CODA__
export const fileOf = name => new URL('coda/coda-'+name+'.webp'+STAMP,location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,'')).href
// Those there are for one who settled things so.
export const scenesOf = (chapter, facts) => (SCENES[chapter] ?? []).filter(s => met(s.when,facts))
// The pictures they need.
export const picturesOf = scenes => scenes.flatMap(s => s.b ? [s.a,s.b] : [s.a])
/* When each of them begins and each line is said: {long, scenes: [{...scene,
   at, end}], lines: as plan() has them}, in seconds; null: there is none. */
export function codaOf(chapter, facts, length = long) {
  const scenes = scenesOf(chapter,facts)
  if (!scenes.length) return null
  const dark = least => ({id:null,least,after:0,lines:[]})
  const parts = scenes.flatMap((s,k) => [dark(k ? EDGE.between : EDGE.first),s])
  const p = plan([...parts,dark(EDGE.last)],facts,length)
  return {long:p.long,lines:p.lines,scenes:p.parts.filter(o => o.id).map((o,k) => ({...scenes[k],at:o.at,end:o.end}))}
}
