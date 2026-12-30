// Chapter 5, "Đảo San Hô": over the river to the coral island, a landing the
// dice choose, and then room by room: the prison, two bombs in two places
// under one clock (`twin`, director.js), and the time to get one of the two
// engineers out, not both. Which guardhouse has whom, and the way off the
// island, are the dice's too. Where Hà is held in the castle (`held`, saga.js)
// it is another who knows transmitters, Nguyệt, who sits here in her place. Among
// those held in the prison is Mẫn, who kept the measurements: if the bombs go up
// he dies at the door he holds open for the others. See one.js and director.js for how a chapter is
// written; isle.js for the ground, quarters.js for the rooms.
import {ADRIFT,BOATMAN,BOATS,BREAKS,CAPTIVES,CELL,EAST,GATE,HEAD,HELD,HIDDEN,HOUSES,LANDINGS,PIER,PORCH,PRISON_ROOMS,RUNS,SEA,START,STATION,WATCH,WEST,WORKS} from './isle.js'
import {HA,LAM} from './saga.js'
import {createQuarters} from './quarters.js'
import {createStealth} from './stealth.js'
import {met} from './director.js'

const ashore = ([x,z,y]) => ({position:[x,y+.1,z],yaw:HEAD.yaw,pitch:.04})
const WAYS = [
  ['Đổ bộ qua cầu tàu',['Vy','Cầu tàu có hai tốp canh. Men theo từng đống bao cát mà vào.',{brother:['bound','dead',null]}],9,['Vy','Cầu tàu chỉ còn một tốp. Men theo từng đống bao cát mà vào.',{brother:'friend'}]],
  ['Đổ bộ lên bãi tây',['Vy','Cầu tàu đông quá. Vòng sang trái, cho ca nô trườn lên bãi tây.'],10],
  ['Đổ bộ lên bãi đông',['Vy','Cầu tàu đông quá. Vòng sang phải, cho ca nô trườn lên bãi đông.'],10]]
// Who can be got out: Hà, who knows transmitters, or Nguyệt where Hà is held
// elsewhere; or Tín, who knows the grid.
const HAS = {id:'radio',when:LAM,name:'kỹ sư Hà',says:'Kỹ sư Hà',place:'ha',word:'Tôi dựng được máy phát từ đồ bỏ đi. Cần nói cho cả nước nghe, cứ gọi tôi.',ate:'Câu đó của Lâm mà. Chuyện gì tôi cũng cãi anh ấy, trừ câu đó.'}
const NGUYET = {id:'radio',when:HA,name:'kỹ sư Nguyệt',says:'Kỹ sư Nguyệt',place:'nguyet',word:'Máy phát hỏng tới mấy tôi cũng làm cho kêu được. Cần nói cho cả nước nghe, cứ gọi tôi.',ate:'Chưa. Hồi trước Lâm cũng hay hỏi câu đó.'}
const TIN = {id:'power',when:{},name:'kỹ sư Tín',says:'Kỹ sư Tín',place:'tin',word:'Lưới điện là tôi vẽ, cầu dao nào cũng mang tên mèo của con gái tôi. Cứ hỏi tôi.',ate:'Chưa. Anh nói y như Lâm.'}
// What he is told of them on the way over: by Vy, or, she having nothing to say
// to him, by himself.
const VOICE = [['Vy',{brother:['friend','bound',null]}],['Cắt',{brother:'dead'}]]
const OF_THEM = VOICE.flatMap(([who,when]) => [
  [.12,[who,'Hà mà thấy ai làm tròn một số lẻ là cãi tới cùng. Lần nào cũng đúng.',{...when,...LAM}]],
  [.12,[who,'Nguyệt hay nói chuyện với máy. Mở nắp máy nào cũng xin lỗi nó trước.',{...when,...HA}]],
  [.12,[who,'Còn Tín đặt tên cầu dao theo mấy con mèo của con gái.',when]]])
