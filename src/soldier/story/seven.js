// Chapter 7, "Đường máu": Vy has fallen silent, and the city between her
// studio and the squad is shut. A chapter on wheels: whoever drives may shoot
// (`wheel`, ../drive.js), cars full of men come after him (`hounds`, or one
// that gets away, `quarry`, ../hounds.js), streets are blocked otherwise in
// every run (avenue.js, BREAKS: blown up, broken through or gone round), and
// a tank stands against him. On the way there are people shut in a bus: help
// them, or be in time for Vy's tape. See one.js to three.js for how a chapter
// is written, director.js for its words, avenue.js for the ground.
//
// What was settled before makes it another chapter: with the colonel hurt
// (`khoi`) his men are fewer and leaderless, a courier has to be caught and
// the tank is alone; else he leads the tank himself, by the radio, and his
// eyes on the small square have to be put out. Lâm alive, or Hà where it was
// she who was held, is on a hospital boat that has to be let through first,
// and then says which street is open; if not, those of the barge do. Vy's
// brother, a friend, opens the avenue.
// Colonel's papers (`safe`): the bus is on the map from the start; without
// them it has to be looked for. What may be lost for good is a riddle at the
// radio, one in every run: by the bus, where those who are to burn it wait for
// the word, or, for one who drove on, at Vy's own set in her studio.
import {HA,LAM} from './saga.js'
import {BREAKS,COURIER,FIRST,SQUARE,TANKS,WORKS,street} from './avenue.js'
import {scene} from './seven-scene.js'

const HURT = 'hurt', LED = ['free',null], DEAD = ['dead',null]
// Who may be on the hospital boat; `NONE`: no one is.
const ABOARD = [['Lâm',{lam:'alive'}],['Hà',{ha:'alive'}]], NONE = {lam:DEAD,ha:DEAD}
// The first drive: who comes, by the dice; a hurt colonel has fewer to send.
const out = (k, khoi, hounds, sides, lines) => ({kind:'go',save:true,roll:['out',k],when:{khoi},limit:[200,230],hounds,sides,size:4,goal:'Lấy xe, chạy tới phòng thu của Vy',place:'chan',on:street(3142,88),within:18,lines:[
  ['Cắt','Đường chỉ còn lác đác vài chiếc xe. Lại gần một chiếc, bấm F.'],
  ['Cắt','Một tay cầm lái, một tay cầm súng: giữ chuột phải để ngắm, chuột trái để bắn.'],...lines],
  at:[[.62,['Lâm','Ba giờ chiều rồi. Ăn gì chưa? ...Tôi hỏi thật đấy.',{...LAM,lam:'alive'}]],[.62,['Cắt','Ba giờ chiều. Tôi chưa ăn gì, Lâm.',{...LAM,lam:'dead'}]],
    [.62,['Hà','Chốt chặn còn bốn trăm mét. Bốn trăm mười hai, nói cho đúng.',{ha:'alive'}]],[.62,['Cắt','Chắc còn bốn trăm mét nữa. ...Không ai cãi cả.',{...HA,ha:'dead'}]]]})
// While the boat is coming in.
const SHORE = {goal:'Giữ bến cho thuyền cập vào',force:{waves:1,size:4,shooters:3,skill:.92,roles:['rush','bomber']},lines:[['Lâm','Tôi đang cho thuyền vào! Nhưng có một toán chạy dọc bờ tới chỗ anh, chặn chúng lại!',LAM],['Hà','Tôi đang cho thuyền vào! Nhưng có một toán chạy dọc bờ tới chỗ anh, chặn chúng lại!',HA]]}
const TOLD = ['Khôi','Tất cả các chốt: cậu ta đang xuống phố. Cho xe đuổi theo. Bắn vào xe.'], LOST = ['Lính Khôi','Đại tá bị thương rồi, ai chỉ huy đây? ...Cứ đuổi theo nó đã!']

