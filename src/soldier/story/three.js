// Chapter 3, "Bến du thuyền": Lâm was stopped on his way out; or, he being
// dead by the player's own fire (`held`, saga.js), engineer Hà taken in his
// stead, as the officer's papers tell. The marina
// where they hold what they took: two of its stores blown up, which and in
// what order the dice say; a boat full of people with a bomb aboard; then the
// two boatmen or the ammunition ship, not both; and an officer who makes off
// over the river: his boat is rammed, or shot to pieces by a squad, goes up,
// and his case floats up to be fished out (../quarry.js, `load`). See one.js
// and director.js for how a chapter is written; marina.js for the ground. `breaks`: what TNT brings down; a beat of kind
// 'break' lasts till `what` of it is gone. One of kind 'clear': till those who
// stand guard at its place (`captors`, ../patrol.js) are down. `houses`: those
// one can walk into that are this chapter's alone: here the boathouse, where
// the boatmen are held (houses.js).
import {HA,LAM} from './saga.js'
import {BOATHOUSE,BREAKS,PORT,RUNS,WORKS,quay} from './marina.js'

// What is to be blown up in the yard, by the dice: the first of them unseen
// if they can, the second with a team after them.
const AT = {ammo:quay(147,-1981.4),oil:quay(20,-1929.6),aerial:quay(74,-1951)}
const FIRST = {
  ammo:['Phá kho đạn',['Vy','Kho đạn ở sân phía đông, sát mép nước. Nổ cái đó trước, chúng sẽ hết đạn dần.']],
  oil:['Phá bồn xăng',['Vy','Bồn xăng ở sân phía tây. Nổ cái đó trước, ca nô của chúng khỏi chạy xa.']],
  aerial:['Phá xe liên lạc',['Vy','Xe liên lạc đậu giữa bến. Nổ cái đó trước, chúng khỏi gọi được ai.']]}
const THEN = {
  ammo:['Phá kho đạn khi còn kịp',['Vy','Chúng đang chuyển đạn đi! Kho đạn ở sân phía đông, sát mép nước.']],
  oil:['Phá bồn xăng khi còn kịp',['Vy','Chúng đang bơm xăng cho cả đội ca nô! Bồn xăng ở sân phía tây.']],
  aerial:['Phá xe liên lạc khi còn kịp',['Vy','Chúng đang gọi tiếp viện! Xe liên lạc đậu giữa bến, có cột ăng ten.']]}
// The bang is heard by all of them.
const HEARD = {goal:'Hạ toán lính chạy tới chỗ nổ',force:{waves:1,shooters:2,skill:.82,roles:['rush']},lines:[['Vy','Cả bến nghe thấy rồi! Một toán đang chạy tới, nấp sau thùng hàng mà đánh!']]}
const raid = (k, a, b) => [
  {kind:'break',save:true,timed:true,roll:['raid',k],goal:FIRST[a][0],place:a,what:a,on:AT[a],gift:{kind:'tnt',id:'port-'+k},wake:HEARD,lines:[
    ['Vy','Đừng đánh cả bến, chúng đông lắm. Đi vòng, phá đúng thứ cần phá thôi.'],FIRST[a][1],
    ['Vy','Trong thùng gần anh có TNT. Tới sát nơi, bấm 7 để đặt, rồi chạy. Anh có năm giây.']]},
  {kind:'break',save:true,roll:['raid',k],limit:[170,205],goal:THEN[b][0],place:b,what:b,on:AT[b],gift:{kind:'tnt',id:'port-again-'+k},force:{waves:1,shooters:2,skill:.84,roles:['rush','bomber','medic']},lines:[
    ['Cắt','Năm giây là nhiều.'],THEN[b][1]]}]

// Before the pier, where boats always lie: whoever falls out on the river
// comes back to it, never to open water.
const MOLE = {position:[78,-19.1,-1986],yaw:0,pitch:0}

