// Chapter 6, "Đường lên núi" (see one.js and director.js for how a chapter is
// written): Vạc, who was the squad's marksman, alone in the Swiss village
// (vac.js), a duel with others of that trade (`duel`, six-scene.js) at the roofed bridge, past wires and mines, into the castle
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
import {BLOCK,BOOK,BREAKS,FLEES,LOCK,PASS,SAFE,SKIFF,SPAN,WORKS,YARD,castle,place} from './castle.js'
import {HA,LAM} from './saga.js'
import {scene} from './six-scene.js'

const brother = 'Em trai Vy'
// Who is held there: one of these two, never both. What they say as they are
// cut loose, and once they are hit.
const HELD = [
  {when:LAM,place:'lam',name:'Lâm',him:'anh ấy',fact:'lam',untie:[
    ['Khôi','Tôi cần cô gái đọc tin, không cần anh kỹ sư. Cậu ở đây càng lâu càng tốt.'],
    ['Cắt','Vy, ra khỏi phòng thu ngay!'],['Vy','Tôi khóa cửa rồi. Đưa Lâm ra đã.'],
    ['Lâm','Cắt? Đừng đứng đó... ông ta cố tình để anh vào đấy. Cắt dây mau lên!'],
    ['Lâm','Nhanh lên... trên tường thành có người đang ngắm xuống đây!']],
  dying:['Vy à... sáu giờ rồi. Hôm nay nước trong, gió nhẹ.','Ăn sáng... chưa...'],
  bind:[['Lâm','Anh vừa để lọt người đáng bắt nhất.'],['Cắt','Tôi bỏ người ở lại một lần rồi. Nằm yên.']]},
  {when:HA,place:'ha',name:'Hà',him:'cô ấy',fact:'ha',untie:[
    ['Khôi','Lâm thì cậu bắn giúp tôi rồi. Giờ tôi chỉ cần cô gái đọc tin. Cậu ở đây càng lâu càng tốt.'],
    ['Cắt','Vy, ra khỏi phòng thu ngay!'],['Vy','Tôi khóa cửa rồi. Đưa Hà ra đã.'],
    ['Hà','Anh là người bắn Lâm. Đừng đụng vào tôi.',{many:null}],['Hà','Các anh là người bắn Lâm. Đừng đụng vào tôi.',{many:'yes'}],
    ['Hà','Thôi, cởi nhanh lên. Trên tường thành có người đang ngắm xuống đây!']],
  dying:['Số lẻ thứ ba... không phải ba...','Là...'],
  bind:[['Hà','Anh để ông ta thoát... vì tôi à?'],['Cắt','Tôi đã để một người chết ở Venice. Không có người thứ hai. Nằm yên.']]}]
// To the inner court, by what the dice and the safe have come to.
const SHUTTING = name => ({goal:'Giữ sân trong, đừng để chúng đưa '+name+' đi',force:{waves:1,size:4,shooters:3,skill:.98,shields:1,roles:['captain','rush']},lines:[
  ['Vy','Chúng cho một toán xuống dời '+name+' đi chỗ khác! Chặn chúng ngay trong sân!']]})
const toCourt = (way, safe, {when, name, place:id}) => ({kind:'clear',save:true,roll:['way',way],when:{...when,safe},limit:[160,190],captors:5,shields:1,wake:SHUTTING(name),goal:'Vào sân trong, hạ bọn canh '+name,place:'court',on:castle(-1,14.4),bar:way ? YARD : PASS,gift:{kind:'tnt',id:'six-w-'+id+way+safe},lines:[
  ...safe === 'open' ? [['Cắt','Lệnh này ký ba tháng sau đám tang của thầy tôi. Đúng nét chữ của thầy.'],['Vy','Vậy người trong quan tài là ai?']] : [],
  way ? ['Vy','Sân nhỏ phía tây có một toán chặn. Lối chính quanh tháp thì trống... trống quá. Coi chừng bẫy.']
    : ['Vy','Lối chính quanh tháp có một toán chặn, có cả khiên. Sân nhỏ phía tây thì không ai canh.'],
  ['Cắt','Còn đoạn tường nứt ở sân tây, dấu vàng. Một gói TNT là qua.']]})

