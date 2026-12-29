// Chapter 6, "Đường lên núi" (see one.js and director.js for how a chapter is
// written): a duel of marksmen (`duel`, six-scene.js) up through the Swiss
// village and over the roofed bridge, past wires and mines, into the castle
// on the water; a safe with two locks; and there the squad's old colonel, who
// turns out to be alive. Lâm takes the bullet meant for Cắt, and he lives
// only if they stay with him. Where Lâm was killed in chapter 2 (`held`,
// saga.js) it is engineer Hà who sits there: she knows who shot him, will not
// be helped by that man, and runs into the bullet meant for him. The dice say where the traps lie, which way to
// the inner court is watched (`way`) and how Khôi gets away (`flee`).
//
// Of what was settled before: those of the barge and those of the island bring
// a box each; where the island's bombs went off the castle has been warned.
// The safe is the one thing here that may be lost for good.
import {BLOCK,BREAKS,FLEES,LOCK,PASS,SAFE,SPAN,WORKS,YARD,castle,place} from './castle.js'
import {HA,LAM} from './saga.js'
import {scene} from './six-scene.js'

const brother = 'Em trai Vy'
// Who is held there: one of these two, never both. What they say as they are
// cut loose, and once they are hit.
const HELD = [
  {when:LAM,place:'lam',name:'Lâm',him:'anh ấy',fact:'lam',untie:[
    ['Khôi','Tôi cần cô gái đọc tin, không cần anh kỹ sư. Cậu ở đây càng lâu càng tốt.'],
    ['Lâm','Cắt? Đừng đứng đó... ông ta cố tình để anh vào đấy. Cắt dây mau lên!'],
    ['Lâm','Thẻ mở phòng máy tháp Eiffel, trong đế giày tôi. Lấy đi, nhanh... có người đang ngắm xuống đây!']],
  dying:['Vy à... sáu giờ rồi. Hôm nay nước trong, gió nhẹ.','Ăn sáng... chưa...'],
  bind:[['Lâm','Anh vừa để lọt người đáng bắt nhất.'],['Cắt','Tôi bỏ người ở lại một lần rồi. Nằm yên.']]},
  {when:HA,place:'ha',name:'Hà',him:'cô ấy',fact:'ha',untie:[
    ['Khôi','Lâm thì cậu bắn giúp tôi rồi. Giờ tôi chỉ cần cô gái đọc tin. Cậu ở đây càng lâu càng tốt.'],
    ['Hà','Anh là người bắn Lâm. Đừng đụng vào tôi.'],
    ['Hà','Thẻ mở phòng máy tháp Eiffel, cho Vy, không phải cho anh. Nhanh lên... có người đang ngắm xuống đây!']],
  dying:['Số lẻ thứ ba... không phải ba...','Là...'],
  bind:[['Hà','Anh để ông ta thoát... vì tôi à?'],['Cắt','Tôi đã để một người chết ở Venice. Không có người thứ hai. Nằm yên.']]}]
// To the inner court, by what the dice and the safe have come to.
const SHUTTING = name => ({goal:'Giữ sân trong, đừng để chúng đưa '+name+' đi',force:{waves:1,size:4,shooters:3,skill:.98,shields:1,roles:['captain','rush']},lines:[
  ['Vy','Chúng cho một toán xuống dời '+name+' đi chỗ khác! Chặn chúng ngay trong sân!']]})