// Round the first block: which of the three ways it is, by the dice, and who
// says so.
const WAYS = [
  ['Phố phía nam chỉ có rào gỗ thôi. Đừng phí TNT ở đại lộ, vòng xuống đó rồi húc thẳng.','Đại lộ chặn bằng bê tông. Phố phía nam thì chỉ có rào gỗ.'],
  ['Đại lộ chỉ có rào gỗ, bê tông chúng dồn hết sang hai bên. Đạp hết ga mà húc!','Bê tông dồn hết sang hai bên rồi. Giữa đại lộ chỉ là rào gỗ.'],
  ['Hai phố đều bê tông. Cổng công viên ngay bên phải chỉ có rào gỗ, cắt qua bãi cỏ mà đi.','Hai con phố đều bê tông. Còn cổng công viên chỉ là rào gỗ.']]
const past = (k, when, lines) => ({kind:'go',timed:true,...k !== null && {roll:['way',k]},when,hounds:{n:1,men:2,at:[.45]},goal:k === null ? 'Chạy thẳng qua chốt trên đại lộ' : 'Tìm đường vượt chốt chặn',place:'qua',on:street(2650,88),within:22,
  ...k !== null && {bar:{name:'chot-1',n:4,shields:1,at:[FIRST.x-7,FIRST.z,-19.2]},gift:{kind:'tnt',id:'seven-t',on:street(3070,92)}},lines})
const X = ['Cắt','Dấu X trên bản đồ: đỏ là bê tông, phải có TNT. Vàng là rào gỗ, xe húc qua được.']

// Round the second: the tank itself, or concrete.
const CROSS = ['Phố phía nam chỉ có rào gỗ.','Phố phía nam cũng bê tông. TNT, hoặc vòng lên phía bắc.']
// The cars he has shaken off have found him again.
const CAUGHT = {goal:'Chặn đứng toán đuổi theo',force:{waves:1,size:4,shooters:3,skill:.94,roles:['rush','medic']},lines:[['Cắt','Chúng bám suốt từ bờ hồ tới giờ. Dừng xe, giải quyết ở đây.']]}
const again = (k, khoi) => ({kind:'go',save:true,roll:['cross',k],when:{khoi},limit:[170,200],goal:khoi === HURT ? 'Tìm đường vượt chốt thứ hai' : 'Tìm đường tránh xe tăng',place:khoi === HURT ? 'qua2h' : 'qua2',on:street(1250,88),within:18,hounds:{n:2,men:2,at:[.2,.6]},sides:[[1880,101.2]],size:4,wake:CAUGHT,
  ...k && {gift:{kind:'tnt',id:'seven-t2',on:street(1566,243)},bar:{name:'chot-2',n:3,shields:0,at:[1541,243,-19.2]}},lines:khoi === HURT ? [
    ['Cắt','Lại bê tông chắn ngang đại lộ. '+CROSS[k]]] : [
    ['Khôi','Giữa đại lộ có món quà cho cậu, Cắt. To lắm. Lại đây mà nhận.'],
    ['Cắt','Xe tăng! Đừng lao thẳng vào nó. '+CROSS[k]]],
  // Somebody's own car, by the kerb there (traces.js): his men had their orders.
  at:[[.93,['Cắt','Đèn xe còn sáng. Ghế sau xếp năm cái chăn.',{khoi:'free'}]]]})

// The tank, in its lane or on the plaza; led by the colonel, or alone.
const LANE = [['Cắt','Tia đỏ là nó đang ngắm. Hai giây: nấp sau tường đất, hoặc chạy ra khỏi vòng.'],['Cắt','Ba quả tên lửa. Bắn xong là đổi chỗ nấp.']]
const PLAZA = [['Cắt','Nó chạy vòng quanh đài phun nước giữa quảng trường, cứ đều đều một vòng.'],['Cắt','Đặt TNT trên đường nó đi, chờ nó tới. Thêm một quả tên lửa là xong.']]
const tank = (k, when, force, lines) => ({kind:'break',save:true,cut:true,roll:['tank',k],when,unless:'xe-a',goal:'Phá hủy xe tăng chặn đường tới phòng thu',what:k ? 'xe-b' : 'xe-7',gift:k ? {kind:'tnt',id:'seven-r',on:street(-198,-120)} : {kind:'rocket',id:'seven-r'},...force ? {force} : {wake:CREW},lines:[...lines,PAST,...k ? PLAZA : LANE]})
const PAST = ['Cắt','Phải hạ chiếc xe tăng này thì mới qua được quảng trường, tới phòng thu.']
// Driven past, it burns behind him.
const BURNS = [null,'',null,{for:.4,sets:'lua'}]
const GUARD = {waves:1,size:4,shields:1,shooters:2,skill:.94,roles:['captain','rush','medic']}
// Alone it has only those who were asleep in the houses by it.
const CREW = {goal:'Hạ toán lính của xe tăng',force:{waves:1,size:3,shooters:2,skill:.92,roles:['rush']},lines:[['Cắt','Xe cháy rồi, giờ bộ binh của nó mới chạy ra. Trễ quá.']]}
const HAIL = ['Khôi','Chào mừng tới phố nhà cô ấy. Bộ binh, theo xe tăng. Đừng để cậu ta tới gần cánh cửa.']
const ALONE = ['Lính Khôi','Đại tá không trả lời... Cứ thấy gì động đậy là bắn!']

