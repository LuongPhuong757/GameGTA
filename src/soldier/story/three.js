// Chapter 3, "Bến du thuyền": Lâm was stopped on his way out; or, he being
// dead by the player's own fire (`held`, saga.js), engineer Hà taken in his
// stead, as the officer's papers tell. The marina where they hold what they
// took: one of its stores blown up, the dice say which; a
// barge with six people on it and a bomb beside it (folk.js); then the two
// boatmen or the ammunition ship, not both; and an officer (officer.js) who
// makes off over the river: his boat is rammed, or shot to pieces by a squad, goes up,
// and his case floats up to be fished out (../quarry.js, `load`). See one.js
// and director.js for how a chapter is written; marina.js for the ground. `breaks`: what TNT brings down; a beat of kind
// 'break' lasts till `what` of it is gone. One of kind 'clear': till those who
// stand guard at its place (`captors`, ../patrol.js) are down. `houses`: those
// one can walk into that are this chapter's alone: here the boathouse, where
// the boatmen are held (houses.js).
import {HA,LAM} from './saga.js'
import {overheard,tale} from './one.js'
import {scene} from './three-scene.js'
import {BOATHOUSE,BREAKS,PORT,RUNS,WORKS,quay} from './marina.js'

// What is to be blown up in the yard, by the dice: one of the three.
const AT = {ammo:quay(147,-1981.4),oil:quay(20,-1929.6),aerial:quay(74,-1951)}
const FIRST = {
  ammo:['Phá kho đạn',['Vy','Kho đạn ở sân phía đông, sát mép nước. Nổ cái đó thì cả bến phải chạy.']],
  oil:['Phá bồn xăng',['Vy','Bồn xăng ở sân phía tây. Nổ cái đó thì ca nô của chúng khỏi chạy xa.']],
  aerial:['Phá xe liên lạc',['Vy','Xe liên lạc đỗ giữa bến. Nổ cái đó thì chúng khỏi gọi được ai.']]}
// Who keeps the way in, by how he comes from chapter 2: by water; by the street
// with half of them behind him, so that they are awake; or by the street
// because the gates jammed, where they knew he would. With the radio of chapter
// 1 overheard there is a team less.
const ENTRY = [
  {when:{route:['river',null],canal:['open',null]},patrol:1,goal:'Lẻn vào Bến du thuyền',lines:[
    ['Vy','Chúng chỉ biết chiếc thuyền, chưa biết anh đã tới đây.',{route:'river',...LAM}],
    ['Vy','Chúng đi tuần theo tốp ở lối vào. Nấp cho qua, hoặc hạ cả tốp.']]},
  {when:{route:'road',canal:['open',null]},patrol:2,goal:'Vào Bến du thuyền',lines:[
    ['Vy','Hai tốp đi tuần ở lối vào, chúng đang đề phòng. Nấp cho qua thì hơn.']]},
  {when:{canal:'shut'},patrol:1,goal:'Vào Bến du thuyền',bar:{name:'entry-bar',n:4,shields:1,at:quay(28,-1899)},lines:[
    ['Vy','Cổng kênh kẹt nên chúng biết anh phải đến bằng đường này. Một tốp có khiên chặn sẵn lối vào.']]}]
const GONE = ['Vy','Tôi vừa nghe chúng gọi một tốp tuần ở lối vào đi chỗ khác. Vào ngay đi.']
// On their radio, on the way in: someone the squad once sat at table with.
const LAUGHS = [[.2,['Giọng cười','Ai còn bánh mì không? Bẻ đôi, tôi lấy nửa nhỏ thôi!']],[.25,['Vy','Sóng của chúng đấy. ...Cắt? Anh còn đó không?']],[.3,['Cắt','Còn. Đi tiếp.']]]
// Where they set out, if the lorry of chapter 1 got away: what it carried, on
// the pavement by the eating house at the corner, and the door beside it
// (traces.js). To be seen, and not told: the end of chapter 1 has told it.
export const TRACES = [{kind:'drums',x:69.6,z:-1853.4,yaw:-1.2,when:{family:'saved'}},{kind:'sealed',x:73.35,z:-1847.4,yaw:-Math.PI/2,when:{family:'saved'}}]
// The bang is heard by all of them.
const HEARD = {goal:'Hạ toán lính chạy tới chỗ nổ',force:{waves:1,shooters:2,skill:.82,roles:['rush']},lines:[['Vy','Cả bến nghe thấy rồi! Một toán đang chạy tới, nấp sau thùng hàng mà đánh!']]}
const raid = (k, a) => ({kind:'break',save:true,timed:true,roll:['raid',k],goal:FIRST[a][0],place:a,what:a,on:AT[a],gift:{kind:'tnt',id:'port-'+k},wake:HEARD,lines:[
  ['Vy','Cả bến đông lắm. Cho nổ một chỗ, chúng kéo hết đến đó thì anh mới qua được.'],FIRST[a][1]]})