// The northern court. The castle has been warned where the bombs on the island
// went off: one wave more, and the time for it.
const YARDS = [[['clear',null],2,[175,205]],['lost',3,[215,245]]].map(([bombs,waves,limit]) => ({kind:'fight',save:true,when:{bombs},duel:{at:'north',men:2,after:6},limit,goal:'Chiếm sân lâu đài trước khi cổng trong khóa',gift:{kind:'rocket',id:'six-c'+waves},force:{waves,size:5,shields:1,shooters:3,skill:1,roles:['captain','bomber','medic']},lines:[
  ['Vy','Tiếng nổ ngoài đảo vọng tới đây rồi, chúng gọi thêm một toán về giữ sân.',{bombs:'lost'}],
  ['Vy','Bẫy đấy! Trên tường phía bắc có hai tay súng! Nhanh lên, chúng đang khóa cổng trong.'],
  ['Vy','Kỹ sư anh cứu ngoài đảo dặn: sân tây có đoạn tường nứt, dấu vàng, thuốc nổ là đổ.',{engineer:['power','radio']}],
  ['Vy','Tôi tìm ra bản vẽ cũ: sân tây có đoạn tường nứt, dấu vàng, thuốc nổ là đổ.',{engineer:null}]]}))

// Who that is who has the village to himself, before it matters.
const WHOM = [['Cắt','Một tay súng mà giữ cả làng... Chỉ có Vạc.'],['Vy','Vạc? Người trong tổ của anh sao?'],['Cắt','Tay súng già, tám năm ngồi cạnh tôi. Giờ anh ấy bắn cho bên kia.']]
// He who comes for the wounded, and what the squad is to do meanwhile.
const TAKEN = [['anh ấy',LAM],['cô ấy',HA]].flatMap(([him,when]) => [['Người lái thuyền','Để tôi dìu '+him+' ra thuyền. Anh qua cầu, xuống núi đi!',{...when,boatmen:'saved'}],['Vy','Ca nô tới rồi, người ta dìu '+him+' ra. Anh qua cầu, xuống núi đi!',{...when,boatmen:['lost',null]}]])

// What Vạc says before he fires, by how far it is (vac.js).
const CALLS = {20:['Vạc','Hai mươi mét. Khỏi cần đo gió.'],40:['Vạc','Bốn mươi mét. Gió lặng.'],60:['Vạc','Sáu mươi mét. Gió lặng.'],80:['Vạc','Tám mươi mét. Gió tạt nhẹ sang trái.'],100:['Vạc','Một trăm mét. Gió ba mét, từ hồ lên.']}