// Someone on the enemy's wave, whom he knows by how he speaks.
const DEEP = [[.5,['Giọng trầm','Gió đông, ba mét. Biển lặng. Chưa thấy ai.']],[.52,['Vy','Sóng của chúng đấy. Anh quen giọng này à?',VOICE[0][1]]],[.54,['Cắt','...Lo lái thuyền đã.',VOICE[0][1]]],[.54,['Cắt','...Đọc gió bằng miệng.',VOICE[1][1]]]]
const WHO = [HAS,NGUYET,TIN], here = (p, facts) => met(p.when,facts)
// Where she is held, by the dice: 0, she in the west and he in the east.
export const heldIn = (id, k) => (id === 'radio') === (k === 0) ? 'w' : 'e'
const rescue = ({id,when,name,says,place}, k) => {
  const side = heldIn(id,k), west = side === 'w'
  return [
    {kind:'break',save:true,unless:side+'-clear',when:{...when,engineer:id},roll:['held',k],limit:[215,245],force:{waves:1,size:5,shooters:2,skill:.88,roles:['rush','medic']},what:west ? WEST : EAST,part:'Còn phòng',goal:'Đánh vào '+(west ? 'nhà phía tây' : 'nhà phía đông')+', cứu '+name,gift:{kind:'flash',id:'isle-house-'+place+k},lines:[
      ['Vy',(west ? 'Nhà phía tây, bốn phòng.' : 'Nhà phía đông, bốn phòng.')+' Chúng có lệnh bắn người trước khi rút, và một toán nữa đang chạy tới!'],
      ['Vy','Cửa khoá, tên mũ xanh dương canh trước cửa giữ chìa. Gần đó có thùng TNT, muốn nhanh thì phá.'],
      ['Cắt','Vào nhanh, nhưng đừng bắn bừa. Người mình ở phòng trong cùng.']]},
    {kind:'use',save:true,when:{...when,engineer:id},roll:['held',k],goal:'Cởi trói cho '+name,place,on:HELD[side],time:3,within:3.2,lines:[
      [says,'Lâm bị đưa lên lâu đài. Chúng tôi từng lắp máy đo ở đó.',LAM],
      [says,'Hà bị đưa lên lâu đài. Chúng tôi từng lắp máy đo ở đó.',HA],
      [says,'Sân nhỏ phía tây có đoạn tường nứt, dấu vàng. Thuốc nổ là đổ.']]}]
}
// Whom they hold at either end, and whether they still do: once the squad goes
// for one of them, the other is taken away.
const heldAt = (side, now) => WHO.find(p => here(p,now.facts) && heldIn(p.id,now.run.rolls.held ?? 0) === side)
const still = side => now => !now.facts.engineer || now.facts.engineer === heldAt(side,now)?.id
// To break in at one end is to choose whom to go for; Vy says so at the door.
const either = side => ({id:side,house:HOUSES.find(h => h.id === side),look:'iron',key:side+'-guard',team:{place:side+'-guard',on:PORCH[side],captors:2,shields:0},rooms:side === 'w' ? WEST : EAST,places:WHO.map(p => p.place),when:still(side),
  near:() => [['Vy','Khoan! Hai kỹ sư bị nhốt ở hai đầu đảo. Phá nhà này là nhà kia đưa người đi ngay, chỉ kịp cứu một.']],
  early:{bell:'engineer-early',before:now => !now.facts.engineer,facts:now => ({engineer:heldAt(side,now).id}),
    lines:now => [['Vy','Nhà bên kia nghe động rồi, chúng đang đưa người kia ra ca nô. Vậy là ta chọn '+heldAt(side,now).name+'.']]}})
// What became of the one they could not go for.
const left = ({id,when,says,word}, bombs) => ({kind:'talk',when:{...when,engineer:id,bombs},lines:[
  [says,word],
  ...WHO.filter(o => o.id !== id).map(o => ['Vy',bombs === 'clear' ? 'Ca nô chở '+o.name+' vừa rời đảo. Còn sống, nhưng ta không đuổi kịp.' : 'Còn '+o.name+'... tôi nghe thấy tiếng súng ở nhà bên kia. Muộn rồi.',o.when]),
  ['Cắt','Đi thôi. Chuyện đó tôi mang theo.']]})