// The six on the barge: the same task at the bomb and at its riddle.
const SIX = 'Gỡ bom cứu 6 người trên sà lan'

// Before the pier, where boats always lie: whoever falls out on the river
// comes back to it, never to open water.
const MOLE = {position:[78,-19.1,-1986],yaw:0,pitch:0}

export const three = {
  title:'Bến du thuyền', number:3, temper:overheard, left:'Còn 48 giờ', next:'Chương 4: Cuốn sổ', post:'m', base:PORT, from:[48,-1850], knows:['grenade','rocket'],
  works:WORKS, traces:TRACES, breaks:BREAKS, houses:[BOATHOUSE], scene,
  // The boathouse is shut (locks.js); to break in is to choose them.
  locks:[{id:'boatmen',place:'boatmen',look:'wood',key:'boatmen',when:{port:['boatmen',null]},
    early:{bell:'boatmen-early',before:now => (now.facts.port ?? null) === null,facts:() => ({port:'boatmen'}),lines:() => [['Vy','Hai người lái thuyền bị nhốt trong đó! Đã động tới thì phải cứu họ, tàu đạn đành để nó đi.']]}}],
  friend:{place:'boatmen',yaw:.3,seed:33}, friends:[{place:'boatmen',yaw:-.5,seed:47,dx:1.5,dz:.4}],
  beats:[
    // Six in the morning: he rang her every day at this hour (one.js, SIX),
    // and it is the hour at which the seventy-two are over: `left` of every chapter counts to it.
    {kind:'talk',when:HA,lines:[
      ['Vy','Sáu giờ sáng rồi.'],
      [null,'',null,{for:5}],
      ['Vy','Không ai gọi. ...Nghe đây. Chúng đang lùng bắt những người từng đo cùng Lâm.'],
      ['Vy','Chúng vừa áp giải một kỹ sư qua Bến du thuyền, ngay trước mặt anh.']]},
    // How it went is seen before this (film/taken.js), unless he left it out.
    {kind:'talk',when:{...LAM,route:['river',null]},lines:[
      ['Vy','Sáu giờ rồi. Máy không reo.'],
      ['Vy','Chúng bắt lại Lâm rồi, Cắt. Thuyền bị chặn, anh ấy bảo tôi nhảy trước.'],
      ['Vy','Tôi về lại phòng thu rồi. Chúng kéo chiếc thuyền về Bến du thuyền, ngay trước mặt anh.']]},
    {kind:'talk',when:{...LAM,route:'road'},lines:[
      ['Vy','Sáu giờ rồi. Máy không reo.'],
      ['Vy','Chúng chặn xe, bắt lại Lâm rồi, Cắt. Anh ấy bảo tôi chạy trước. Tôi về lại phòng thu rồi.'],
      ['Vy','Chúng đưa anh ấy qua Bến du thuyền. Đường bộ ồn quá, cả bến biết ta tới.']]},
    // What either way was worth, if it was his to choose: by water they know of
    // nobody (ENTRY); by road there is what was in the car.
    {kind:'talk',when:{...LAM,route:'road',canal:'open'},gift:{kind:'rocket',id:'port-road'},lines:[
      ['Vy','Được cái thùng tên lửa trên xe, tôi kịp đẩy xuống. Ngay gần anh đó.']]},
    ...ENTRY.flatMap(({when,patrol,goal,lines,...more}) => [[null,'lost'],'heard'].map(radio => ({kind:'go',save:true,when:{...when,radio},patrol:patrol-(radio === 'heard'),goal,place:'entry',on:quay(28,-1902),within:8,hush:true,at:LAUGHS,...more,lines:radio !== 'heard' ? lines : [...patrol > 1 || more.bar ? lines : lines.slice(0,-1),GONE]}))),
    raid(0,'oil'),raid(1,'ammo'),raid(2,'aerial'),

    // Her brother's tune, hummed as it should be. To the one who shot Lâm she
    // would not; he only hears it.
    {kind:'talk',hush:true,tune:'vy',lines:[
      ['Vy','♪ ♪ ♪',null,{for:4.4}],
      ['Vy','Bài thằng Út em tôi hay huýt lúc sợ. Lần nào nó cũng sai một nốt.',LAM],
      // What the night of the flood was, in the quiet, before Kền names it.
      ['Cắt','Đêm lụt năm ngoái, lính cũng huýt sáo cho đỡ sợ. Bốn mươi người không về.',LAM],
      ['Cắt','Vy, máy cô còn mở.',HA],
      ['Vy','...Bài thằng Út em tôi hay huýt lúc sợ. Lần nào nó cũng sai một nốt.',HA],
      ['Cắt','Đêm lụt năm ngoái, lính cũng huýt sáo cho đỡ sợ. Bốn mươi người không về.',HA],
      ['Vy','...Tắt đây.',HA]]},

    {kind:'go',save:true,limit:[190,220],alone:1.4,goal:SIX,place:'bomb',prop:'bomb',on:quay(63,-1977),folk:'aboard',within:3.4,lines:[
      ['Vy','Cắt! Sáu người không chịu đi, chúng bắt từng nhà, dồn lên sà lan. Cạnh đó có bom!'],
      ['Vy','Trên đó có ông cụ lái đò, đếm khách lúc nào cũng hai lần. Gỡ bom cứu họ đi!'],
      tale('Vy','Hết bảy mươi hai giờ, đài báo không còn ai là nhà nước ký. Đất về tay họ, khỏi phải đền.')]},
    {kind:'solve',save:true,timed:110,riddle:'bomb',level:1,least:70,goal:SIX,place:'bomb',folk:'aboard',panel:'desk',panelProp:'panel',panelOn:quay(50,-1958),force:{waves:1,shooters:1,skill:.8,size:3},facts:{barge:'saved'},
      stake:{name:'Bom ở sà lan',won:'Sáu người trên sà lan sống, họ tiếp tế cho bạn về sau.',lost:'Sáu người trên sà lan chết, không còn ai tiếp tế, lính tuần đông hơn.',later:'chương 5, 6, 7'},
      lines:[
      ['Vy','Bảng hướng dẫn gỡ bom ở trạm điều khiển gần đó. Người ở bom tả, người ở bảng đọc.']],
      fail:{facts:{barge:'lost'},lines:[['Cắt','Lùi lại! Nằm xuống!',null,{sets:'barge'}]]}},
    {kind:'talk',hush:true,when:{barge:'lost'},lines:[
      [null,'',null,{for:6}],
      ['Vy','Ông cụ đếm hai lần. Sáu người.'],
      [null,'',null,{for:4}]]},
    // They come off onto the quay to whoever is there, he counts them, and they go.
    {kind:'go',save:true,when:{barge:'saved'},folk:'ashore',goal:'Ra mép bến đón sáu người trên sà lan',place:'landing',on:quay(61,-1984),within:9,lines:[
      ['Vy','Bom tắt rồi! Họ đang lên bờ kìa, ra đón họ đi.']]},
    {kind:'talk',hush:true,when:{barge:'saved'},folk:'ashore',lines:[
      [null,'',null,{for:3}],
      ['Ông cụ lái đò','Năm, sáu. Tôi đếm hai lần rồi, đủ cả!'],
      ['Ông cụ lái đò','Chúng đến đúng từng nhà, chẳng nhầm cửa nào. Bảo đưa chúng tôi về với gia đình.'],
      ['Ông cụ lái đò','Có anh lính to con ném bánh mì xuống. Anh ta tưởng chúng tôi được về nhà thật.']]},

    {kind:'choose',id:'port',save:true,quiet:'boatmen-early',goal:'Chọn việc phải làm ngay',lines:[
      // Whom the ship will find on the river, if it gets away (coda.js).
      ['Vy','Tàu đạn sắp rời bến, súng trên tàu bắn cả thuyền dân. Bà cụ bán cháo còn neo ngoài đó.']],options:[
      {id:'boatmen',title:'Cứu hai người lái thuyền',text:'Chúng sắp xử họ trong nhà thuyền. Họ biết mọi lối đi trên sông.'},
      {id:'ship',title:'Đánh chìm tàu đạn',text:'Nó đi được thì bắn quét cả khúc sông, và các chốt phía sau sẽ đầy đạn.'}]},
    {kind:'clear',save:true,when:{port:'boatmen'},captors:4,limit:[150,180],goal:'Cứu hai người lái thuyền',place:'boatmen',indoors:true,
      wake:{goal:'Chặn ca nô chở lính cập bến',force:{waves:1,shooters:2,skill:.84,roles:['rush','medic']},lines:[['Vy','Một ca nô chở lính vừa cập bến! Đừng cởi trói vội, chặn chúng ngoài cửa đã!']]},lines:[
      ['Vy','Họ ở nhà thuyền mái xanh, phía tây bến. Nhanh lên, mà ngắm kỹ, đừng bắn trúng họ!']]},
    {kind:'use',save:true,when:{port:'boatmen'},goal:'Cởi trói cho họ',place:'boatmen',time:3,within:3.2,facts:{boatmen:'saved',arms:'loose'},lines:[
      tale('Người lái thuyền','Bạn anh còn sống! Tên sĩ quan giữ giấy ghi chỗ chúng đưa anh ấy tới. Hắn sắp ra ca nô!',LAM),
      tale('Người lái thuyền','Chúng vừa chở cô kỹ sư Hà đi! Tên sĩ quan giữ giấy ghi chỗ tới. Hắn sắp ra ca nô!',HA)]},
    {kind:'talk',hush:true,when:{port:'boatmen',family:'saved'},gift:{kind:'rocket',id:'port-kin'},lines:[
      ['Người lái thuyền','Em gái tôi kể rồi, anh cứu cả nhà nó. Cầm lấy thùng này, tôi giấu của chúng đấy.']]},
    {kind:'break',save:true,when:{port:'ship'},limit:[150,180],goal:'Đánh chìm tàu đạn',place:'ship',what:'ship',on:quay(38,-1990.4),gift:{kind:'tnt',id:'port-s'},force:{waves:1,shooters:2,skill:.84,roles:['rush','bomber']},facts:{boatmen:'lost',arms:'sunk'},lines:[
      ['Vy','Tàu nổ máy rồi! Đặt TNT ở mép bến, cạnh thân tàu, trước khi nó tách bến.']]},
    {kind:'talk',hush:true,when:{port:'ship'},lines:[
      ['Vy','Nó chìm rồi. Còn hai người lái thuyền... tôi mất tín hiệu của họ.'],
      ['Vy','Khoan, tên sĩ quan sắp ra ca nô. Hắn giữ giấy ghi chỗ chúng đưa Lâm tới!',LAM],
      ['Vy','Khoan, tên sĩ quan sắp ra ca nô. Hắn giữ giấy ghi chỗ chúng đưa kỹ sư Hà tới!',HA]]},

    // Kền, who was one of them (rival.js, ken.js). He was told that the boat only
    // took people home.
    {kind:'go',save:true,rival:'wait',mood:'tense',goal:'Ra cầu tàu, chặn tên sĩ quan giữ giấy tờ',place:'quayside',on:quay(78,-1958),within:9,lines:[
      ['Vy','Bến vắng hẳn. Trước cầu tàu chỉ còn một người, to như cái cửa.'],
      ['Giọng cười','Cắt! Biết ngay là cậu chưa chết mà. Đói không? Tôi còn nửa cái bánh mì.'],
      ['Cắt','...Kền.'],
      ['Cắt','Người của tổ tôi. Ăn chung mâm tám năm. Tôi tưởng anh ấy chết rồi.']]},
    {kind:'talk',rival:'wait',mood:'tense',lines:[
      ['Kền','Họ bảo tôi là cậu chết rồi. Người về báo nói chắc lắm.'],
      ['Cắt','Tránh ra, Kền. Tên sĩ quan ở sau lưng anh, tôi cần giấy tờ của hắn.'],
      ['Kền','Không được. Vợ con lính chết đêm lụt, Hoàn Cầu nuôi cả. Tôi hứa rồi.'],
      ['Kền','Đừng bắt tôi bắn cậu.']]},
    {kind:'boss',phase:1,save:true,timed:true,cut:true,goal:'Vượt qua Kền, kẻ giữ cầu tàu',place:'quayside',on:quay(78,-1964),gift:{kind:'rocket',id:'port-r'},lines:[
      ['Vy','Tấm chắn dày lắm! Nấp đi, đợi nòng súng bốc khói rồi bắn, hoặc vòng ra sau lưng!']],
      at:[[.34,['Kền','Ngày trước cậu nhắm khá hơn thế!']]]},
    {kind:'boss',phase:2,save:true,timed:true,cut:true,goal:'Hạ Kền để ra cầu tàu',place:'quayside',on:quay(78,-1964),lines:[
      ['Kền','Cậu lì thật. Thôi, bỏ cái khiên, đánh cho xong.'],
      ['Vy','Súng hắn ăn đạn từ cái thùng! Bắn cái thùng, đừng bắn hắn!']],
      at:[[.67,['Kền','Khoan... để tôi thở đã.']]]},
    {kind:'talk',rival:'down',mood:'sorrow',cut:true,lines:[
      [null,'',null,{for:2.4}],
      ['Cắt','Sáu người dân anh thấy lên sà lan, Kền. Chúng gài bom cạnh đó.'],
      ['Kền','...Chúng bảo chở họ về nhà. Tôi còn ném bánh mì xuống.'],
      [null,'',null,{for:2.4}]]},
    {kind:'talk',when:{barge:'saved'},rival:'down',mood:'tender',lines:[
      ['Cắt','Tôi gỡ bom kịp. Sáu người về cả rồi, ông lái đò đếm hai lần.'],
      ['Kền','Thế thì tôi không giữ cầu cho chúng nữa. Thằng sĩ quan ở sau cái cổng kia.'],
      ['Kền','Còn ai sai tôi thì tôi thề không nói rồi.'],
      ['Kền','Tôi đi tìm mấy người đó đây. Chắc họ còn đói.']]},
    {kind:'talk',when:{barge:'saved'},rival:'gone',mood:'tender',facts:{ken:'spared'},lines:[[null,'',null,{for:1.6}]]},
    {kind:'talk',when:{barge:'lost'},rival:'down',mood:'sorrow',lines:[
      ['Cắt','Tôi không gỡ kịp. Sáu người, không ai về cả.'],
      [null,'',null,{for:3}],
      ['Kền','Cậu tránh ra. Để tôi vào hỏi chúng một câu.']]},
    {kind:'talk',when:{barge:'lost'},rival:'gone',mood:'sorrow',lines:[[null,'',null,{for:3.2}]]},
    {kind:'talk',when:{barge:'lost'},rival:'dead',mood:'sorrow',cut:true,facts:{ken:'dead'},lines:[
      [null,'',null,{for:4}],
      ['Cắt','Anh ấy chưa hỏi xong câu nào. Chúng bắn rồi.'],
      [null,'',null,{for:3}],
      ['Cắt','Trong áo anh ấy còn nửa cái bánh mì, gói giấy cẩn thận.'],
      [null,'',null,{for:2}],
      ['Cắt','Nửa to.'],
      [null,'',null,{for:3}]]},
    // The officer runs for his boat behind the shut gate (officer.js): with the gate
    // gone it is after him at once, whoever is still ashore (`free`).
    {kind:'break',save:true,free:true,limit:[150,180],goal:'Phá cổng cầu tàu, tên sĩ quan đang chạy',officer:'runs',place:'pier',what:'pier',on:quay(78,-1988.4),gift:{kind:'tnt',id:'port-p'},force:{after:6,waves:1,size:3,shooters:2,skill:.86,roles:['rush']},lines:[
      ['Vy','Kìa, sau cổng! Tên sĩ quan đội mũ, ôm cặp giấy, đang chạy ra ca nô!'],
      ['Vy','Cổng hàn kín rồi. Phá cổng, rồi nhảy lên chiếc ca nô nào cũng được!']]},
    ...RUNS.map((way,k) => ({kind:'chase',save:true,back:MOLE,roll:['escape',k],goal:'Đuổi ca nô của tên sĩ quan, lấy cặp giấy',officer:'aboard',quarry:{who:'boat',way,waits:[12,45],board:'Lên ca nô, đuổi theo tên sĩ quan',name:'Ca nô của tên sĩ quan',load:'Vớt cặp giấy của tên sĩ quan'},facts:{proof:'+1'},lines:[
      ['Vy','Hắn đang nổ máy! Lên ca nô, bám theo cho máy hắn đuối, rồi đâm thẳng vào hắn!'],
      ['Vy','Giấy nằm trong cặp, có lớp chống nước. Thuyền hắn chìm thì cặp sẽ nổi lên.']],
      at:[[.75,['Vy','Đừng để hắn tới khúc quanh, bên kia là vùng của chúng!']]]})),
    // What was in his case; whoever falls over it does not have to go after him again.
    {kind:'talk',save:true,back:MOLE,hush:true,lines:[
      ['Cắt','Có giấy rồi: "Kỹ sư Lâm, chuyển lên lâu đài, giữ sống đến khi có cuốn sổ".',LAM],
      ['Vy','Vậy là biết Lâm ở đâu rồi! Đường lên đó phải qua bờ tây. Chúng giữ bãi cát, cập bờ dọn sạch đi!',LAM],
      ['Cắt','Có giấy rồi: "Kỹ sư Hà, chuyển lên lâu đài thay cho Lâm, giữ sống đến khi có cuốn sổ".',HA],
      ['Vy','Hà, người cãi Lâm từng số lẻ. Còn sống! Đường đến đó qua bờ tây, dọn sạch bãi cát đi.',HA]]},
    ...[[LAM,'Lâm'],[HA,'Hà']].flatMap(([whom,name]) => [[[null,'heard'],{patrol:1}],['lost',{patrol:2,inTurn:true}]].map(([radio,men]) => ({kind:'clear',save:true,back:MOLE,when:{...whom,radio},...men,captors:6,shields:1,goal:'Cập bờ phía tây, mở đường đến chỗ '+name,place:'beach',on:quay(-195,-1950),lines:[
      ['Vy','Chúng đổi sóng, tôi không nghe được gì. Hai tốp tuần trên bãi, xong tốp này là đến tốp kia.',{radio:'lost'}]]}))),
    {kind:'talk',cut:true,hush:true,lines:[
      ['Vy','Muốn chúng giữ Lâm sống thì phải có cuốn sổ trước. Nó ở khu Kyoto, sau Chốt B.',LAM],
      ['Vy','Lấy cuốn sổ Lâm để lại trước, rồi mới cứu được Hà. Nó ở khu Kyoto, sau Chốt B.',HA],
      ['Cắt','Lâm thì tôi không đưa ra được. Hà thì phải được.',HA],
      [null,'',HA,{for:3}],
      ['Vy','Sáu giờ sáng mai, anh gọi tôi đi. Đọc số gì cũng được.',HA]]}
  ]
}
// They sit bound till someone cuts them loose, and have left by the time he is
// after the officer.
const freed = three.beats.findIndex(b => b.kind === 'use' && b.place === 'boatmen')
for (const f of [three.friend,...three.friends]) Object.assign(f,{hide:three.beats.flatMap((b,k) => k <= freed || b.rival || b.kind === 'boss' ? [k] : []),gone:three.beats.findIndex(b => b.kind === 'chase'),bound:freed})