const toCourt = (way, safe, {when, name, place:id}) => ({kind:'clear',save:true,roll:['way',way],when:{...when,safe},limit:[160,190],captors:5,shields:1,wake:SHUTTING(name),goal:'Vào sân trong, hạ bọn canh '+name,place:'court',on:castle(-1,14.4),bar:way ? YARD : PASS,gift:{kind:'tnt',id:'six-w-'+id+way+safe},lines:[
  ...safe === 'open' ? [['Cắt','Lệnh này ký ba tháng sau đám tang của ông ấy. Đúng nét chữ đó.'],['Vy','Vậy người trong quan tài là ai?']] : [],
  way ? ['Vy','Sân nhỏ phía tây có một toán chặn. Lối chính quanh tháp thì trống... trống quá. Coi chừng bẫy.']
    : ['Vy','Lối chính quanh tháp có một toán chặn, có cả khiên. Sân nhỏ phía tây thì không ai canh.'],
  ['Cắt','Còn đoạn tường nứt ở sân tây, dấu vàng. Một gói TNT là qua.']]})

// The northern court. The castle has been warned where the bombs on the island
// went off: one wave more, and the time for it.
const YARDS = [[['clear',null],2,[175,205]],['lost',3,[215,245]]].map(([bombs,waves,limit]) => ({kind:'fight',save:true,when:{bombs},duel:{at:'north',men:2,after:6},limit,goal:'Chiếm sân trước khi cổng trong khóa lại',gift:{kind:'rocket',id:'six-c'+waves},force:{waves,size:5,shields:1,shooters:3,skill:1,roles:['captain','bomber','medic']},lines:[
  ['Vy','Tiếng nổ ngoài đảo vọng tới đây rồi, chúng gọi thêm một toán về giữ sân.',{bombs:'lost'}],
  ['Vy','Bẫy đấy! Trên tường phía bắc có hai tay súng! Nhanh lên, chúng đang khóa cổng trong.'],
  ['Vy','Kỹ sư anh cứu ngoài đảo dặn: sân tây có đoạn tường nứt, dấu vàng, thuốc nổ là đổ.',{engineer:['power','radio']}],
  ['Vy','Tôi tìm ra bản vẽ cũ: sân tây có đoạn tường nứt, dấu vàng, thuốc nổ là đổ.',{engineer:null}]]}))

// Who comes where he was done sooner than anyone would think (`wake`, director.js).
const LOWER = {goal:'Hạ toán lính từ dưới dốc kéo lên',duel:null,force:{waves:1,size:4,shooters:3,skill:.95,roles:['rush','medic']},lines:[
  ['Vy','Chưa xong đâu! Một toán từ dưới dốc đang kéo lên quảng trường!']]}