// What the ledger tells of the hours before the prison, and how many teams walk
// about there: without it one; burnt, the two of WATCH (isle.js), who are always there.
const HOURS = [
  ['read',0,['Cắt','Theo tờ ca gác kẹp trong sổ, giờ này không có tốp nào đi tuần. Chỉ còn toán gác cửa.'],['Vy','Vậy đi thẳng tới nhà giam ở giữa đảo, tường bê tông, không mái.']],
  [null,1,['Vy','Nhà giam ở giữa đảo, tường bê tông, không mái. Một toán gác cửa trước, một toán đi tuần.']],
  ['lost',0,['Vy','Nhà giam ở giữa đảo. Cuốn sổ cháy nên chúng biết ta sẽ tới đây: có tới hai toán đi tuần.']]]
// Who comes where he was done sooner than anyone would think (`wake`, director.js).
const HEARD = {goal:'Đánh lui toán chạy lên từ bờ',force:{waves:1,size:4,shooters:2,skill:.88,roles:['rush']},lines:[
  ['Vy','Chúng nghe tiếng súng rồi, một toán đang chạy lên từ bờ! Hạ chúng đã rồi hãy vào nhà giam!']]}
const TRACED = {goal:'Giữ ca nô, hạ toán đuổi theo',force:{waves:1,size:4,shooters:2,skill:.9,roles:['rush','bomber']},lines:[
  ['Cắt','Toán trong trại bám tới nơi rồi. Hạ chúng, không thì chúng bắn thủng ca nô.']]}
// Off the island: through those who shut the way to the shore, and then to a
// boat hidden behind the bar, which they have found; or, with the same clock
// running, to the jetty.
const ring = loose => ({kind:'fight',save:true,when:{arms:loose ? 'loose' : ['sunk',null]},limit:[195,225],alone:1.15,goal:'Phá vòng vây, mở đường ra bờ',gift:{kind:loose ? 'rocket' : 'grenade',id:'isle-out'+loose},
  force:{waves:2,size:loose ? 6 : 5,shields:1,shooters:2,skill:.9,roles:loose ? ['captain','rush','bomber','bomber','medic'] : ['captain','rush','medic']},lines:[
    ['Vy','Chúng chặn hết lối ra bờ, và sắp phá ca nô! Đánh thủng một phía mà ra!'],
    ...loose ? [['Cắt','Lựu đạn ở đâu ra lắm thế?'],['Vy','Từ con tàu đạn ta để thoát ở bến.']] : []]})
const flight = (k, loose) => k === 0 ? {kind:'clear',save:true,roll:['off',0],when:{arms:loose ? 'loose' : ['sunk',null]},limit:[160,190],captors:loose ? 5 : 4,shields:loose ? 1 : 0,goal:'Chiếm ca nô giấu ở doi cát, rời đảo',place:'hidden',on:HIDDEN,wake:TRACED,gift:{kind:'grenade',id:'isle-h'+loose},lines:[
  ['Vy','Chúng phá ca nô ở cầu tàu rồi! Cuối doi cát phía tây còn hai chiếc giấu sẵn. Chạy!'],
  ['Vy','Có một toán vừa tìm ra chỗ đó. Hạ chúng trước khi chúng đục thuyền!']]} : ({kind:'go',save:true,timed:60,roll:['off',k],when:{arms:loose ? 'loose' : ['sunk',null]},goal:'Chạy ra đầu cầu tàu',place:'pier',on:PIER,within:9,
  force:{waves:1,size:loose ? 5 : 4,shooters:2,skill:.9,roles:loose ? ['rush','bomber'] : ['rush']},lines:[
    ['Vy','Còn ca nô ở đầu cầu tàu. Chạy, đừng đứng lại đánh!']]})

