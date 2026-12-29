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
// and then says which street is open; if not, those of the barge do. Vy's brother, a friend, opens the avenue.
import {HA,LAM} from './saga.js'
import {BREAKS,COURIER,FIRST,SQUARE,TANKS,WORKS,street} from './avenue.js'

const HURT = 'hurt', LED = ['free',null], DEAD = ['dead',null]
// Who may be on the hospital boat; `NONE`: no one is.
const ABOARD = [['Lâm',{lam:'alive'}],['Hà',{ha:'alive'}]], NONE = {lam:DEAD,ha:DEAD}
// The first drive: who comes, by the dice; a hurt colonel has fewer to send.
const out = (k, khoi, hounds, sides, lines) => ({kind:'go',save:true,roll:['out',k],when:{khoi},limit:[200,230],hounds,sides,size:4,goal:'Lấy xe, chạy về phía phòng thu',place:'chan',on:street(3142,88),within:18,lines:[
  ['Cắt','Đường chỉ còn lác đác vài chiếc xe. Lại gần một chiếc, bấm F.'],
  ['Cắt','Một tay cầm lái, một tay cầm súng: giữ chuột phải để ngắm, chuột trái để bắn.'],...lines]})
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
const CROSS = ['Phố phía nam chỉ có rào gỗ.','Phố phía nam cũng bê tông. TNT, hoặc vòng xa lên đại lộ phía bắc.']
// The cars he has shaken off have found him again.
const CAUGHT = {goal:'Chặn đứng toán đuổi theo',force:{waves:1,size:4,shooters:3,skill:.94,roles:['rush','medic']},lines:[['Cắt','Chúng bám suốt từ bờ hồ tới giờ. Dừng xe, giải quyết ở đây.']]}
const again = (k, khoi) => ({kind:'go',save:true,roll:['cross',k],when:{khoi},limit:[170,200],goal:khoi === HURT ? 'Tìm đường vượt chốt thứ hai' : 'Tìm đường tránh xe tăng',place:khoi === HURT ? 'qua2h' : 'qua2',on:street(1250,88),within:18,hounds:{n:2,men:2,at:[.2,.6]},sides:[[1880,101.2]],size:4,wake:CAUGHT,
  ...k && {gift:{kind:'tnt',id:'seven-t2',on:street(1566,243)},bar:{name:'chot-2',n:3,shields:0,at:[1541,243,-19.2]}},lines:khoi === HURT ? [
    ['Cắt','Lại bê tông chắn ngang đại lộ. '+CROSS[k]]] : [
    ['Khôi','Tôi đang ngồi trong một thứ rất to, Cắt. Ngay giữa đại lộ. Lại đây chào nhau.'],
    ['Cắt','Xe tăng! Đừng lao thẳng vào nó. '+CROSS[k]]]})

// The tank, in its lane or on the plaza; led by the colonel, or alone.
const LANE = [['Cắt','Tia đỏ là nó đang ngắm. Hai giây: nấp sau tường đất, hoặc chạy ra khỏi vòng.'],['Cắt','Ba quả tên lửa. Bắn xong là đổi chỗ nấp.']]
const PLAZA = [['Cắt','Nó chạy vòng quanh đài phun nước giữa quảng trường, cứ đều đều một vòng.'],['Cắt','Đặt TNT trên đường nó đi, chờ nó tới. Thêm một quả tên lửa là xong.']]
const tank = (k, when, force, lines) => ({kind:'break',save:true,cut:true,roll:['tank',k],when,unless:'xe-a',goal:'Phá hủy xe tăng',what:k ? 'xe-b' : 'xe-7',gift:k ? {kind:'tnt',id:'seven-r',on:street(-198,-120)} : {kind:'rocket',id:'seven-r'},...force ? {force} : {wake:CREW},lines:[...lines,...k ? PLAZA : LANE]})
const GUARD = {waves:1,size:4,shields:1,shooters:2,skill:.94,roles:['captain','rush','medic']}
// Alone it has only those who were asleep in the houses by it.
const CREW = {goal:'Hạ toán lính của xe tăng',force:{waves:1,size:3,shooters:2,skill:.92,roles:['rush']},lines:[['Cắt','Xe cháy rồi, giờ bộ binh của nó mới chạy ra. Trễ quá.']]}
const HAIL = ['Khôi','Chào mừng tới phố nhà cô ấy. Bộ binh, theo xe tăng. Đừng để cậu ta tới gần cánh cửa.']
const ALONE = ['Lính Khôi','Đại tá không trả lời... Cứ thấy gì động đậy là bắn!']