export const six = {
  title:'Đường lên núi', number:6, left:'Còn 26 giờ', next:'Chương 7: Đường máu', post:'c', start:{position:[3700,-19.05,101.4],yaw:-Math.PI/2,pitch:-.02}, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, friend:{place:'lam',yaw:-Math.PI/2,seed:21}, friends:[{place:'ha',yaw:-Math.PI/2,seed:58},{place:'oar',yaw:-Math.PI/2,seed:33},{place:'oar-2',yaw:-Math.PI/2,seed:91}], boats:[SKIFF], scene,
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
      ['Người mẹ','Nhà ngoại tôi ở làng này. Súng săn của bố tôi còn trong thùng đầu làng, anh lấy đi.']]},
    {kind:'use',save:true,when:{family:['lost',null]},goal:'Lấy súng ngắm trong thùng',place:'hide',prop:'case',on:place(4106.4,-239,.13),time:2.5,within:3.2,lines:[
      ['Vy','Đầu làng có cái thùng của đội săn. Trong đó phải có súng ngắm, anh sẽ cần đấy.']]},
    {kind:'talk',when:{brother:'friend'},tune:'ut',lines:[['Vy','Út, em huýt thế cả làng nghe đấy.',null,{for:4}],[brother,'Tại em sợ. Em nấp trên sườn núi, cao như thang máy vậy.']]},
    {kind:'talk',when:{brother:'friend'},lines:[
      [brother,'Anh Cắt, làng trống trơn. Có mỗi một chú, áo khoác dài tới gót.'],
      [brother,'Chú ấy thấy em... rồi quay súng đi chỗ khác.'],...WHOM]},
    {kind:'talk',when:{brother:['bound','dead',null]},lines:[
      // Where he would have told them.
      [null,'',{brother:'dead'},{for:3.5}],['Vy','...Không có ai báo trước nữa. Để tôi tự đếm.',{brother:'dead'}],
      ['Vy','Tôi đếm đi đếm lại rồi. Cả làng chỉ có đúng một tay súng.'],...WHOM]},
    // Vạc, who sat beside him for eight years (rival.js, vac.js).
    {kind:'boss',phase:1,save:true,scene:'gun',goal:'Bắn Vạc, tay súng nấp trên các ban công',place:'square',on:place(4109.5,-344,.14),calls:CALLS,lines:[
      ['Vạc','Nghe bước chân là biết cậu. Đứng đó thôi.'],
      ['Vy','Ông ấy đọc to cự ly rồi mới bắn, bắn xong phải lên đạn. Đo theo đó mà tìm!']],
      at:[[.3,['Vạc','Gương đấy. Trò này tôi dạy cậu rồi.']]]},
    {kind:'boss',phase:2,save:true,timed:true,cut:true,goal:'Hạ Vạc dưới đường làng',place:'square',on:place(4109.5,-344,.14),calls:CALLS,lines:[
      ['Vạc','Thế thì xuống đường. Xem cậu tới gần được không.'],
      ['Vy','Đứng xa khó trúng lắm. Mỗi lần ông ấy lên đạn, tiến thêm một chỗ nấp!']],
      at:[[.5,['Vạc','Ai hỏi "tại sao" là cả tổ chết theo. Quên rồi à?']]]},
    {kind:'talk',rival:'down',mood:'sorrow',cut:true,lines:[
      [null,'',null,{for:2.2}],
      ['Vạc','Tám năm ngồi cạnh nhau, giờ cậu mới bắn trúng tôi.'],
      ['Cắt','Ai bảo anh ngồi đây, Vạc?'],
      ['Vạc','Lệnh. Tôi không hỏi. Có lệnh nữa, tôi lại bắn cậu.']]},
    {kind:'talk',rival:'gone',mood:'sorrow',lines:[
      [null,'',null,{for:2}],
      ['Vy','Anh để ông ấy đi à?'],
      ['Cắt','Ông ấy dạy tôi thở.']]},

    {kind:'talk',when:{barge:'saved'},gift:{kind:'medkit',id:'six-d'},lines:[
      ['Ông Tư','Sáu người trên sà lan góp cho anh túi cứu thương này, để dưới hiên.']]},
    {kind:'go',save:true,when:{barge:'saved'},goal:'Tới cầu gỗ dẫn vào lâu đài',place:'shore',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-v'},lines:[
      ['Vy','Sạch rồi. Sáu người trên sà lan vừa dụ hết tốp tuần tra sang bên kia hồ.'],
      ['Vy','Bờ hồ đang trống. Đi nhanh đi.']]},
    {kind:'go',save:true,when:{barge:['lost',null]},patrol:2,size:5,goal:'Tới cầu gỗ dẫn vào lâu đài',place:'shore',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-v2'},lines:[
      ['Vy','Sạch rồi. Cầu ở bờ hồ phía đông. Dọc bờ còn hai tốp tuần tra, tránh hoặc hạ.'],
      ['Vy','Giá sáu người trên sà lan còn sống, họ đã dụ chúng đi giúp anh.',{barge:'lost'}]]},
    // The bridge is to be blown: one clock till they are over it.
    {kind:'clear',save:true,timed:true,limit:[215,245],alone:1.15,duel:{at:'bridge',men:5,after:2,skill:1.05},goal:'Hạ lính bắn tỉa giữ cầu gỗ',place:'bridge',on:place(4284,-431),lines:[
      ['Cắt','Hai trăm mét, trống trơn. Đúng kiểu cầu tôi ghét.'],
      ['Vy','Năm tên: tìm trên mái cầu và trên cột cáp treo. Nấp sau bao cát mà bắn trả.'],
      ['Vy','Nhanh lên, chúng đang nối dây kích nổ dưới gầm cầu! Hạ xong là phải qua ngay!']]},
    {kind:'go',save:true,timed:70,bar:SPAN,goal:'Qua cầu vào lâu đài trước khi chúng giật sập',place:'gate',on:castle(-25,-19),within:4,lines:[
      ['Vy','Dây kích nổ nối gần xong rồi! Giữa cầu có một toán chặn, vừa bắn vừa chạy!'],
      ['Vy','Trên cầu có bẫy, cái bên trái, cái bên phải. Lách qua, hoặc bắn nổ từ xa.']]},

    ...YARDS,
    {kind:'solve',save:true,riddle:'safe',level:2,limit:[155,185],goal:'Mở két, tìm chỗ chúng giam người',place:'safe',prop:'safe',on:SAFE,panel:'lock',panelProp:'lock',panelOn:LOCK,force:{waves:2,size:3,shooters:2,skill:.95,roles:['rush']},facts:{safe:'open',proof:'+1'},
      stake:{name:'Két của chỉ huy',won:'Biết nơi chúng nhốt người, các chốt sau hiện trên bản đồ.',lost:'Phải tự đi tìm người, gặp thêm một toán, bản đồ để trống.',later:'chương 7, 8, 9'},lines:[
      ['Vy','Trong két có giấy ghi chỗ chúng nhốt người. Chúng sắp chở nó đi, mở nhanh lên!'],
      ['Vy','Két có hai ổ khóa đặt xa nhau, số của ổ này ghi ở ổ kia.']],
      fail:{facts:{safe:'shut'},lines:[['Cắt','Két tự khóa cứng rồi.'],['Vy','Bỏ đi. Tìm Lâm trước đã.',LAM],['Vy','Bỏ đi. Tìm Hà trước đã.',HA]]}},
    {kind:'talk',when:{safe:'open'},mood:'tense',lines:[
      ['Cắt','Dưới đáy két còn một tờ: "Xong việc thì xóa hết." Tên Vạc đầu tiên.'],
      ['Cắt','Vạc, kênh cũ đây. Tôi chụp cho anh một tờ giấy. Đọc đi, một lần thôi.'],
      [null,'',null,{for:2.4}]]},
    ...HELD.flatMap(who => [toCourt(0,'open',who),toCourt(0,'shut',who),toCourt(1,'open',who),toCourt(1,'shut',who)]),

    // He speaks while Lâm is cut loose; no one stands and listens.
    ...HELD.map(({when, place:id, name, untie}) => ({kind:'use',save:true,when,scene:'khoi',rival:'wait',goal:'Cởi trói cho '+name,place:id,on:castle(15.6,8.6),time:4,within:3.4,lines:[
      ['Giọng lạ','Vẫn vào bằng cửa chính. Tôi dạy cậu tệ thật.'],
      ['Cắt','...Thầy Khôi. Chính tôi đã khiêng quan tài của thầy.'],
      ['Khôi','Quan tài nhẹ, đúng không? Cậu chưa bao giờ hỏi.'],
      ...untie]})),
    // On the wall over the court Vạc has them in his sight.
    {kind:'talk',cut:true,scene:'order',rival:'wait',mood:'tense',when:{safe:'open'},facts:{vac:'asked'},lines:[
      ['Cắt','Vạc. Trên tường thành, súng chĩa xuống đây.'],
      ['Khôi','Vạc. Bắn.'],['Vạc','...Tại sao?'],[null,'',null,{for:1.6}],['Khôi','Vậy thằng đứng cạnh Vạc. Bắn.']]},
    {kind:'talk',cut:true,scene:'order',rival:'wait',mood:'tense',when:{safe:['shut',null]},facts:{vac:'obeyed'},lines:[
      ['Cắt','Vạc. Trên tường thành, súng chĩa xuống đây.'],
      ['Khôi','Vạc. Bắn.'],['Vạc','Hai mươi lăm mét. Gió lặng.']]},
    {kind:'talk',cut:true,scene:'shot',rival:'wait',lines:[
      ['Cắt','Lâm! ...Viên đó nhắm vào tôi.',LAM],
      ['Lâm','Tôi thấy trước anh. ...Mấy giờ rồi?',LAM],
      ['Cắt','Gần sáu giờ.',LAM],
      ['Lâm','Vậy đưa máy đây. Sáng nay tôi chưa gọi Vy.',LAM],
      ['Cắt','Hà! Cô chạy ra làm gì... Viên đó nhắm vào tôi.',HA],
      ['Hà','Tôi chỉ muốn tránh xa anh thôi. ...Bảng số cuối, sai ở số lẻ thứ ba.',HA],
      ['Cắt','Nằm yên đã.',HA],
      ['Hà','Lâm viết ba, tôi cãi rồi. Phải là...',HA],
      ['Vạc','Đứa vừa bắn, tôi hạ rồi. Cái sân này để tôi giữ.',{vac:'asked'}],
      ['Vy','Cắt, Khôi đang chạy ra cầu!']]},
    ...HELD.map(({when, name, him, fact}) => ({kind:'choose',id:'court',save:true,when,rival:'wait',goal:'Chọn ngay, '+name+' mất máu nhiều',options:[
      {id:'stay',title:'Ở lại cứu '+name,text:'Băng cho '+him+', giữ sân tới khi thuyền đến. Khôi sẽ thoát.',facts:{[fact]:'alive',khoi:'free'}},
      {id:'go',title:'Đuổi theo Khôi',text:'Ông ta đang nhắm đến Vy, đuổi theo thì may ra chặn được. '+name+' sẽ không qua khỏi.',facts:{[fact]:'dead',khoi:'hurt'}}]})),

    // His guard first, who are to keep them in the court while he gets away.
    {kind:'fight',save:true,cut:true,when:{court:'go'},limit:[185,215],goal:'Phá toán cận vệ chặn đường',gift:{kind:'grenade',id:'six-g'},force:{waves:2,size:4,shields:1,shooters:3,skill:1,roles:['captain','rush','medic']},lines:[
      ['Lâm','Đi đi... đừng để ông ta tới chỗ Vy.',LAM],['Hà','Đi đi. Tôi có mong anh ở lại đâu.',HA],
      ['Khôi','Cận vệ, giữ chân cậu ta trong sân. Hai phút là đủ cho tôi.']]},
    ...FLEES.map((way,k) => ({kind:'chase',timed:true,when:{court:'go'},roll:['flee',k],goal:'Đuổi theo Khôi, bắn hạ ông ta',quarry:{who:'khoi',way,far:70,least:.62},lines:[
      ['Vy','Ông ta ra khỏi tháp rồi, chạy về phía cầu! Đuổi theo!']],
      at:HELD.flatMap(({when, name, dying}) => dying.map((text,n) => [[.18,.42][n],[name,text,when]])).sort((a,b) => a[0]-b[0])})),
    {kind:'talk',cut:true,when:{court:'go'},scene:'won',lines:[
      ['Cắt','Khôi trúng đạn, rơi xuống hồ. Không thấy ông ta nổi lên. Lâm?',LAM],
      ['Cắt','Khôi trúng đạn, rơi xuống hồ. Không thấy ông ta nổi lên. Hà?',HA],
      [null,'',null,{for:4}],
      ['Vy','...Tôi chưa kịp nói là tôi ăn rồi.',LAM],
      ['Vy','Là bốn. Tôi vừa dò lại. ...Cô ấy đúng.',HA],
      [null,'',null,{for:6}]]},

    ...HELD.map(({when, place:id, name, bind}) => ({kind:'use',save:true,cut:true,when:{...when,court:'stay'},goal:'Băng cho '+name,place:id,time:5,within:3.4,lines:bind})),
    {kind:'fight',save:true,when:{court:'stay',boatmen:'saved'},duel:{at:'south',men:2,after:9},limit:[180,210],goal:'Giữ người bị thương, dọn sân cho thuyền vào',gift:{kind:'rocket',id:'six-l'},force:{waves:2,size:6,shields:1,shooters:3,skill:1,roles:['rush','bomber','medic']},lines:[
      ['Người lái thuyền','Anh Cắt, tôi vào cửa nước sau tường đây! Dọn sạch sân đi, tôi đỡ anh ấy lên!',LAM],
      ['Người lái thuyền','Anh Cắt, tôi vào cửa nước sau tường đây! Dọn sạch sân đi, tôi đỡ cô ấy lên!',HA]]},
    {kind:'fight',save:true,when:{court:'stay',boatmen:['lost',null]},duel:{at:'south',men:2,after:9},limit:[170,200],goal:'Giữ người bị thương, dọn sân cho thuyền vào',gift:{kind:'rocket',id:'six-l2'},force:{waves:2,size:6,shields:1,shooters:3,skill:1,roles:['rush','bomber','medic']},lines:[
      ['Vy','Tôi gọi được một chiếc ca nô. Nó chỉ dám đợi sau tường vài phút, dọn sạch sân đi!']]},
    {kind:'go',save:true,cut:true,when:{court:'stay'},patrol:2,size:5,limit:[155,185],goal:'Qua cầu, xuống núi ngay',place:'back',rival:'laid',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-o'},lines:TAKEN,at:[
      [.45,['Lâm','Tôi lên thuyền rồi. Cà phê ở đây ngon quá, tôi uống không quen. Đi đi, Cắt.',LAM]],
      [.45,['Hà','Tôi lên thuyền rồi. Chuyện của Lâm... tôi chưa tha cho anh. Nhưng cảm ơn anh.',HA]]]},

    // Vạc, at the foot of the bridge, and what he wrote down: it is picked up
    // and read there, whichever way he went.
    {kind:'talk',cut:true,rival:'laid',mood:'sorrow',place:'grave',on:BOOK,prop:'notebook',till:true,lines:[
      [null,'',null,{for:2.5}],
      ['Cắt','Vạc nằm dưới chân cầu, hết đạn. Anh ấy giữ đường cho mình.',{vac:'asked'}],
      ['Cắt','Vạc nằm dưới chân cầu. Một phát từ sau lưng, súng còn chưa hạ.',{vac:'obeyed'}]]},
    {kind:'use',save:true,rival:'laid',mood:'sorrow',goal:'Nhặt cuốn sổ của Vạc',place:'grave',prop:'notebook',till:true,time:3,within:2.6},
    {kind:'talk',cut:true,rival:'laid',mood:'sorrow',lines:[
      ['Cắt','Sổ của anh ấy, phát nào cũng ghi: cự ly, gió, giờ.',{vac:'asked'}],
      ['Cắt','Cả cuốn chỉ có một phát ghi chữ trượt. Đêm chúng chặn xe tôi.',{many:null}],
      ['Cắt','Cả cuốn chỉ có một đêm toàn chữ trượt. Đêm chúng chặn xe tổ mình.',{many:'yes'}],
      ['Cắt','"Ba mươi mét. Gió lặng. Trượt. Để lại súng lục."'],
      [null,'',null,{for:3}],
      // Said once in plain words: who it was, that he meant to miss, and what the pistol was for.
      ['Cắt','Người bắn là anh ấy. Cố ý trượt. Để súng lại, đạn đầy, cho người ngã còn đường sống.'],
      [null,'',null,{for:2}],
      ['Cắt','Trang cuối không có số. Chỉ hai chữ: "Tại sao?"',{vac:'asked'}],
      ['Cắt','Sổ của anh ấy, dòng cuối: "Hai mươi lăm mét. Gió lặng. Theo lệnh."',{vac:'obeyed'}],
      [null,'',null,{for:4}],
      ['Cắt','Sáng nay, trước phát nào anh ấy cũng đọc to cho tôi nghe.'],
      [null,'',null,{for:2}]]},
    {kind:'talk',rival:'laid',lines:[
      ['Vy','Khôi nói cần anh ở đó càng lâu càng tốt. Để làm gì?',{court:'stay'}],
      ['Cắt','Để tôi không ở chỗ cô. Vy, cô ra khỏi đó chưa?',{court:'stay'}],
      ['Cắt','Vy, cô ra khỏi đó chưa?',{court:'go'}]]},

    {kind:'talk',cut:true,lines:[
      ['Vy','Chưa. Tôi đi thì ai nghe sóng cho anh? ...Khoan, có người ngoài cửa.'],
      ['Cắt','Ra bằng lối sau, Vy! Tôi xuống núi ngay.'],
      ['Vy','Cắt, nếu tôi mất sóng...']]}
  ]
}
// Lâm, or Hà, sits till he is freed, and from the shot on; a boat takes him once the
// court is theirs and nobody looks (six-scene.js), and he who comes with it keeps low while
// they fight. One who goes after Khôi leaves him lying there.
const {beats} = six, shot = beats.findIndex(b => b.scene === 'shot')
for (const f of [six.friend,...six.friends]) if (f.place.startsWith('oar')) f.hide = beats.flatMap((b,k) => b.kind === 'fight' ? [k] : [])
else Object.assign(f,{hurt:shot,bound:beats.findIndex(b => b.kind === 'use' && b.place === f.place),
  hide:beats.flatMap((b,k) => b.scene === 'khoi' || b.scene === 'order' || k >= shot ? [k] : [])})