export const six = {
  title:'Đường lên núi', number:6, left:'Còn 26 giờ', next:'Chương 7: Đường máu', post:'c', start:{position:[3700,-19.05,101.4],yaw:-Math.PI/2,pitch:-.02}, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, friend:{place:'lam',yaw:-Math.PI/2,seed:21}, friends:[{place:'ha',yaw:-Math.PI/2,seed:58}], scene,
  beats:[
    {kind:'talk',when:{book:['read',null]},lines:[
      ['Cắt','Cuốn sổ có chữ ký của tổ tôi. Chúng tôi đã ký mà không đọc.'],
      ['Vy','Lệnh nào cũng gửi từ tòa lâu đài trên núi. Lâm cũng bị giam ở đó.',LAM],
      ['Vy','Lệnh nào cũng gửi từ tòa lâu đài trên núi. Hà cũng bị giam ở đó.',HA],
      ['Cắt','Căn cứ C ở sau lưng rồi. Ta vòng qua nó, lên thẳng làng Thụy Sĩ.']]},
    {kind:'talk',when:{book:'lost'},lines:[
      ['Cắt','Mất cuốn sổ rồi. Giờ chỉ còn Lâm nhớ trong đó viết gì.',LAM],
      ['Vy','Chúng giam anh ấy trong tòa lâu đài trên núi. Lệnh nào cũng gửi từ đó.',LAM],
      ['Cắt','Mất cuốn sổ rồi. Lâm thì không còn. Giờ chỉ còn Hà nhớ trong đó viết gì.',HA],
      ['Vy','Chúng giam cô ấy trong tòa lâu đài trên núi. Lệnh nào cũng gửi từ đó.',HA],
      ['Cắt','Căn cứ C ở sau lưng rồi. Ta vòng qua nó, lên thẳng làng Thụy Sĩ.']]},
    {kind:'talk',when:{bombs:'clear'},gift:{kind:'rocket',id:'six-b'},lines:[
      ['Người đánh cá','Anh Cắt! Cả đảo góp thùng này, bác Mẫn ghi sổ đủ từng món. Cầm lên núi mà dùng.']]},
    // One clock for the block on the road and the rest of the way.
    {kind:'clear',save:true,limit:[165,195],captors:5,shields:1,sides:[[3850,101.2]],size:4,goal:'Phá chốt chặn trên đường lên núi',place:'chot',on:place(...BLOCK),gift:{kind:'grenade',id:'six'},lines:[
      ['Vy','Chúng dựng chốt chặn đường lên núi, sắp có thêm quân! Lấy một chiếc xe, tới đó phá ngay!'],
      ['Vy','Đường vòng qua ngọn núi nhọn, chốt ở ngay chân núi. Dọc đường có một toán phục sẵn.']]},
    {kind:'go',save:true,timed:45,goal:'Chạy tiếp lên làng trước khi viện binh tới',place:'village',on:place(4110,-216),within:20,lines:[
      ['Vy','Đường thông rồi. Làng ở ngay phía bắc!']],
      at:[[.15,['Vy','Sắp sáu giờ rồi. Lại một sáng nữa máy không reo.',LAM]],[.15,['Cắt','Sáu giờ kém năm, Vy. Gió hai mét, trời trong. Số tôi đoán thôi.',HA]],
        [.28,['Vy','Hà với Lâm cãi nhau từng số lẻ. Lâm kể, lần nào cô ấy cũng đúng.',HA]],[.45,['Vy','Cáp treo bị khóa rồi. Vào lâu đài chỉ còn cây cầu gỗ qua hồ.']],[.7,['Cắt','Sao trên đường không có lính?']],[.72,['Vy','Vì chúng ở trên cao. Lính bắn tỉa.']]]},

    // The long gun: from those who remember him, or as Vy finds it.
    {kind:'use',save:true,when:{family:'saved'},goal:'Lấy súng ngắm trong thùng',place:'hide',prop:'case',on:place(4106.4,-239,.13),time:2.5,within:3.2,lines:[
      ['Người mẹ','Nhà tôi ở làng này. Khẩu súng săn của chồng tôi còn trong thùng đầu làng, anh lấy đi.']]},
    {kind:'use',save:true,when:{family:['lost',null]},goal:'Lấy súng ngắm trong thùng',place:'hide',prop:'case',on:place(4106.4,-239,.13),time:2.5,within:3.2,lines:[
      ['Vy','Đầu làng có cái thùng của đội săn. Trong đó phải có súng ngắm, anh sẽ cần đấy.']]},
    {kind:'talk',when:{brother:'friend'},tune:'ut',lines:[['Vy','Út, em huýt thế cả làng nghe đấy.',null,{for:4}],[brother,'Tại em sợ. Trên này cao như thang máy vậy.']]},
    {kind:'clear',save:true,when:{brother:'friend'},scene:'gun',duel:{at:'village',men:5,after:5},patrol:1,wake:LOWER,goal:'Hạ lính bắn tỉa trong làng',place:'square',on:place(4109.5,-344,.14),lines:[
      [brother,'Anh Cắt, trên làng có sáu tay súng. Em tháo đạn của một tên rồi, còn năm.'],
      ['Vy','Thấy tia đỏ là hắn đang ngắm: nấp ngay. Mỗi tên giữ một chỗ: bắn xong hắn thụp xuống, rồi ló ra đúng chỗ cũ.']]},
    {kind:'clear',save:true,when:{brother:['bound','dead',null]},scene:'gun',duel:{at:'village',men:6,after:5},patrol:1,wake:LOWER,goal:'Hạ lính bắn tỉa trong làng',place:'square',on:place(4109.5,-344,.14),lines:[
      // Where he would have told them.
      [null,'',{brother:'dead'},{for:3.5}],['Vy','...Không có ai báo trước nữa. Để tôi tự đếm.',{brother:'dead'}],
      ['Vy','Sáu tay súng trên mấy ban công, hai bên đường làng.'],
      ['Vy','Thấy tia đỏ là hắn đang ngắm: nấp ngay. Mỗi tên giữ một chỗ: bắn xong hắn thụp xuống, rồi ló ra đúng chỗ cũ.']]},

    {kind:'talk',when:{barge:'saved'},gift:{kind:'medkit',id:'six-d'},lines:[
      ['Người lái đò','Mười hai người chúng tôi góp cho anh túi cứu thương này, để dưới hiên.']]},
    {kind:'go',save:true,when:{barge:'saved'},goal:'Tới cầu gỗ, hạ lính bắn tỉa giữ cầu',place:'shore',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-v'},lines:[
      ['Vy','Sạch rồi. Người trên sà lan anh cứu đang đốt lửa bên kia hồ, tốp tuần tra kéo hết sang đó.'],
      ['Vy','Bờ hồ đang trống. Đi nhanh đi.']]},
    {kind:'go',save:true,when:{barge:['lost',null]},patrol:2,size:5,goal:'Tới cầu gỗ, hạ lính bắn tỉa giữ cầu',place:'shore',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-v2'},lines:[
      ['Vy','Sạch rồi. Cầu ở bờ hồ phía đông. Dọc bờ còn hai tốp tuần tra, tránh hoặc hạ.'],
      ['Vy','Giá mười hai người ở sà lan còn sống, họ đã dụ chúng đi giúp anh.',{barge:'lost'}]]},
    // The bridge is to be blown: one clock till they are over it.
    {kind:'clear',save:true,timed:true,limit:[215,245],alone:1.15,duel:{at:'bridge',men:5,after:2,skill:1.05},goal:'Tới cầu gỗ, hạ lính bắn tỉa giữ cầu',place:'bridge',on:place(4284,-431),lines:[
      ['Cắt','Hai trăm mét, trống trơn. Đúng kiểu cầu tôi ghét.'],
      ['Vy','Năm tên: tìm trên mái cầu và trên cột cáp treo. Nấp sau bao cát mà bắn trả.'],
      ['Vy','Nhanh lên, chúng đang nối dây kích nổ dưới gầm cầu! Hạ xong là phải qua ngay!']]},
    {kind:'go',save:true,timed:70,bar:SPAN,goal:'Qua cầu trước khi chúng giật sập',place:'gate',on:castle(-25,-19),within:4,lines:[
      ['Vy','Dây kích nổ nối gần xong rồi! Giữa cầu có một toán chặn, vừa bắn vừa chạy!'],
      ['Vy','Trên cầu có bẫy, cái bên trái, cái bên phải. Lách qua, hoặc bắn nổ từ xa.']]},

    ...YARDS,
    {kind:'solve',save:true,riddle:'safe',level:2,limit:[155,185],goal:'Mở két của chỉ huy',place:'safe',prop:'safe',on:SAFE,panel:'lock',panelProp:'lock',panelOn:LOCK,force:{waves:2,size:3,shooters:2,skill:.95,roles:['rush']},facts:{safe:'open',proof:'+1'},
      stake:{name:'Két của chỉ huy',won:'Biết nơi chúng nhốt người, các chốt sau hiện trên bản đồ.',lost:'Phải tự đi tìm người, gặp thêm một toán, bản đồ để trống.',later:'chương 7, 8, 9'},lines:[
      ['Vy','Chúng định chở cái két này đi! Nó có hai ổ khóa đặt xa nhau, số của ổ này ghi ở ổ kia.']],
      fail:{facts:{safe:'shut'},lines:[['Cắt','Két tự khóa cứng rồi.'],['Vy','Bỏ đi. Tìm Lâm trước đã.',LAM],['Vy','Bỏ đi. Tìm Hà trước đã.',HA]]}},
    ...HELD.flatMap(who => [toCourt(0,'open',who),toCourt(0,'shut',who),toCourt(1,'open',who),toCourt(1,'shut',who)]),

    // He speaks while Lâm is cut loose; no one stands and listens.
    ...HELD.map(({when, place:id, name, untie}) => ({kind:'use',save:true,when,scene:'khoi',goal:'Cởi trói cho '+name,place:id,on:castle(15.6,8.6),time:4,within:3.4,lines:[
      ['Giọng lạ','Vẫn vào bằng cửa chính. Tôi dạy cậu tệ thật.'],
      ['Cắt','...Đại tá Khôi. Tôi đã khiêng quan tài của ông.'],
      ['Khôi','Quan tài nhẹ, đúng không? Cậu chưa bao giờ hỏi.'],
      ...untie]})),
    {kind:'talk',cut:true,scene:'shot',lines:[
      ['Cắt','Lâm! ...Viên đó nhắm vào tôi.',LAM],
      ['Lâm','Tôi thấy trước anh. ...Mấy giờ rồi?',LAM],
      ['Cắt','Gần sáu giờ.',LAM],
      ['Lâm','Vậy đưa máy đây. Sáng nay tôi chưa gọi Vy.',LAM],
      ['Cắt','Hà! Cô chạy ra làm gì... Viên đó nhắm vào tôi.',HA],
      ['Hà','Tôi chỉ muốn tránh xa anh thôi. ...Bảng số cuối, sai ở số lẻ thứ ba.',HA],
      ['Cắt','Nằm yên đã.',HA],
      ['Hà','Lâm viết ba, tôi cãi rồi. Phải là...',HA],
      ['Vy','Cắt, Khôi đang chạy ra cầu!']]},
    ...HELD.map(({when, name, him, fact}) => ({kind:'choose',id:'court',save:true,when,goal:'Chọn ngay, '+name+' mất máu nhiều',options:[
      {id:'stay',title:'Ở lại cứu '+name,text:'Băng cho '+him+', giữ sân tới khi thuyền đến. Khôi sẽ thoát.',facts:{[fact]:'alive',khoi:'free'}},
      {id:'go',title:'Đuổi theo Khôi',text:'Bắn hạ được ông ta thì Vy đỡ nguy. Nhưng '+name+' sẽ không qua khỏi.',facts:{[fact]:'dead',khoi:'hurt'}}]})),

    // His guard first, who are to keep them in the court while he gets away.
    {kind:'fight',save:true,cut:true,when:{court:'go'},limit:[185,215],goal:'Phá toán cận vệ, đuổi theo Khôi',gift:{kind:'grenade',id:'six-g'},force:{waves:2,size:4,shields:1,shooters:3,skill:1,roles:['captain','rush','medic']},lines:[
      ['Lâm','Đi đi... đừng để ông ta tới chỗ Vy.',LAM],['Hà','Đi đi. Tôi có mong anh ở lại đâu.',HA],
      ['Khôi','Cận vệ, giữ chân cậu ta trong sân. Hai phút là đủ cho tôi.']]},
    ...FLEES.map((way,k) => ({kind:'chase',timed:true,when:{court:'go'},roll:['flee',k],goal:'Phá toán cận vệ, đuổi theo Khôi',quarry:{who:'khoi',way,far:70,least:.62},lines:[
      ['Vy','Ông ta ra khỏi tháp rồi, chạy về phía cầu! Đuổi theo!']],
      at:HELD.flatMap(({when, name, dying}) => dying.map((text,n) => [[.18,.42][n],[name,text,when]])).sort((a,b) => a[0]-b[0])})),
    {kind:'talk',cut:true,when:{court:'go'},scene:'won',lines:[
      ['Cắt','Ông ta trúng đạn, rơi xuống hồ rồi. Có ca nô vớt đi. Lâm?',LAM],
      ['Cắt','Ông ta trúng đạn, rơi xuống hồ rồi. Có ca nô vớt đi. Hà?',HA],
      [null,'',null,{for:4}],
      ['Vy','...Tôi chưa kịp nói là tôi ăn rồi.',LAM],
      ['Vy','Là bốn. Tôi vừa dò lại. ...Cô ấy đúng.',HA],
      [null,'',null,{for:6}],
      ['Cắt','Khôi nói cần cô gái đọc tin. Vy, cô đang ở đâu?']]},

    ...HELD.map(({when, place:id, name, bind}) => ({kind:'use',save:true,cut:true,when:{...when,court:'stay'},goal:'Băng cho '+name,place:id,time:5,within:3.4,lines:bind})),
    {kind:'fight',save:true,when:{court:'stay',boatmen:'saved'},duel:{at:'south',men:2,after:9},limit:[180,210],goal:'Giữ người bị thương, dọn sân cho thuyền vào',gift:{kind:'rocket',id:'six-l'},force:{waves:2,size:6,shields:1,shooters:3,skill:1,roles:['rush','bomber','medic']},lines:[
      ['Người lái thuyền','Anh Cắt, tôi vào cửa nước sau tường đây! Dọn sạch sân đi, tôi đỡ anh ấy lên!',LAM],
      ['Người lái thuyền','Anh Cắt, tôi vào cửa nước sau tường đây! Dọn sạch sân đi, tôi đỡ cô ấy lên!',HA]]},
    {kind:'fight',save:true,when:{court:'stay',boatmen:['lost',null]},duel:{at:'south',men:2,after:9},limit:[170,200],goal:'Giữ người bị thương, dọn sân cho thuyền vào',gift:{kind:'rocket',id:'six-l2'},force:{waves:2,size:6,shields:1,shooters:3,skill:1,roles:['rush','bomber','medic']},lines:[
      ['Vy','Tôi gọi được một chiếc ca nô. Nó chỉ dám đợi sau tường vài phút, dọn sạch sân đi!']]},
    {kind:'go',save:true,cut:true,when:{court:'stay'},patrol:2,size:5,limit:[155,185],goal:'Qua cầu, xuống núi ngay',place:'back',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-o'},lines:[
      ['Lâm','Tôi lên thuyền rồi. Cà phê ở đây ngon quá, tôi uống không quen. Đi đi, Cắt.',LAM],
      ['Hà','Tôi lên thuyền rồi. Chuyện của Lâm... tôi chưa tha cho anh. Nhưng cảm ơn anh.',HA],
      ['Vy','Khôi nói cần anh ở đó càng lâu càng tốt. Tại sao?'],
      ['Cắt','Để tôi không ở chỗ khác. Vy, cô đang ở đâu?']]},

    {kind:'talk',cut:true,lines:[
      ['Vy','Phòng thu. Tôi lỡ tay pha hai cốc cà phê... Khoan, có người ngoài cửa.'],
      ['Cắt','Khóa lại. Ra bằng lối sau. Tôi xuống núi ngay.'],
      ['Vy','Cắt, nếu tôi mất sóng...']]}
  ]
}
// Lâm, or Hà, sits till he is freed, and from the shot on; a boat takes him once the
// court is theirs. One who goes after Khôi leaves him lying there.
const {beats} = six, shot = beats.findIndex(b => b.scene === 'shot')
for (const f of [six.friend,...six.friends]) Object.assign(f,{hurt:shot,gone:beats.findLastIndex(b => b.kind === 'fight')+1,bound:beats.findIndex(b => b.kind === 'use' && b.place === f.place),
  hide:beats.flatMap((b,k) => b.scene === 'khoi' || k >= shot ? [k] : [])})
