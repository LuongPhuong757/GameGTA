// Chapter 2, "Nước đứng": to Venice, where Lâm is held in one of three houses
// about the market, the dice say which, by three teams: one goes about the
// square, one keeps the doors, one is inside with him. Cut loose he comes
// along to the canal gates, for a scheme, and out by water or by road. All
// that while the squad's own fire can kill him (ward.js); then he tells, or a
// paper on him does, where the ledger is, and they fight their way out
// without him. See one.js and director.js for how a chapter is written.
// `post`: the enemy's post on the way (../posts.js), which is to be got past
// and may be left alone. `on`: a place in the city, [x, z, y]. `works`: what
// the enemy has put up about the city; `ward`: who is to be brought out.
import {overheard,tale} from './one.js'
import {AMBUSH,GATE,MARKET,WORKS,venice} from './venice.js'

// Whom they hold where: the house (../rooms/plans.js), and what their own
// sheet says of it.
const HOUSES = [
  {house:'vetreria',told:'xưởng thuỷ tinh',goal:'Cứu Lâm trong xưởng thuỷ tinh'},
  {house:'osteria',told:'quán rượu',goal:'Cứu Lâm trong quán rượu'},
  {house:'tipografia',told:'nhà in',goal:'Cứu Lâm trong nhà in'}
]
// What chapter 1's radio is worth on the way: overheard, a team walks one round
// less, and none is a surprise (`overheard`); lost, one waits at the kerb for
// him instead of walking about, and about the square there is another after the
// first. Never more of them at once.
const ROAD = [{id:'',radio:[null,'heard'],patrol:1},{id:'-l',radio:'lost',sides:AMBUSH}]
const SQUARE = [{id:'',radio:null,patrol:1},{id:'-h',radio:'heard',patrol:0},{id:'-l',radio:'lost',patrol:2,inTurn:true}]
const BLIND = ['Vy','Tôi không nghe được sóng của chúng nữa. Cẩn thận, có thể có phục kích bên đường.',{radio:'lost'}]
// On the drive, while no one is after him.
const DRIVE = [
  // First what the rest of the story stands on, while the street is still empty.
  [.005,['Vy','Hôm sơ tán có người gõ cửa ba tiếng, rồi gạch một vạch phấn. Của anh, đúng không?']],
  [.02,['Cắt','Tổ tôi gõ từng nhà. Vạch là nhà trống, vòng tròn là còn người, xe sẽ quay lại đón.']],
  [.1,['Cắt','Cả thành phố đi rồi, sao cô còn ở lại?']],
  [.12,['Vy','Sáng hôm đó Lâm đọc cho tôi toàn số không. Chiều họ đưa tờ tin, tôi chưa hỏi lại đã đọc.']],
  [.14,['Vy','Đọc xong tôi không đi nổi. Với lại sáu giờ máy còn reo, tôi đi thì ai bắt máy?']],
  [.3,['Cắt','Kền trong tổ tôi to như cái tủ, hay cười. Bẻ đôi cái bánh mì là đưa tôi nửa to.']],
  [.4,['Cắt','Vạc ngồi cạnh tôi tám năm. Trước khi bắn cứ lẩm bẩm: mấy mét, gió mấy. Chưa trượt phát nào.']],
  [.5,['Cắt','Ngày đầu ra phố, xe tải suýt cán tôi. Thầy Khôi túm cổ áo kéo lại: "Bên phải trước."']],
  [.62,['Vy','Gặp Lâm thì đừng uống cà phê anh ấy pha. Dở lắm, mà lúc nào cũng hai cốc, lỡ có ai ghé.']]]
// Who comes where the squad was done sooner than anyone would think (`wake`,
// director.js).
const RETURN = {goal:'Hạ tốp tuần quay lại quảng trường',force:{waves:1,shooters:2,skill:.8,roles:['rush']},lines:[
  ['Vy','Chúng gọi tốp gác mà không ai trả lời. Một tốp tuần đang quay lại!']]}