// Where they look first for the bus, the set they left by it and its sheet; and
// the sheet by the set in the studio, whose room is as she left it.
const SEARCH = [1180,243], SET = [1061,38], SHEET = [1040,44], NOTES = [-136,-21,-19.07]
const ROOM = [['Cắt','Cửa sau bị phá, ghế đổ. Trên bàn có hai cốc cà phê, chưa ai uống.'],
  ['Cắt','Dấu giày nhỏ xíu trên sàn, đi về phía cửa sau. Không phải giày lính.'],
  // How she saw him, the first day (traces.js, `screen`).
  ['Cắt','Màn hình còn bật. Đúng ngã tư tôi đứng hôm đầu.'],
  ['Cắt','Cạnh máy là tờ giấy ghi giờ gọi cho Út. Cô ấy vẫn ghi tới tận hôm nay.',{brother:'dead'}]]

// How the last of it goes: against those who come in, or out through them.
const TRAP = ['Cắt','Chúng để cái máy lại làm mồi. Cả phố đang kéo tới.']

const LISTED = ['Khôi','Danh sách của cậu ghi cửa này trống. Tôi tin cậu, nên mất hai đêm mới tìm ra.']
// By the only way into the studio, on its east side, folded back against the wall.
export const DOOR = {x:-125.62,z:-17.17,y:-19.07,yaw:Math.PI/2,leaf:true,mark:'stroke',number:27}