export const three = {
  title:'Bến du thuyền', number:3, left:'Còn 52 giờ', next:'Chương 4: Cuốn sổ', post:'m', base:PORT, from:[48,-1850], knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, houses:[BOATHOUSE],
  // The boathouse is shut (locks.js); to break in is to choose them.
  locks:[{id:'boatmen',place:'boatmen',look:'wood',key:'boatmen',when:{port:['boatmen',null]},
    early:{bell:'boatmen-early',before:now => (now.facts.port ?? null) === null,facts:() => ({port:'boatmen'}),lines:() => [['Vy','Hai người lái thuyền bị nhốt trong đó! Đã động tới thì phải cứu họ, tàu đạn đành để nó đi.']]}}],
  friend:{place:'boatmen',yaw:.3,seed:33}, friends:[{place:'boatmen',yaw:-.5,seed:47,dx:1.5,dz:.4}],
  beats:[
    {kind:'talk',when:HA,lines:[
      ['Vy','Cắt, tin xấu. Chúng biết Lâm mất rồi, nên đang lùng bắt những người từng đo cùng anh ấy.'],
      ['Cắt','Lâm chết vì đạn của tôi, Vy. Không phải của chúng.'],
      ['Vy','Tôi biết. Chúng vừa áp giải một kỹ sư qua Bến du thuyền, ngay trước mặt anh. Đừng để mất thêm ai.']]},
    {kind:'talk',when:{...LAM,route:['river',null]},lines:[
      ['Vy','Cắt, tin xấu. Thuyền chở Lâm bị chặn giữa sông. Tôi nhảy xuống nước nên thoát được.'],
      ['Cắt','Còn Lâm?'],
      ['Vy','Chúng bắt rồi. Chúng kéo chiếc thuyền về Bến du thuyền, ngay trước mặt anh.']]},
    {kind:'talk',when:{...LAM,route:'road'},lines:[
      ['Vy','Cắt, tin xấu. Xe chở Lâm bị chặn ở đầu cầu. Tôi lăn xuống bờ sông nên thoát được.'],
      ['Cắt','Còn Lâm?'],
      ['Vy','Chúng bắt rồi, đưa qua Bến du thuyền. Đường bộ ồn quá, cả bến biết ta tới.']]},
    // He came by the street with half of them behind him: they are awake.
    {kind:'go',save:true,when:{route:['river',null]},patrol:1,goal:'Lẻn vào Bến du thuyền',place:'entry',on:quay(28,-1902),within:8,lines:[
      ['Vy','Chúng đi tuần theo tốp ở lối vào. Nấp cho qua, hoặc hạ cả tốp.']]},
    {kind:'go',save:true,when:{route:'road'},patrol:2,goal:'Vào Bến du thuyền',place:'entry',on:quay(28,-1902),within:8,lines:[
      ['Vy','Hai tốp đi tuần ở lối vào, chúng đang đề phòng. Nấp cho qua thì hơn.']]},
    ...raid(0,'oil','ammo'),...raid(1,'ammo','aerial'),...raid(2,'aerial','oil'),

    {kind:'go',save:true,limit:[190,220],alone:1.4,goal:'Gỡ bom cạnh sà lan',place:'bomb',prop:'bomb',on:quay(63,-1977),within:3.4,lines:[
      ['Vy','Cắt! Chúng dồn dân lên sà lan cạnh cầu tàu, rồi gài bom ngay mép bến để xoá dấu vết!'],
      ['Vy','Đồng hồ đang chạy. Mười hai người trên đó. Nhanh lên!']]},
    {kind:'solve',save:true,timed:110,riddle:'bomb',level:1,least:70,goal:'Gỡ bom cạnh sà lan',place:'bomb',panel:'desk',panelProp:'panel',panelOn:quay(50,-1958),force:{waves:1,shooters:1,skill:.8,size:3},facts:{barge:'saved'},
      stake:{name:'Bom ở sà lan',won:'Mười hai người sống, họ tiếp tế cho bạn về sau.',lost:'Mười hai người chết, không còn ai tiếp tế, lính tuần đông hơn.',later:'chương 5, 6, 7'},
      lines:[
      ['Vy','Bảng hướng dẫn nằm ở trạm điều khiển, cách đó một đoạn. Người ở bom tả, người ở bảng đọc.']],
      fail:{facts:{barge:'lost'},lines:[['Cắt','Lùi lại! Nằm xuống!'],['Vy','Sà lan... mất rồi. Mười hai người. Chúng sẽ phải trả lời chuyện này.']]}},
    {kind:'talk',when:{barge:'saved'},lines:[['Người lái đò','Mười hai người, đủ cả! Để chúng tôi tản ra báo tin, anh cứ đi trước.']]},

    {kind:'choose',id:'port',save:true,quiet:'boatmen-early',goal:'Chọn việc phải làm ngay',options:[
      {id:'boatmen',title:'Cứu hai người lái thuyền',text:'Chúng sắp xử họ trong nhà thuyền. Họ biết mọi lối đi trên sông.'},
      {id:'ship',title:'Đánh chìm tàu đạn',text:'Tàu sắp rời bến. Nó đi được thì các chốt phía sau sẽ đầy đạn.'}]},
    {kind:'clear',save:true,when:{port:'boatmen'},captors:4,limit:[150,180],goal:'Cứu hai người lái thuyền',place:'boatmen',indoors:true,
      wake:{goal:'Chặn ca nô chở lính cập bến',force:{waves:1,shooters:2,skill:.84,roles:['rush','medic']},lines:[['Vy','Một ca nô chở lính vừa cập bến! Đừng cởi trói vội, chặn chúng ngoài cửa đã!']]},lines:[
      ['Vy','Họ ở nhà thuyền mái xanh, phía tây bến. Cửa khoá, tên mũ xanh dương canh ngoài giữ chìa. Nhanh lên!'],
      ['Vy','Có TNT thì phá cửa cho nhanh, nhưng cả trong lẫn ngoài đều nghe. Ngắm kỹ, đừng bắn trúng họ.']]},
    {kind:'use',save:true,when:{port:'boatmen'},goal:'Cởi trói cho họ',place:'boatmen',time:3,within:3.2,facts:{boatmen:'saved',arms:'loose'},lines:[
      ['Người lái thuyền','Bạn anh còn sống! Tên sĩ quan của chúng giữ giấy chuyển tù, hắn đang ra ca nô.',LAM],
      ['Người lái thuyền','Chúng vừa chở một cô kỹ sư đi! Tên sĩ quan giữ giấy chuyển tù, hắn đang ra ca nô.',HA]]},
    {kind:'talk',when:{port:'boatmen',family:'saved'},gift:{kind:'rocket',id:'port-kin'},lines:[
      ['Người lái thuyền','Em gái tôi kể rồi, anh cứu cả nhà nó. Cầm lấy thùng này, tôi giấu của chúng đấy.']]},
    {kind:'break',save:true,when:{port:'ship'},limit:[150,180],goal:'Đánh chìm tàu đạn',place:'ship',what:'ship',on:quay(38,-1990.4),gift:{kind:'tnt',id:'port-s'},force:{waves:1,shooters:2,skill:.84,roles:['rush','bomber']},facts:{boatmen:'lost',arms:'sunk'},lines:[
      ['Vy','Tàu nổ máy rồi! Đặt TNT ở mép bến, cạnh thân tàu, trước khi nó tách bến.'],
      ['Vy','Cả một toán lính bốc vác đang chạy lại, chúng không để anh yên đâu!']]},
    {kind:'talk',when:{port:'ship'},lines:[
      ['Vy','Nó chìm rồi. Còn hai người lái thuyền... tôi mất tín hiệu của họ.'],
      ['Vy','Khoan, có tên sĩ quan chạy ra ca nô. Hắn cầm giấy chuyển tù, có tên Lâm!',LAM],
      ['Vy','Khoan, có tên sĩ quan chạy ra ca nô. Hắn cầm giấy chuyển tù của người vừa bị bắt!',HA]]},

    {kind:'fight',save:true,limit:[150,180],goal:'Quét sạch cầu tàu trước khi hắn đi xa',gift:{kind:'rocket',id:'port-r'},force:{waves:1,size:5,shooters:2,skill:.86,roles:['captain','rush','bomber','medic']},lines:[
      ['Vy','Chúng chặn đường ra cầu tàu. Phá nhanh, ca nô của hắn sắp nổ máy!']]},
    {kind:'break',save:true,limit:[150,180],goal:'Phá cổng cầu tàu, đuổi theo tên sĩ quan',place:'pier',what:'pier',on:quay(78,-1988.4),gift:{kind:'tnt',id:'port-p'},force:{waves:1,size:3,shooters:2,skill:.86,roles:['rush']},lines:[
      ['Vy','Cổng cầu tàu bị hàn kín. Dùng TNT, hạ mấy tên chặn hậu, rồi nhảy lên chiếc ca nô nào cũng được!']]},
    ...RUNS.map((way,k) => ({kind:'chase',save:true,back:MOLE,roll:['escape',k],goal:'Đuổi theo ca nô của tên sĩ quan',quarry:{who:'boat',way,load:'Vớt cặp giấy của tên sĩ quan'},facts:{proof:'+1'},lines:[
      ['Vy','Hắn chạy rồi! Lên ca nô, bám theo cho máy hắn đuối, rồi đâm thẳng vào hắn!'],
      ['Vy','Cặp giấy có lớp chống nước. Thuyền hắn chìm thì nó sẽ nổi lên.']],
      at:[[.4,['Cắt','Hắn quen sông này. Tôi cũng vậy.']],[.75,['Vy','Đừng để hắn tới khúc quanh, bên kia là vùng của chúng!']]]})),
    {kind:'clear',save:true,back:MOLE,patrol:1,captors:6,shields:1,goal:'Cập bờ phía tây, dọn sạch bãi cát',place:'beach',on:quay(-195,-1950),lines:[
      ['Cắt','Có giấy rồi: "Kỹ sư Lâm, chuyển lên lâu đài, giữ sống tới khi có cuốn sổ".',LAM],
      ['Vy','Vậy là Lâm còn sống. Vào bãi cát phía tây đi, nhưng chúng đang giữ bãi. Dọn sạch rồi hãy lên.',LAM],
      ['Cắt','Có giấy rồi: "Kỹ sư Hà, chuyển lên lâu đài thay cho Lâm, giữ sống tới khi có cuốn sổ".',HA],
      ['Vy','Hà đo cùng Lâm. Vậy là cô ấy còn sống. Vào bãi cát phía tây đi, chúng đang giữ bãi. Dọn sạch rồi hãy lên.',HA]]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Kyoto nằm sau Chốt B. Cuốn sổ trước, rồi tới Lâm.',LAM],
      ['Cắt','Tôi hứa với anh ấy là đi được.',LAM],
      ['Vy','Vậy thì giữ lời. Nhưng phải có cuốn sổ, nếu không cứu ra cũng chẳng ai tin anh ấy.',LAM],
      ['Vy','Kyoto nằm sau Chốt B. Lấy cuốn sổ Lâm để lại trước, rồi tới Hà.',HA],
      ['Cắt','Lâm thì tôi không đưa ra được. Hà thì phải được.',HA],
      ['Vy','Vậy phải có cuốn sổ. Không có nó, cứu ra cũng chẳng ai tin cô ấy.',HA]]}
  ]
}
// They sit bound till someone cuts them loose, and have left by the time he is
// after the officer.
const freed = three.beats.findIndex(b => b.kind === 'use' && b.place === 'boatmen')
for (const f of [three.friend,...three.friends]) Object.assign(f,{hide:three.beats.flatMap((b,k) => k <= freed || b.kind === 'fight' ? [k] : []),gone:three.beats.findIndex(b => b.kind === 'chase'),bound:freed})