// How the last of it goes: against those who come in, or out through them.
const TRAP = ['Cắt','Chúng để cái máy lại làm mồi. Cả phố đang kéo tới.']

export const seven = {
  title:'Đường máu', number:7, left:'Còn 17 giờ', next:'Chương 8: Thành phố tối', post:'q', base:SQUARE, start:{position:[4150,-19.05,79.6],yaw:Math.PI/2,pitch:-.02}, knows:['grenade','rocket'],
  wheel:true, works:WORKS, breaks:BREAKS, tanks:TANKS, boats:[{kind:'boat',x:4256,z:-52,yaw:Math.PI}],
  friend:{place:'nguoi',yaw:2.6,seed:52}, friends:[{place:'nguoi',yaw:-2.8,seed:63,dx:1.5,dz:.5},{place:'nguoi',yaw:2.9,seed:78,dx:-1.6,dz:.3}],
  beats:[
    {kind:'talk',when:{lam:'alive'},lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi. ...Vy?'],
      ['Lâm','Cô ấy tắt máy một tiếng rồi, Cắt. Tôi ở trên thuyền cứu thương, giữa hồ, ngay trước mặt anh.'],
      ['Lâm','Tôi nghe được sóng của chúng. Cho thuyền vào bờ đi, tôi dò đường tới chỗ Vy cho anh.']]},
    // She has not forgiven him, and helps for Vy's sake.
    {kind:'talk',when:{ha:'alive'},lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi. ...Vy?'],
      ['Hà','Hà đây. Vy tắt máy một tiếng rồi. Tôi ở trên thuyền cứu thương, giữa hồ, ngay trước mặt anh.'],
      ['Hà','Chuyện Lâm tôi chưa quên. Nhưng tôi nghe được sóng của chúng. Cho thuyền vào bờ, tôi dò đường cho.']]},
    {kind:'talk',when:NONE,lines:[
      ['Cắt','Vy, tôi xuống núi rồi. Trả lời đi. ...Vy?'],
      ['Cắt','Lâm, nếu là anh thì anh đã biết đường nào còn thông. Giờ tôi phải tự tìm thôi.',LAM],
      ['Cắt','Hà nghe được sóng của chúng, mà tôi bỏ cô ấy lại rồi. Giờ tôi phải tự tìm đường thôi.',HA],
      ['Cắt','Phòng thu của cô ấy ở bờ tây, bốn cây số. Phải có xe.']]},
    ...ABOARD.flatMap(([who,is]) => [{kind:'clear',save:true,when:{...is,boatmen:'saved'},captors:3,limit:[150,180],goal:'Mở bến cho thuyền cứu thương',place:'ho',on:street(4222,-45),wake:SHORE,lines:[
      ['Người lái thuyền','Anh Cắt, tôi đây! Tôi dụ bớt bọn chúng đi rồi, trên bờ còn vài tên thôi.'],
      [who,'Thuyền trúng đạn, nước vào rồi. Nhanh lên Cắt!',LAM],
      [who,'Thuyền trúng đạn, nước vào rồi! Nhanh lên. Lần này nhìn cho kỹ rồi hãy bắn!',HA]]},
    {kind:'clear',save:true,when:{...is,boatmen:['lost',null]},captors:5,shields:1,limit:[150,180],goal:'Mở bến cho thuyền cứu thương',place:'ho',on:street(4222,-45),wake:SHORE,lines:[
      [who,'Chúng giữ bến, cứ thấy thuyền là bắn. Thuyền trúng đạn, nước vào rồi. Nhanh lên Cắt!',LAM],
      [who,'Chúng giữ bến, cứ thấy thuyền là bắn. Nước vào rồi! Lần này nhìn cho kỹ rồi hãy bắn!',HA]]}]),

    // By car, and not alone.
    out(0,LED,{n:2,men:2,at:[.14,.5]},[],[TOLD]),
    out(1,LED,{n:1,men:3,at:[.34]},[[3700,101.2]],[TOLD]),
    out(0,HURT,{n:1,men:2,at:[.2]},[],[LOST]),
    out(1,HURT,{n:1,men:2,at:[.45]},[[3700,101.2]],[LOST]),
    past(null,{brother:'friend'},[
      ['Em trai Vy','Anh Cắt, chốt đại lộ là người của em. Em dẹp khối bê tông rồi, cứ chạy thẳng!'],
      ['Em trai Vy','Tìm chị ấy giúp em. Em không vào được khu đó.']]),
    ...WAYS.flatMap(([a,b],k) => [
      ...ABOARD.map(([who,is]) => past(k,{brother:['bound','dead',null],...is},[[who,a],X])),
      past(k,{brother:['bound','dead',null],...NONE,barge:'saved'},[['Người lái đò','Anh Cắt, chúng tôi ở khắp phố đây. '+b],X]),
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
      ['Cắt','Lệnh viết tay: "Đưa cô ta đi trước khi trời tối. Băng ghi âm thì đốt hết". Vậy là Vy còn sống.']]},

    again(0,LED),again(1,LED),again(0,HURT),again(1,HURT),

    {kind:'choose',id:'bus',save:true,cut:true,goal:'Chọn việc phải làm ngay',options:[
      {id:'stay',title:'Dừng lại cứu người',text:'Hơn hai chục người bị nhốt trong xe buýt, sắp bị đốt. Dừng lại thì chắc chắn tới phòng thu trễ.'},
      {id:'on',title:'Chạy tiếp tới chỗ Vy',text:'Còn kịp lấy đoạn băng của Vy trước khi chúng đốt nó. Người trên xe thì không ai cứu.'}]},
    {kind:'clear',save:true,when:{bus:'stay'},captors:5,shields:1,limit:[150,180],goal:'Hạ bọn canh xe buýt',place:'bus',on:street(1050,34.5),wake:{goal:'Đừng để chúng châm lửa xe buýt',force:{waves:1,size:4,shooters:3,skill:.94,roles:['rush','bomber']},lines:[['Người trên xe','Còn nữa kìa! Mấy tên cầm đuốc chạy tới, xe đầy mùi xăng rồi!']]},gift:{kind:'grenade',id:'seven-b'},lines:[
      ['Người trên xe','Cứu với! Chúng khóa cửa, chúng tưới xăng rồi!']]},
    {kind:'use',save:true,when:{bus:'stay'},goal:'Phá khóa, mở cửa xe buýt',place:'bus',time:4,within:3.4,facts:{folk:'saved',tape:'lost'},lines:[
      ['Cắt','Lùi vào trong! Tôi phá khóa đây.']]},
    {kind:'talk',when:{bus:'stay',family:'saved'},place:'nguoi',on:street(1050,35.4),gift:{kind:'rocket',id:'seven-k'},lines:[
      ['Người trên xe','Hai mươi ba người, đủ cả! Bà ngoại ở phố ga dặn: gặp anh Cắt thì đưa thùng này cho anh.'],
      ['Người trên xe','Chúng tôi nhớ mặt anh rồi. Khi nào anh cần, cả khu này sẽ ra.']]},
    {kind:'talk',when:{bus:'stay',family:['lost',null]},place:'nguoi',on:street(1050,35.4),gift:{kind:'medkit',id:'seven-m'},lines:[
      ['Người trên xe','Hai mươi ba người, đủ cả! Chúng tôi nhớ mặt anh rồi.'],
      ['Người trên xe','Khi nào anh cần, cả khu này sẽ ra. Đi cứu bạn anh đi!']]},
    {kind:'go',save:true,when:{bus:'stay'},limit:[160,185],hounds:{n:2,men:3,at:[.25,.6]},sides:[[900,101.2],[540,-212.6]],size:4,goal:'Chạy lên phố phía bắc, tới gần phòng thu',place:'dailo',on:street(6,-226),within:16,lines:[
      ['Cắt','Vy, tôi vẫn nói đây, phòng khi cô nghe được. Tôi tới trễ. Đừng giận.']]},
    {kind:'go',save:true,when:{bus:'on',arms:['sunk',null]},limit:[150,170],hounds:{n:2,men:2,at:[.12,.5]},sides:[[900,101.2],[540,-212.6]],size:4,facts:{folk:'lost'},goal:'Tới phố phía bắc trước khi chúng đốt băng của Vy',place:'dailo',on:street(6,-226),within:16,lines:[
      ['Cắt','Xin lỗi... Vy, giữ máy. Tôi tới đây.'],['Cắt','Đừng nhìn gương chiếu hậu.']]},
    {kind:'go',save:true,when:{bus:'on',arms:'loose'},limit:[150,170],hounds:{n:2,men:3,at:[.12,.5]},sides:[[900,101.2],[540,-212.6]],size:4,facts:{folk:'lost'},goal:'Tới phố phía bắc trước khi chúng đốt băng của Vy',place:'dailo',on:street(6,-226),within:16,lines:[
      ['Cắt','Xin lỗi... Vy, giữ máy. Tôi tới đây.'],['Cắt','Con tàu đạn hôm đó tới bờ rồi. Xe nào của chúng cũng chật súng.']]},

    ...[0,1].flatMap(k => [
      tank(k,{khoi:LED,arms:['sunk',null]},GUARD,[HAIL]),
      tank(k,{khoi:LED,arms:'loose'},{...GUARD,size:5,roles:['captain','bomber','bomber','rush']},[HAIL]),
      tank(k,{khoi:HURT},null,[ALONE])]),
    {kind:'go',save:true,limit:[150,180],patrol:2,sides:[[-196,-95]],size:4,goal:'Tới phòng thu của Vy',place:'phong',on:street(-131,-19,-19.07),within:5,lines:[
      ['Cắt','Xưởng may bỏ hoang phía nam quảng trường. Cô ấy giấu phòng thu ở cuối xưởng.'],
      ['Cắt','Khóa cửa đi, Vy. Tôi tới rồi.']]},
    {kind:'use',save:true,cut:true,when:{bus:'on'},facts:{tape:'kept',proof:'+1'},goal:'Lấy đoạn băng của Vy',place:'bang',prop:'case',on:street(-147.8,-23.9,-19.07),within:3,time:7,lines:[
      ['Cắt','Cửa sau bị phá, ghế đổ. Không có ai. Nhưng máy còn ấm, băng vẫn quay.']],
      at:[[.3,['Vy (băng ghi)','Tôi là Vy. Đây là tên và số tiền trong cuốn sổ. Đừng tin bản tin ngày mai.']],[.7,['Vy (băng ghi)','Cắt, họ lên cầu thang rồi. Lấy băng rồi đi đi, đừng tìm tôi trước...']]]},
    {kind:'use',save:true,cut:true,when:{bus:'stay'},goal:'Tìm trong đống băng cháy',place:'bang',prop:'case',on:street(-147.8,-23.9,-19.07),within:3,time:5,lines:[
      ['Cắt','Trễ rồi. Chúng đốt hết băng, chảy thành một đống nhựa. Chỉ còn một mẩu.']],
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
      ['Khôi','Phòng thu đẹp đấy. Cô ấy tự tay dán giấy tiêu âm.'],
      ['Cắt','Cô ấy đâu?'],
      ['Khôi','Ở với tôi. Cậu có một cuốn sổ, tôi có một người. Nghĩ đi.'],
      ['Khôi','Đêm nay tôi tắt đèn thành phố. Để xem không có cô ấy, cậu đi bằng gì.']]},
    {kind:'talk',cut:true,when:{khoi:HURT},lines:[
      ['Khôi','Cậu bắn tôi đau thật đấy, Cắt. Nhưng tôi vẫn tới chỗ cô ấy trước cậu.'],
      ['Cắt','Cô ấy đâu?'],
      ['Khôi','Ở với tôi. Cậu có một cuốn sổ, tôi có một người. Nghĩ đi.'],
      ['Khôi','Đêm nay tôi tắt đèn thành phố. Trong bóng tối, một người bị thương cũng ngang một người khỏe.']]}
  ]
}
// Of beats that are one another's versions each has a box of its own.
for (const [k,b] of seven.beats.entries()) if (b.gift) b.gift = {...b.gift,id:b.gift.id+'-'+k}