export const five = {
  title:'Đảo San Hô', number:5, left:'Còn 35 giờ', next:'Chương 6: Đường lên núi', post:'b', held:true, start:START, boats:BOATS, knows:['grenade','rocket'],
  works:WORKS, traces:[{kind:'boat',...ADRIFT,when:{arms:'loose'}}], breaks:BREAKS, scene:env => isleScene(env),
  // The prison and both guardhouses are shut, and manned from the landing on
  // (locks.js, quarters.js).
  locks:[{id:'prison',house:HOUSES[0],look:'iron',key:'gate',step:'gate',team:{place:'gate',on:GATE,captors:4,shields:1},rooms:PRISON_ROOMS,places:['captives'],hint:'Toán trưởng trước cửa chính giữ chìa'},either('w'),either('e')],
  friend:{place:'ha',yaw:.43,seed:58}, friends:[{place:'nguyet',yaw:.43,seed:84},{place:'tin',yaw:.1,seed:71},{place:'captives',yaw:.9,seed:46},{place:'captives',yaw:.3,seed:53,dx:1.3,dz:.5},{place:'boatman',yaw:-2.2,seed:33}],
  beats:[
    {kind:'talk',when:{boatmen:'saved'},gift:{kind:'tnt',id:'isle-kin'},place:'boatman',on:BOATMAN,lines:[
      ['Người lái thuyền','Tôi chở anh tới đây là hết nước sâu rồi. Hai ca nô kia anh lấy mà đi.'],
      ['Người lái thuyền','Anh cứu mạng tôi. Thùng này tôi lấy của chúng, anh cầm theo.'],
      // One thing he asks or tells of, never both (traces.js).
      ['Người lái thuyền','Em gái tôi ở khu phố trống. Anh có gặp nhà nó không?',{family:'lost'}],
      [null,'',{family:'lost'},{for:3}],
      ['Người lái thuyền','Sáng nào bà Sáu bán cháo cũng chèo qua đây. Sáng nay không thấy.',{family:['saved',null]}],
      ['Vy','Hai người đo cùng Lâm, kỹ sư Hà và kỹ sư Tín, bị giam trên đảo kia.',LAM],
      ['Vy','Hai người từng đo cùng Lâm, kỹ sư Tín và kỹ sư Nguyệt, bị giam trên đảo kia.',HA]]},
    {kind:'talk',when:{boatmen:['lost',null]},lines:[
      ['Cắt','Không còn ai lái thuyền giúp ta nữa. Tôi tự đi.'],
      ['Vy','Hai người đo cùng Lâm, kỹ sư Hà và kỹ sư Tín, bị giam trên đảo trước mặt anh.',LAM],
      ['Vy','Hai người từng đo cùng Lâm, kỹ sư Tín và kỹ sư Nguyệt, bị giam trên đảo trước mặt anh.',HA]]},
    {kind:'talk',when:{brother:'friend'},tune:'ut',lines:[
      ['Vy','Út đó. Em lại sợ à?',null,{for:4}],
      ['Em trai Vy','Có chút xíu. Anh Cắt, em cho tốp thứ hai nghỉ rồi, trên bờ còn một tốp thôi.']]},
    {kind:'talk',when:{brother:'dead'},lines:[
      ['Cắt','Sáng nay cô không hát.'],[null,'',null,{for:3}],['Vy','Hai tốp canh trên bờ. Hết.']]},
    {kind:'talk',when:{brother:'bound'},lines:[
      ['Vy','Tôi gọi Út ba lần, lần nào nó cũng tắt máy. Hai tốp canh trên bờ, tự anh lo.']]},
    // The twelve of chapter 3: gone, there is no one on the river to say who comes.
    {kind:'talk',when:{barge:'lost'},lines:[
      ['Vy','Không còn ai ngoài sông báo tin cho ta. Trên bờ còn một tốp nữa, tôi mới thấy.']]},
    ...WAYS.map(([goal,line,within,...more],k) => ({kind:'go',save:true,watch:true,back:k ? ashore(LANDINGS[k]) : HEAD,roll:['land',k],goal,place:'shore',on:LANDINGS[k],within,at:[...OF_THEM,...DEEP],lines:[line,...more]})),
    {kind:'talk',when:{barge:'saved'},gift:{kind:'cover',id:'isle-barge'},lines:[
      ['Người lái đò','Đêm qua chúng tôi chèo ra bãi, giấu cho anh một thùng. Mười hai người góp, tôi đếm hai lần.'],
      ['Người lái đò','Cái anh to con ở bến chèo giúp cả đêm. Ăn hết phần ba người.',{ken:'spared'}]]},
    // The hours of the watch lay in the ledger: whole, half burnt, or never found.
    ...HOURS.map(([book,patrol,...lines]) => ({kind:'clear',save:true,watch:true,captors:4,shields:1,patrol,when:{book},goal:'Mở đường vào nhà giam',wake:HEARD,place:'gate',on:GATE,gift:{kind:'grenade',id:'isle-'+(book ?? 'none')},lines:[...lines,
      ['Vy','Cửa nào cũng khoá. Tên mũ xanh dương trước cửa chính giữ chìa: hạ hắn, lấy chìa mà mở.'],
      ['Vy','Gấp thì dùng TNT phá cửa, nhưng cả bên trong lẫn bên ngoài đều nghe thấy.']]})),
    {kind:'break',save:true,unless:'prison-clear',what:PRISON_ROOMS,part:'Còn phòng',goal:'Dọn nhà giam, từng phòng một',gift:{kind:'flash',id:'isle-r'},force:{waves:1,size:4,shooters:2,skill:.86,roles:['rush','medic']},lines:[
      ['Vy','Sáu phòng, thông nhau. Trong thùng có lựu đạn choáng: ném vào phòng trước, rồi mới vào.'],
      ['Vy','Toán ngoài bãi nghe thấy rồi, chúng sẽ đánh vào sau lưng anh. Coi chừng cả bốn cửa!'],
      ['Vy','Phòng góc tây có dân bị nhốt. Bắn trúng họ thì hỏng hết.']]},
    {kind:'use',save:true,goal:'Cởi trói cho dân đảo',place:'captives',on:CAPTIVES,time:3,within:3.4,lines:[
      ['Người đánh cá','Bom! Một quả ngay phòng này, một quả ngoài trạm đo!'],
      ['Người đánh cá','Hai kỹ sư thì chúng nhốt riêng, mỗi người một nhà ở hai đầu đảo.'],
      ['Bác Mẫn','Tôi là Mẫn, ghi số đo ở đây mười một năm, chưa sót một giờ nào.'],
      ['Bác Mẫn','Cầm giúp tôi cây bút chì. Tôi ra giữ cửa cho họ, lát anh trả.']]},
    {kind:'solve',save:true,riddle:'bomb',level:1,limit:[155,185],goal:'Gỡ cả hai quả bom',place:'bomb',prop:'bomb',on:CELL,twin:{place:'bomb2',on:STATION,prop:'bomb2',name:'Quả bom'},force:{waves:2,size:3,shooters:2,skill:.86,roles:['rush']},gift:{kind:'grenade',id:'isle-b'},facts:{bombs:'clear',proof:'+1'},
      stake:{name:'Hai quả bom trên đảo',won:'Dân đảo sống, thêm một bằng chứng, và họ giúp lại bạn về sau.',lost:'Có người chết, số liệu mất hết, và lâu đài biết trước bạn tới.',later:'chương 6, 8'},
      lines:[
      ['Vy','Hai quả, chung một đồng hồ! Đông người thì chia ra, một mình thì gỡ lần lượt.'],
      ['Vy','Bảng hướng dẫn dán ngay trong nắp mỗi quả.']],
      fail:{facts:{bombs:'lost'},lines:[['Cắt','Không kịp rồi! Ra khỏi đây, nằm xuống!'],['Bác Mẫn','Ra hết đi! Cửa này tôi giữ cho.']]}},
    {kind:'talk',when:{bombs:'clear'},lines:[
      ['Vy','Cả hai im rồi. Máy trong trạm đo còn nguyên số liệu thật, tôi đang chép.'],
      ['Bác Mẫn','Bút chì của tôi đâu? Trễ bốn phút rồi, phải ghi bù.'],
      ['Cắt','Đây. Còn nguyên.'],
      ['Bác Mẫn','Đêm lụt tôi ghi bốn mươi cái tên. Chưa ai tới hỏi xin.']]},
    {kind:'fight',save:true,when:{bombs:'lost'},limit:[155,180],goal:'Giữ dân thoát ra bãi, hạ toán đuổi theo họ',gift:{kind:'grenade',id:'isle-l'},force:{waves:2,size:6,shooters:2,skill:.9,roles:['captain','rush','medic']},lines:[
      ['Vy','Dân chạy ra rồi, nhưng số liệu trong trạm đo mất hết. Chúng đang đuổi theo họ, chặn lại!']]},
    // Who is missing is seen once it is quiet; and then it stays so for a while.
    {kind:'talk',cut:true,when:{bombs:'lost'},lines:[
      [null,'',null,{for:2.5}],
      ['Người đánh cá','Ra được hết rồi. Chỉ có bác Mẫn... cửa sập khi bác ấy còn giữ.'],
      [null,'',null,{for:3}],
      ['Cắt','Tôi còn cầm cây bút chì của bác ấy.'],
      [null,'',null,{for:6}]]},
    ...[HAS,NGUYET].map(p => ({kind:'choose',id:'engineer',save:true,quiet:'engineer-early',when:p.when,goal:'Chỉ kịp cứu một người',options:[
      {id:'radio',title:'Cứu '+p.name,text:'Giỏi máy phát sóng. Sau này cần đưa tin lên tháp thì có cô ấy.'},
      {id:'power',title:'Cứu kỹ sư Tín',text:'Rành lưới điện. Sau này vào thành phố mất điện thì có anh ấy.'}]})),
    ...WHO.flatMap(p => [0,1].flatMap(k => rescue(p,k))),
    ...WHO.flatMap(p => ['clear','lost'].map(b => left(p,b))),
    ring(false),ring(true),
    ...[0,1,2].flatMap(k => [flight(k,false),flight(k,true)]),
    {kind:'go',timed:true,roll:['off',0],goal:'Chiếm ca nô giấu ở doi cát, rời đảo',place:'sea',on:SEA,within:44,lines:[
      ['Cắt','Lên thuyền! Cúi đầu xuống!']]},
    ...RUNS.map((way,n) => ({kind:'chase',save:true,back:HEAD,roll:['off',n+1],goal:'Chặn ca nô của chỉ huy đảo',quarry:{who:'boat',way},lines:[
      ['Vy','Chỉ huy đảo phóng ca nô đi báo tin cho lâu đài! Lấy ca nô, chặn hắn lại!'],
      ['Cắt','Hắn định chạy vòng quanh đảo cho ta mất dấu. Bám theo cho máy hắn đuối, rồi đâm.']],
      at:[[.4,['Cắt','Hắn mà tới nơi thì Lâm bị chuyển đi mất.',LAM]],[.4,['Cắt','Hắn mà tới nơi thì Hà bị chuyển đi mất.',HA]],[.75,['Vy','Hắn ngoặt ra phía cửa sông rồi. Đâm vào mạn thuyền, kết thúc đi!']]]})),
    // One goes along in the boat, and is asked what Lâm used to ask.
    ...WHO.map(p => ({kind:'talk',cut:true,when:{...p.when,engineer:p.id},lines:[
      ['Cắt','Ngồi thấp xuống. Ăn sáng chưa?'],[p.says,p.ate]]})),
    {kind:'talk',cut:true,lines:[
      ['Vy','Lâm ở trong lâu đài trên núi. Đường lên đó phải qua Căn cứ C.',LAM],
      ['Vy','Hà ở trong lâu đài trên núi. Đường lên đó phải qua Căn cứ C.',HA],
      ['Cắt','Sân nhỏ phía tây, tường nứt, dấu vàng. Tôi nhớ rồi.'],
      ['Vy','Họ sẽ chờ anh ở cửa chính.']]},
    {kind:'talk',when:{brother:'dead'},lines:[
      [null,'',null,{for:3}],
      ['Vy','Phong bì tiền lợp mái đó... anh giữ giúp tôi.'],
      ['Cắt','Tôi giữ.']]}
  ]
}
const {beats} = five, index = f => beats.findIndex(f)
const freed = index(b => b.place === 'captives'), solve = index(b => b.kind === 'solve'), out = index(b => b.roll?.[0] === 'off'), loosed = beats.findLastIndex(b => b.kind === 'use'), sea = index(b => b.place === 'sea'), inland = index(b => b.place === 'gate')
const bound = beats.flatMap((b,k) => k < out || b.force ? [k] : [])
for (const f of [five.friend,...five.friends]) {
  if (f.place === 'captives') Object.assign(f,{hide:beats.map((b,k) => k).filter(k => k <= freed || beats[k].force),gone:solve+1})
  else if (f.place !== 'boatman') f.hide = bound
  // Till they are cut loose, a round at them is paid for (houses.js).
  if (f.place !== 'boatman') f.bound = beats.findLastIndex(b => b.kind === 'use' && b.place === f.place)
}