export const seven = {
  title:'Đường máu', number:7, left:'Còn 17 giờ', next:'Chương 8: Thành phố tối', post:'q', base:SQUARE, start:{position:[4150,-19.05,79.6],yaw:Math.PI/2,pitch:-.02}, knows:['grenade','rocket'],
  wheel:true, works:WORKS, chalk:[DOOR], traces:[{kind:'car',x:1235,z:95.3,yaw:Math.PI/2,when:{khoi:'free'}},{kind:'room',x:-144.55,z:-26.4,y:-19.07},{kind:'screen',x:-145.9,z:-26.45,y:-17.93,yaw:.3}], breaks:BREAKS, tanks:TANKS, scene:env => scene(env,BREAKS.find(b => b.kind === 'bus')), boats:[{kind:'boat',x:4256,z:-52,yaw:Math.PI}],
  beats:[
    {kind:'talk',when:{lam:'alive'},lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi. ...Vy?'],
      ['Lâm','Cô ấy tắt máy từ sáng rồi, Cắt. Tôi được đưa sang thuyền cứu thương, ngoài hồ kia.'],
      ['Lâm','Tôi nghe được sóng của chúng. Cho thuyền vào bờ đi, tôi dò đường tới chỗ Vy cho anh.']]},
    // She has not forgiven him, and helps for Vy's sake.
    {kind:'talk',when:{ha:'alive'},lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi. ...Vy?'],
      ['Hà','Hà đây. Vy tắt máy từ sáng rồi. Tôi được đưa sang thuyền cứu thương, ngoài hồ kia.'],
      ['Hà','Chuyện Lâm tôi chưa quên. Nhưng tôi nghe được sóng của chúng. Cho thuyền vào, tôi dò cho.']]},
    {kind:'talk',when:NONE,lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi. ...Vy?'],
      ['Cắt','Lâm, nếu là anh thì anh đã biết đường nào còn thông. Giờ tôi phải tự tìm thôi.',LAM],
      ['Cắt','Hà nghe được sóng của chúng, mà tôi bỏ cô ấy lại rồi. Giờ tôi phải tự tìm đường thôi.',HA],
      ['Cắt','Phòng thu của cô ấy ở bờ tây, bốn cây số. Phải có xe.']]},
    ...ABOARD.flatMap(([who,is]) => [{kind:'clear',save:true,when:{...is,boatmen:'saved'},captors:3,limit:[150,180],goal:'Mở bến cho thuyền cứu thương',place:'ho',on:street(4222,-45),wake:SHORE,lines:[
      ['Người lái thuyền','Anh Cắt, người lái thuyền anh cứu đây! Tôi dụ bớt chúng đi rồi, còn vài tên thôi.'],
      [who,'Thuyền trúng đạn, nước vào rồi. Nhanh lên Cắt!',LAM],
      [who,'Thuyền trúng đạn, nước vào rồi! Nhanh lên. Lần này nhìn cho kỹ rồi hãy bắn!',HA]]},
    {kind:'clear',save:true,when:{...is,boatmen:['lost',null]},captors:5,shields:1,limit:[150,180],goal:'Mở bến cho thuyền cứu thương',place:'ho',on:street(4222,-45),wake:SHORE,lines:[
      [who,'Chúng giữ bến, cứ thấy thuyền là bắn. Thuyền trúng đạn, nước vào rồi. Nhanh lên Cắt!',LAM],
      [who,'Chúng giữ bến, cứ thấy thuyền là bắn. Nước vào rồi! Lần này nhìn cho kỹ rồi hãy bắn!',HA]]}]),
    // She has come in, and is there to be seen (seven-scene.js).
    {kind:'talk',when:{lam:'alive'},lines:[['Lâm','Thuyền cập bến rồi, Cắt. Người ta băng cho tôi rồi. Anh lấy xe đi tìm Vy đi.']]},
    {kind:'talk',when:{ha:'alive'},lines:[['Hà','Thuyền cập bến rồi. Tôi ở lại đây dò sóng. Anh lấy xe đi tìm Vy đi.']]},

    // The night of the flood, before anyone is after him: chapter 8 stands on it.
    {kind:'talk',hush:true,mood:'sorrow',lines:[
      ['Cắt','Tôi từng bỏ người lại một lần. Đêm lụt, đèn bến tắt là về đủ, nên tôi cho thuyền đi.'],
      ['Cắt','Còn thiếu Nhạn, đứa nhỏ nhất tổ. Chín ngày sau nó mới về. Tôi không hỏi thêm.'],
      ['Cắt','Thầy Khôi đứng trên đê đến sáng. Tôi hỏi, thầy bảo không sao.'],
      [null,'',null,{for:1.6}]]},

    // By car, and not alone.
    out(0,LED,{n:2,men:2,at:[.14,.5]},[],[TOLD]),
    out(1,LED,{n:1,men:3,at:[.34]},[[3700,101.2]],[TOLD]),
    out(0,HURT,{n:1,men:2,at:[.2]},[],[LOST]),
    out(1,HURT,{n:1,men:2,at:[.45]},[[3700,101.2]],[LOST]),
    past(null,{brother:'friend'},[
      ['Em trai Vy','Anh Cắt, chốt đại lộ là người của em. Em dẹp khối bê tông rồi, cứ chạy thẳng!'],
      ['Em trai Vy','Tìm chị Vy giúp em. Lần này em cõng chị, bảy tầng cũng được.']]),
    ...WAYS.flatMap(([a,b],k) => [
      ...ABOARD.map(([who,is]) => past(k,{brother:['bound','dead',null],...is},[[who,a],X])),
      past(k,{brother:['bound','dead',null],...NONE,barge:'saved'},[['Ông Tư','Anh Cắt, Tư lái đò đây. '+b],X]),
      past(k,{brother:['bound','dead',null],...NONE,barge:['lost',null]},[['Cắt','Đại lộ bị chặn. Còn phố phía nam và cổng công viên bên phải. Phải tự dò thôi.'],X])]),

    // The colonel's eyes, or, with him hurt, whoever carries his orders.
    {kind:'post',save:true,cut:true,when:{khoi:LED},goal:'Phá ba máy liên lạc ở Trạm Công Viên',post:'q',gift:{kind:'grenade',id:'seven-g',on:street(2116,92)},lines:[
      ['Khôi','Tôi thấy cậu suốt dọc đường, Cắt. Đi đâu tôi cũng thấy.'],
      ['Cắt','Trạm ở góc công viên là mắt của ông ta. Bắn nát ba cái máy rồi đi.']],
      at:[[1,['Cắt','Giờ thì ông ta mù rồi. Về phía tây, nhanh.']]]},
    ...COURIER.map((way,k) => ({kind:'chase',save:true,cut:true,when:{khoi:HURT},roll:['courier',k],goal:'Chặn xe đưa thư của Khôi',quarry:{who:'car',way,men:3},wake:{goal:'Giữ lấy bức thư',force:{waves:1,size:4,shooters:3,skill:.92,roles:['rush','medic']},lines:[['Cắt','Lấy được thư rồi. Nhưng hộ tống của hắn quay lại, chúng muốn đốt nó hơn là cứu hắn.']]},lines:[
      ['Lính Khôi','Xe đưa thư chạy ngay đi! Lệnh của đại tá phải tới phòng thu trước nó!'],
      ['Cắt','Lệnh gì ở phòng thu của Vy? Phải chặn chiếc xe đó lại.']],
      at:[[.4,['Cắt','Bắn tài xế thì xe dừng. Không thì ép sát, đừng rời ra.']]]})),
    {kind:'talk',cut:true,when:{khoi:HURT},lines:[
      ['Cắt','Lệnh viết tay: "Đưa cô ta đi trước khi trời tối. Băng thì đốt hết". Vậy là Vy còn sống.']]},

    again(0,LED),again(1,LED),again(0,HURT),again(1,HURT),

    // What there is to choose between, before anyone has to.
    {kind:'talk',cut:true,lines:[
      ['Cắt','Vy đọc hết số đo thật và tên người ký vào băng, để ở phòng thu. Chúng sắp đốt nó.'],
      ['Lính Khôi','Xe buýt bảy người, tưới xăng xong. Đợi lệnh đốt.'],
      ['Lính Khôi','Từ đêm lụt, vợ con anh em mình đều do Hoàn Cầu nuôi. Đại tá bảo đốt thì đốt.'],
      ['Cắt','Bảy người trốn lại, bị lùa lên xe. Chúng đốt để không ai kể ra được.'],
      ['Cắt','Đúng như giấy trong két ghi: bãi đất trống phía bắc, ngay sát đại lộ.',{safe:'open'}],
      ['Cắt','Không mở được két ở lâu đài, tôi chỉ biết xe ở đâu đó quanh đây.',{safe:'shut'}]]},
    {kind:'choose',id:'bus',save:true,goal:'Chọn: cứu bảy người, hay cứu cuộn băng của Vy',lines:[
      ['Cắt','Bảy người trên xe, hoặc cuộn băng. Không kịp cả hai.']],options:[
      {id:'stay',title:'Dừng lại cứu bảy người',text:'Họ bị nhốt trong xe buýt, sắp bị đốt. Dừng lại thì cuộn băng ghi số đo thật sẽ cháy.'},
      {id:'on',title:'Chạy tiếp, cứu cuộn băng',text:'Còn kịp giữ cuộn băng ghi số đo thật làm bằng chứng. Bảy người trên xe thì không ai cứu.'}]},
    // Without the list from the safe: at the wrong place first.
    {kind:'go',save:true,when:{bus:'stay',safe:'shut'},limit:[150,180],patrol:1,size:4,goal:'Tìm chiếc xe buýt nhốt người',place:'tim',on:street(...SEARCH),within:9,lines:[
      ['Cắt','Chúng hay đỗ xe ở ngã tư phía nam, thử chỗ đó trước. Có một toán đi tuần quanh đấy.']]},
    {kind:'clear',save:true,when:{bus:'stay'},timed:true,captors:5,shields:1,limit:[150,180],goal:'Hạ bọn canh xe buýt nhốt bảy người',place:'bus',on:street(1050,34.5),gift:{kind:'grenade',id:'seven-b'},lines:[
      ['Cắt','Không có ở đây. Khoan... phía bắc đại lộ có người đang đếm.',{safe:'shut'}],
      ['Cô Thảo','Năm, sáu, bảy. Đủ cả. Ngồi sát vào, đếm lại từ đầu nào.']]},
    {kind:'solve',save:true,when:{bus:'stay'},timed:true,riddle:'radio',level:2,limit:[150,180],goal:'Trả lời ám hiệu để chúng không đốt xe',place:'dam',prop:'case',on:street(...SET),panel:'ma',panelProp:'panel',panelOn:street(...SHEET),force:{waves:1,size:3,shooters:2,skill:.94,roles:['rush']},facts:{tape:'lost'},
      stake:{name:'Ám hiệu ở xe buýt',won:'Cả bảy người sống. Về sau họ đứng ra giúp bạn.',lost:'Có người không ra kịp. Về sau không còn ai ở đó giúp bạn.',later:'chương 8, 9, 10'},lines:[
      ['Cắt','Toán châm lửa đang chờ ám hiệu trên bộ đàm này. Trả lời đúng thì chúng quay về.'],
      ['Cắt','Bảng ám hiệu dựng ở góc bãi bên kia. Có mấy tên chạy về lấy lại máy, hạ chúng trước.']],
      fail:{facts:{folk:'lost',tape:'lost'},sets:'lua',lines:[['Lính Khôi','Sai ám hiệu. Đốt.']]}},
    {kind:'use',save:true,when:{bus:'stay',folk:null},goal:'Phá khóa, mở cửa xe buýt',place:'bus',time:4,within:3.4,facts:{folk:'saved'},lines:[
      ['Lính Khôi','Đúng ám hiệu. Toán lửa, quay về.'],['Cắt','Lùi vào trong! Tôi phá khóa đây.']]},
    {kind:'use',save:true,when:{bus:'stay',folk:'lost'},goal:'Phá khóa, kéo họ ra khỏi xe',place:'bus',time:3,within:3.4,lines:[
      ['Cắt','Cửa sau! Ra hết đi!']]},
    {kind:'talk',when:{bus:'stay',folk:'lost'},place:'nguoi',on:street(1050,35.4),lines:[
      [null,'',null,{for:3}],['Người trên xe','...Ai đếm đi. Cô Thảo đâu rồi?'],[null,'',null,{for:5}],
      ['Người trên xe','Bốn. Lúc lên xe là bảy.'],[null,'',null,{for:6}]]},
    {kind:'talk',when:{bus:'stay',folk:'saved',family:'saved'},place:'nguoi',on:street(1050,35.4),gift:{kind:'rocket',id:'seven-k'},lines:[
      ['Cô Thảo','...sáu, bảy. Đủ cả rồi, anh lính.'],
      ['Cô Thảo','Xe tới tận cửa, nên ai cũng tưởng được đón đi.'],
      ['Người trên xe','Nhà ba người anh cứu ở khu phố trống gửi anh thùng này.'],
      ['Người trên xe','Chúng tôi nhớ mặt anh rồi. Khi nào anh cần, cả khu này sẽ ra.']]},
    {kind:'talk',when:{bus:'stay',folk:'saved',family:['lost',null]},place:'nguoi',on:street(1050,35.4),gift:{kind:'medkit',id:'seven-m'},lines:[
      ['Cô Thảo','...sáu, bảy. Đủ cả rồi, anh lính.'],
      ['Cô Thảo','Xe tới tận cửa, nên ai cũng tưởng được đón đi.'],
      ['Người trên xe','Chúng tôi nhớ mặt anh rồi.'],
      ['Người trên xe','Khi nào anh cần, cả khu này sẽ ra. Đi cứu bạn anh đi!']]},
    {kind:'go',save:true,when:{bus:'stay'},limit:[160,185],hounds:{n:2,men:3,at:[.25,.6]},sides:[[900,101.2],[540,-212.6]],size:4,goal:'Chạy lên phố phía bắc, tới gần phòng thu',place:'dailo',on:street(6,-226),within:16,lines:[
      ['Cắt','Vy, tôi vẫn nói đây, phòng khi cô nghe được. Tôi tới trễ. Đừng giận.']]},
    {kind:'go',save:true,when:{bus:'on',arms:['sunk',null]},limit:[150,170],hounds:{n:2,men:2,at:[.12,.5]},sides:[[900,101.2],[540,-212.6]],size:4,facts:{folk:'lost'},goal:'Tới phố phía bắc trước khi chúng đốt băng của Vy',place:'dailo',on:street(6,-226),within:16,lines:[BURNS,
      ['Cắt','Xin lỗi... Vy, giữ máy. Tôi tới đây.'],['Cắt','Đừng nhìn gương chiếu hậu.']]},
    {kind:'go',save:true,when:{bus:'on',arms:'loose'},limit:[150,170],hounds:{n:2,men:3,at:[.12,.5]},sides:[[900,101.2],[540,-212.6]],size:4,facts:{folk:'lost'},goal:'Tới phố phía bắc trước khi chúng đốt băng của Vy',place:'dailo',on:street(6,-226),within:16,lines:[BURNS,
      ['Cắt','Xin lỗi... Vy, giữ máy. Tôi tới đây.'],['Cắt','Con tàu đạn hôm đó tới bờ rồi. Xe nào của chúng cũng chật súng.']]},

    {kind:'talk',when:{barge:'saved'},gift:{kind:'rocket',id:'seven-d'},lines:[
      ['Ông Tư','Anh Cắt, sáu người trên sà lan chúng tôi góp thùng này. Phía trước chúng có xe tăng đấy.']]},
    ...[0,1].flatMap(k => [
      tank(k,{khoi:LED,arms:['sunk',null]},GUARD,[HAIL]),
      tank(k,{khoi:LED,arms:'loose'},{...GUARD,size:5,roles:['captain','bomber','bomber','rush']},[HAIL]),
      tank(k,{khoi:HURT},null,[ALONE])]),
    ...[[['saved',null],4],['lost',5]].map(([barge,size]) => ({kind:'go',save:true,when:{barge},limit:[150,180],patrol:2,sides:[[-196,-95]],size,goal:'Tới phòng thu của Vy',place:'phong',on:street(-123.6,-18.6),within:5,lines:[
      ['Cắt','Xưởng may bỏ hoang phía nam quảng trường. Cô ấy giấu phòng thu ở cuối xưởng.'],
      ['Cắt','Không còn ai dưới bến dụ bớt chúng đi. Toán tuần nào cũng đông.',{barge:'lost'}],
      ['Cắt','Khóa cửa đi, Vy. Tôi tới rồi.']]})),
    // Her door (./chalk.js). He has stood there before.
    {kind:'talk',cut:true,lines:[
      ['Cắt','Cửa số hai mươi bảy. Có một vạch phấn.'],[null,'',null,{for:2.5}],
      ['Cắt','Vạch này tôi gạch. Tôi đã đứng ngay đây, gõ ba tiếng, rồi ghi: nhà trống.'],[null,'',null,{for:2}]]},
    {kind:'solve',save:true,cut:true,when:{bus:'on'},timed:true,riddle:'radio',level:2,limit:[150,180],goal:'Dừng máy đang xóa băng của Vy',place:'bang',prop:'case',on:street(-147.8,-23.9,-19.07),panel:'ma-2',panelProp:'panel',panelOn:street(...NOTES),facts:{tape:'kept',proof:'+1'},
      stake:{name:'Đoạn băng của Vy',won:'Giữ được lời Vy đọc số đo thật: thêm một bằng chứng.',lost:'Băng bị xóa sạch: mất một bằng chứng.',later:'chương 9, 10'},lines:[
      ...ROOM,['Cắt','Chúng cho máy tự xóa băng. Dò đúng đài của cô ấy rồi bấm mã thì nó mới dừng.']],
      fail:{facts:{tape:'lost'},lines:[['Vy (băng ghi)','...anh Cắt, họ lên cầu thang rồi...'],['Cắt','Hết rồi. Nó xóa tới giây cuối.']]}},
    {kind:'talk',tune:'vy',when:{bus:'on',tape:'kept'},lines:[
      [null,'',null,{for:4}],
      ['Vy (băng ghi)','Thử máy, thử máy. ...Đúng nốt đó là Út toàn huýt sai.'],
      ['Vy (băng ghi)','Tôi là Vy. Đây là số đo thật, và tên những người đã ký. Đừng tin bản tin ngày mai.'],
      ['Vy (băng ghi)','Cắt, họ lên cầu thang rồi. Lấy băng rồi đi đi, đừng tìm tôi trước...']]},
    {kind:'use',save:true,cut:true,when:{bus:'stay'},goal:'Tìm xem cuộn băng của Vy còn gì',place:'bang',prop:'case',on:street(-147.8,-23.9,-19.07),within:3,time:5,lines:[
      ...ROOM,['Cắt','Trễ rồi. Chúng đốt hết băng, chảy thành một đống nhựa. Chỉ còn một mẩu.'],
      ['Cắt','Nhãn còn đọc được: "Lâm, 6 giờ". Mỗi tháng một cuộn.']],
      at:[[.5,['Vy (băng ghi)','...Cắt, nếu anh trễ vì dừng lại cứu ai đó, thì tôi không giận đâu...']]]},
    {kind:'fight',save:true,roll:['away',0],limit:[155,185],goal:'Phá vòng vây ở phòng thu',gift:{kind:'grenade',id:'seven-e'},force:{waves:2,size:4,shields:1,shooters:3,skill:.96,roles:['captain','rush','medic']},lines:[
      TRAP,['Cắt','Có đứa chỉ huy. Hạ nó trước, bọn còn lại sẽ rối.']]},
    {kind:'go',save:true,roll:['away',1],limit:[170,200],goal:'Chạy thoát khỏi khu phòng thu',place:'thoat',on:street(-196,-95),within:7,gift:{kind:'smoke',id:'seven-s'},force:{waves:2,size:5,shields:0,shooters:3,skill:.96,roles:['rush','rush','bomber']},lines:[
      TRAP,['Cắt','Đông quá, không ở lại được. Tung khói rồi chạy!']]},
    {kind:'go',timed:true,roll:['away',1],goal:'Chạy thoát khỏi khu phòng thu',place:'thoat-2',on:street(-20,-226),within:9,force:{waves:1,size:4,shooters:3,skill:.96,roles:['rush','rush']},lines:[
      ['Cắt','Quảng trường cũng đầy chúng. Lên phố lớn phía bắc, nấp dọc hai hàng tường đất mà đi!']]},
    {kind:'go',timed:true,roll:['away',1],goal:'Chạy thoát khỏi khu phòng thu',place:'thoat-3',on:street(250,-226),within:12,force:{waves:1,size:4,shooters:3,skill:.96,roles:['rush','bomber']},lines:[
      ['Cắt','Còn một đoạn nữa. Có xe thì lấy xe!']],
      wake:{goal:'Chặn đứng toán đuổi theo',force:{waves:1,size:4,shooters:3,skill:.96,roles:['captain','rush']},lines:[['Cắt','Hết đường chạy rồi. Vậy thì tới lượt chúng nó.']]}},
    {kind:'talk',cut:true,when:{khoi:LED},lines:[
      LISTED,
      ['Cắt','Cô ấy đâu?'],
      ['Khôi','Ở với tôi. Cậu có một cuốn sổ, tôi có một người. Nghĩ đi.'],
      ['Khôi','Đêm nay tôi tắt đèn thành phố. Để xem không có cô ấy, cậu đi bằng gì.']]},
    {kind:'talk',cut:true,when:{khoi:HURT},lines:[
      ['Khôi','Cậu bắn tôi đau thật đấy, Cắt. Nhưng tôi vẫn tới chỗ cô ấy trước cậu.'],
      ['Cắt','Cô ấy đâu?'],
      LISTED,
      ['Khôi','Ở với tôi. Cậu có một cuốn sổ, tôi có một người. Nghĩ đi.'],
      ['Khôi','Đêm nay tôi tắt đèn thành phố. Trong tối, người bị thương cũng ngang người khỏe.']]}
  ]
}
// Of beats that are one another's versions each has a box of its own.
for (const [k,b] of seven.beats.entries()) if (b.gift) b.gift = {...b.gift,id:b.gift.id+'-'+k}