const RELIEF = {goal:'Chặn tốp thay ca trước khi chúng vào nhà',force:{waves:1,shooters:2,skill:.8,roles:['bomber','rush']},lines:[
  ['Vy','Tốp thay ca tới rồi! Đừng để chúng vào được chỗ Lâm!']]}
const LAST = {goal:'Phá chốt chúng vừa dựng ở đầu cầu',force:{waves:1,shooters:2,skill:.82,roles:['captain','medic']},lines:[
  ['Vy','Chúng bịt đầu cầu rồi. Phá ra.']]}
// All that is about Lâm is over once he is lost.
const lam = b => ({...b,without:'lam-down'}), lost = b => ({loud:'lam-down',...b})

// Two doors in the front beside the start, for the rule he tells on the way (DRIVE)
// to be seen with one's own eyes: nothing is to be done at them.
const FRONT = [['stroke',18.7],['ring',20.9]].map(([mark,z]) => ({x:30.2,y:-19.1,z,yaw:Math.PI/2,mark}))

export const two = {
  title:'Nước đứng', number:2, temper:overheard, left:'Còn 60 giờ', next:'Chương 3: Bến du thuyền', post:'a', knows:['grenade','rocket'],
  works:WORKS, chalk:FRONT,
  // The house is shut from the start (locks.js); a team is done with before its
  // time if the squad went straight there.
  locks:[{id:'held',place:'held',look:'wood',key:'held 1',hint:'Toán trưởng canh cửa giữ chìa'}],
  ward:{id:'lam',name:'Lâm',seed:21,place:'held',rest:{place:'locks',dx:-1.6,dz:.9},hurt:[
    ['Vy','Cắt, anh bắn trúng Lâm rồi! Anh ấy còn sống. Nhìn kỹ rồi hãy bóp cò!'],
    ['Lâm','Tôi... vẫn đi được. Thêm một phát nữa thì không đâu.']]},
  beats:[
    {kind:'talk',lines:[
      ['Vy','Tôi nghe được bộ đàm của chúng: chúng vừa bắt Lâm ở khu Venice.',{radio:null}],
      ['Vy','Tôi vẫn nghe được sóng của chúng, toán nào tới tôi báo sớm. Chúng vừa bắt Lâm ở khu Venice.',{radio:'heard'}],
      ['Vy','Chúng đổi sóng rồi, tôi chỉ nghe lọt một câu: chúng vừa bắt Lâm ở khu Venice.',{radio:'lost'}],
      ['Cắt','Sao chúng chưa đưa anh ấy đi?'],
      ['Vy','Nước kênh đang đứng, thuyền không vào được. Chúng giữ Lâm trong một căn nhà để tra hỏi.']]},

    {kind:'fight',save:true,roll:['road',0],limit:[150,185],goal:'Hạ toán lính trước khi chốt kịp chi viện',gift:{kind:'grenade',id:'two'},force:{waves:2,shooters:2,skill:.8,roles:['rush','bomber']},lines:[
      ['Vy','Một toán vừa rời chốt, đi về phía anh. Hạ nhanh, để lâu là cả chốt kéo ra!']]},
    ...ROAD.map(({id,radio,...men}) => ({kind:'go',save:true,when:{radio},roll:['road',0],goal:'Lái xe đến Venice',place:'gate',on:GATE,within:12,...men,bar:{name:'gate-bar',n:4,at:venice(465,41)},hush:true,at:DRIVE,lines:[
      ['Vy','Venice cách đây hơn một cây số. Lấy một chiếc xe bỏ lại bên đường mà đi.'],
      ['Vy','Có một tốp chặn ngay đầu cầu. Đừng lao thẳng vào.'],BLIND]})),
    ...ROAD.map(({id,radio,...men}) => ({kind:'go',save:true,when:{radio},roll:['road',1],limit:[215,250],goal:'Lái xe đến Venice trước khi cầu bị khoá',place:'gate',on:GATE,within:12,...men,bar:{name:'gate-bar',n:4,shields:1,at:venice(465,41)},gift:{kind:'grenade',id:'two-b'+id},hush:true,at:DRIVE,lines:[
      ['Vy','Chúng sắp khoá cầu vào Venice! Hơn một cây số, chưa đến bốn phút. Lấy xe mà đi!'],
      ['Vy','Có một tốp chặn ngay đầu cầu. Đừng lao thẳng vào.'],BLIND]})),

    ...SQUARE.map(({id,radio,...men}) => ({kind:'clear',save:true,when:{radio},...men,captors:3,quiet:'held-clear',goal:'Dẹp tốp gác ở quảng trường giếng',wake:RETURN,place:'well',on:venice(352.5,56.8),gift:{kind:'grenade',id:'two-w'+id},lines:[
      ['Cắt','Quảng trường nhỏ phía trước có tốp gác. Chúng phải biết Lâm ở đâu.'],
      ['Vy','Tôi vừa nghe chúng gọi tốp tuần quanh đó đi chỗ khác. Còn mỗi tốp gác thôi.',{radio:'heard'}],
      ['Vy','Tôi không nghe được chúng nữa. Có hai tốp tuần quanh đó, xong tốp này là đến tốp kia.',{radio:'lost'}]]})),
    {kind:'use',unless:'held-clear',goal:'Xem bảng phân ca lính để lại trên miệng giếng',place:'well',time:3},
    ...HOUSES.map(({told},k) => ({kind:'talk',cut:true,hush:true,unless:'held-clear',roll:['house',k],lines:[
      ['Cắt','Bảng phân ca của chúng: một tốp quanh chợ, một tốp giữ cửa, một tốp trong '+told+'.'],
      ['Vy','Ba tốp cho một người. Lâm ở đó! Cửa khoá, toán trưởng của tốp giữ cửa cầm chìa. Đừng bắn bừa trong nhà.']]})),

    ...HOUSES.map(({house,goal},k) => lam({kind:'clear',save:true,roll:['house',k],indoors:true,house,place:'held',goal,wake:RELIEF,gift:{kind:'grenade',id:'two-h'+k},groups:[
      {told:'Đã hạ tốp quanh chợ',round:MARKET},{told:'Đã hạ tốp giữ cửa'},{told:'Đã hạ tốp trong nhà'}],lines:[
      ['Cắt','Lấy chìa của toán trưởng canh cửa thì êm. Dùng TNT phá cửa thì nhanh, mà cả ba tốp đều nghe.'],
      ['Vy','Chúng cần Lâm sống nên sẽ không bắn anh ấy. Chỉ có đạn của anh là nguy hiểm thôi.']]})),
    lam({kind:'use',goal:'Cởi trói cho Lâm',place:'held',time:3,lines:[
      ['Cắt','Lâm? Vy bảo tôi đến. Ngồi yên, tôi cắt dây.'],
      ['Lâm','Suỵt! Chúng đi lấy kìm, sắp quay lại đấy. Nhanh lên!']]}),
    lam({kind:'talk',hush:true,lines:[
      ['Lâm','Sáng nay tôi không gọi được cho Vy. Cô ấy có sao không? ...Ăn sáng chưa?'],
      ['Cắt','Chưa. Đi đã.']]}),

    lam({kind:'clear',save:true,patrol:1,captors:4,bar:{name:'street',n:2,at:venice(356.5,200)},goal:'Đưa Lâm đến cổng kênh, dẹp tốp gác ở đó',place:'locks',prop:'valve',on:venice(360.5,232),gift:{kind:'rocket',id:'two-l'},lines:[
      ['Lâm','Cổng kênh, chạy đi! Có nước thuyền mới vào được.'],
      ['Vy','Lâm sẽ nấp sau lưng anh. Để ý anh ấy đứng đâu rồi hãy bắn.'],
      tale('Lâm','Chúng chỉ hỏi một cuốn sổ... ra khỏi đây tôi nói.'),
      tale('Lâm','Tờ tin đó tôi viết, súng gí sau lưng. Tôi gọi cho Vy thì dây đã bị cắt rồi.')]}),
    lam({kind:'solve',save:true,riddle:'locks',level:1,limit:[150,185],goal:'Mở cổng kênh theo sơ đồ',place:'locks',force:{waves:2,size:3,shooters:1,skill:.8},gift:{kind:'grenade',id:'two-s'},facts:{canal:'open'},
      stake:{name:'Cổng kênh',won:'Thuyền vào đón được Lâm, về sau có người chở đồ cho bạn.',lost:'Chỉ còn đường bộ, và lính ở Bến du thuyền chặn sẵn lối vào.',later:'chương 3, 4'},lines:[
      ['Lâm','Chúng tới kìa! Sơ đồ đây. Nhanh, tôi không quay lại đó đâu!'],
      tale('Lâm','Sơ đồ này kỹ sư Hà vẽ, chưa sai bao giờ.')],
      fail:{facts:{canal:'shut',route:'road'},lines:[['Lâm','Kẹt cứng rồi! Không thuyền nào qua được nữa.'],['Vy','Vậy chỉ còn đường bộ. Đi ngay!']]}}),
    lam({kind:'choose',id:'route',when:{canal:'open'},save:true,goal:'Chọn đường đưa Lâm đi',options:[
      {id:'river',title:'Đường sông',text:'Đi êm: đến Bến du thuyền, chúng chưa biết bạn tới. Bạn ở lại trên bờ, bắn yểm trợ cho thuyền.'},
      {id:'road',title:'Đường bộ',text:'Bạn đi cùng Lâm, và trong xe có thùng tên lửa cho bạn. Nhưng cả bến phía trước sẽ nghe thấy.'}]}),

    // She has not been out of doors since the day she read it; said before the shooting.
    ...[['river','thuyền'],['road','xe']].map(([route,by]) => lam({kind:'talk',hush:true,comes:true,when:{route},lines:[['Vy','Tôi tự lái '+by+' ra đón đây. Từ hôm đọc tin đó, giờ tôi mới dám ra đường.']]})),
    lam({kind:'fight',save:true,when:{route:'river'},goal:'Yểm trợ thuyền của Lâm',gift:{kind:'rocket',id:'two-r'},force:{waves:2,shooters:2,skill:.8,roles:['bomber','rush','medic']},lines:[
      ['Vy','Lâm lên thuyền rồi! Chúng dàn quân dọc bờ, giữ chân chúng giúp tôi!']]}),
    lam({kind:'go',save:true,when:{route:'road'},limit:[195,230],least:60,goal:'Đưa Lâm đến quảng trường San Marco',place:'mark',on:venice(359.5,384.4),within:8,bar:{name:'bridge',n:3,at:venice(367,335,-19.1)},force:{waves:2,shooters:2,skill:.8,roles:['rush']},gift:{kind:'grenade',id:'two-g'},lines:[
      ['Vy','Xe tôi chờ ở phía nam quảng trường lớn. Chúng đang chặn từng cây cầu, đi ngay!']]}),
    lam({kind:'fight',timed:true,when:{route:'road'},goal:'Phá chốt trên quảng trường',gift:{kind:'rocket',id:'two-m'},force:{waves:2,shooters:2,skill:.82,roles:['captain','bomber','medic']},lines:[
      ['Vy','Chúng dựng chốt giữa quảng trường, có toán trưởng chỉ huy! Thùng đạn cạnh lều.']]}),

    lam({kind:'talk',cut:true,hush:true,when:{route:'river'},facts:{held:'lam'},lines:[
      ['Lâm','Lỡ chúng bắt lại tôi: cuốn sổ gốc ở khu Kyoto. Chúng chỉ sợ mỗi thứ đó.'],
      ['Lâm','Chỗ giấu tôi ghi bằng mã, trong máy ở đó. Đừng hỏi: ai biết là bị đánh, mà tôi thì nhát.'],
      ['Lâm','Gặp lại, tôi pha cà phê cho anh.'],
      ['Vy','Đã bảo là dở lắm. Tôi với Lâm xuôi sông về phía nam, gặp nhau ở Bến du thuyền nhé, Cắt.']]}),
    lam({kind:'talk',cut:true,hush:true,when:{route:'road'},facts:{held:'lam'},lines:[
      ['Lâm','Lỡ chúng bắt lại tôi: cuốn sổ gốc ở khu Kyoto. Chúng chỉ sợ mỗi thứ đó.'],
      ['Lâm','Chỗ giấu tôi ghi bằng mã, trong máy ở đó. Đừng hỏi: ai biết là bị đánh, mà tôi thì nhát.'],
      ['Lâm','Gặp lại, tôi pha cà phê cho anh.'],
      ['Vy','Đã bảo là dở lắm. Lên xe đi Lâm! Cắt, chặn đuôi giúp tôi, gặp nhau ở Bến du thuyền!']]}),

    // He is dead, by the squad's own fire. What is left to say is said once the
    // shooting is over, and then it is quiet. Then it is asked: his task over
    // again, or on without him; not before that is he dead for good.
    lost({kind:'talk',cut:true,hush:true,unless:'lam-mute',lines:[
      ['Lâm','Cuốn sổ... khu Kyoto. Số đo thật... ở trong đó.'],
      ['Lâm','Sáu giờ... anh gọi Vy giúp tôi. Cô ấy... hay quên ăn sáng.'],
      [null,'',null,{for:4}],
      ['Vy','Lâm? ...Lâm!'],
      ['Vy','Là đạn của anh, Cắt.',{many:null}],['Vy','Là đạn của tổ anh, Cắt.',{many:'yes'}],
      [null,'',null,{for:6}]]}),
    lost({kind:'talk',cut:true,hush:true,loud:'lam-mute',lines:[
      ['Vy','Lâm? ...Lâm!'],
      ['Vy','Là đạn của anh, Cắt.',{many:null}],['Vy','Là đạn của tổ anh, Cắt.',{many:'yes'}],
      [null,'',null,{for:4}],
      ['Cắt','Trong túi anh ấy có mảnh giấy. "Sổ đo thật: khu Kyoto. Sáu giờ: gọi Vy."'],
      [null,'',null,{for:6}]]}),
    lost({kind:'choose',mood:'sorrow',goal:'Làm lại hoặc đi tiếp',options:[
      {id:'again',title:'Làm lại nhiệm vụ',text:'Lâm sống lại, từ đầu nhiệm vụ này.',back:true},
      {id:'on',title:'Đi tiếp',text:'Lâm chết hẳn, truyện rẽ sang hướng khác.',facts:{lam:'dead',held:'ha'}}]}),
    lost({kind:'fight',save:true,goal:'Phá vòng vây',gift:{kind:'rocket',id:'two-d'},force:{waves:2,shooters:2,skill:.82,roles:['captain','rush','medic']},lines:[
      ['Vy','Chúng đang vây anh. Ra khỏi đó đi.']]}),
    lost({kind:'go',save:true,limit:[170,200],least:60,wake:LAST,goal:'Thoát khỏi Venice',place:'out',on:GATE,within:6,bar:{name:'out-bar',n:4,at:venice(430,41)},force:{waves:2,shooters:2,skill:.8,roles:['rush']},gift:{kind:'grenade',id:'two-e'},lines:[
      ['Vy','Ra lại cây cầu lúc nãy. Chúng sắp khoá cả khu.']]}),
    lost({kind:'talk',cut:true,hush:true,lines:[
      ['Cắt','Tôi ra rồi.',{many:null}],['Cắt','Cả tổ ra rồi.',{many:'yes'}],
      ['Vy','Một mình.',{many:null}],['Vy','Không có Lâm.',{many:'yes'}],
      [null,'',null,{for:3}],
      ['Vy','Đường tới chỗ cuốn sổ đi qua Bến du thuyền. Anh nợ Lâm cuốn đó.']]})
  ]
}
// Bound till he is cut loose; by the lever while it is worked; not there once
// he is in the boat; and past harm at the last word.
const where = is => two.beats.flatMap((b,k) => is(b) ? [k] : [])
Object.assign(two.ward,{free:where(b => b.kind === 'use' && b.place === 'held')[0],gone:where(b => b.when?.route === 'river' && !b.comes),safe:where(b => b.facts?.held === 'lam')})
two.ward.rest.at = where(b => !b.loud && (b.kind === 'solve' || b.kind === 'choose'))