// Seconds from the word that a bomb goes up till it does, and a little more
// for whoever is still beside it.
const FUSE = 5, GRACE = 4
// How far behind him one of the beach is let go.
const PAST = 34
/* The watch on the beach, one landing's alone; the rooms; who is where, for
   those who are to be seen there; and what follows on a bomb not done. */
export function isleScene(env) {
  const {crew,battle,wrecks,foes,say} = env
  const watch = createStealth(env,{teams:WATCH,spares:null})
  const rooms = createQuarters(env,{houses:HOUSES,held,left:(now,h) => h.id !== 'prison' && !still(h.id)(now),rush:id => ['r6','r3','w2','e2'].includes(id)})
  battle.guards = {get engaged() { return watch.engaged || rooms.engaged }}
  let fuse = -1
  const spot = ([x,z,y]) => ({x,y,z})
  // Bound and in the way of a stray round: the captives, then the engineers.
  function held(now) {
    const {captives} = now.places
    return [now.at <= freed && captives,...WHO.map(p => now.at <= loosed && now.places[p.place])].filter(Boolean)
  }
  function people(now) {
    const k = now.run.rolls.held ?? 0, pick = now.facts.engineer, exit = now.run.rolls.off ? PIER : HIDDEN, at = now.places
    if (now.at <= freed) at.captives = spot(CAPTIVES)
    for (const p of WHO) {
      const {id,place:name} = p, gone = !here(p,now.facts) || pick && pick !== id || now.at >= sea
      if (gone) delete at[name]
      else at[name] = now.at < out ? spot(HELD[heldIn(id,k)]) : {x:exit[0]+2.2,y:exit[2],z:exit[1]+1.4}
    }
  }
  function boom(dt, now) {
    if (now.facts.bombs !== 'lost' || now.broken.blown) { fuse = -1; return }
    if (fuse < 0) { fuse = 0; battle.news = {head:'Bom sắp nổ!',line:'Chạy ra xa ngay',time:3}; battle.told?.({news:{...battle.news},cue:'wave'}); say('wave') }
    fuse += dt
    const near = [CELL,STATION].some(([x,z]) => crew.off(x,z) < 11)
    if (fuse < FUSE || near && fuse < FUSE+GRACE) return
    now.broken.blown = now.broken.station = 1
    delete now.places.bomb
    delete now.places.bomb2
    for (const [x,z,y] of [CELL,STATION]) wrecks.burst(env.motor.position.clone().set(x,y+.8,z),1.5,0)
  }
  // Those of the other landings are not there; and one team fewer, where the
  // hours of the watch were told. Those of his own whom he got by unnoticed go
  // once he is inland and out of sight: there are bodies for twenty (../foes.js),
  // and the ones at the gate need theirs.
  function roster(now) {
    const land = now.run?.rolls?.land ?? 0
    for (const g of watch.list) { const t = WATCH[g.team]; if ((t.at ?? land) !== land || t.spare && now.facts?.brother === 'friend') g.down = true
      else if (t.at === land && now.at >= inland && !g.down && !watch.engaged && crew.off(g.x,g.z) > PAST && (!g.man?.on || g.man.dead || g.man.home !== g.home || g.man.calm && !g.man.seen)) { g.down = true; if (g.man?.on && !g.man.dead && g.man.home === g.home) foes.dismiss(g.man) } }
  }
  return {rooms,watch_:watch,
    step(dt, now, story) {
      roster(now)
      people(now)
      watch.step(dt,now,story)
      rooms.step(dt,now,story)
      story.toward = rooms.toward(now,story.beat) ?? null
      boom(dt,now)
    },
    reset(now) { watch.reset(now); rooms.reset(now); fuse = -1 },
    pack:() => watch.pack(),
    watch(dt, told, now, story) { watch.watch(dt,told); story.toward = rooms.toward(now,story.beat) ?? null }}
}
