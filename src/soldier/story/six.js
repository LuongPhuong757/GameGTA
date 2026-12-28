// Chapter 6, "Đường lên núi" (see one.js and director.js for how a chapter is
// written): a duel of marksmen (`duel`, six-scene.js) up through the Swiss
// village and over the roofed bridge, past wires and mines, into the castle
// on the water; a safe with two locks; and there the squad's old colonel, who
// turns out to be alive. Lâm takes the bullet meant for Cắt, and he lives
// only if they stay with him. The dice say where the traps lie, which way to
// the inner court is watched (`way`) and how Khôi gets away (`flee`).
import {BREAKS,FLEES,LOCK,PASS,SAFE,WORKS,YARD,castle,place} from './castle.js'
import {scene} from './six-scene.js'

const brother = 'Em trai Vy'
// To the inner court, by what the dice and the safe have come to.
const toCourt = (way, safe) => ({kind:'go',save:true,roll:['way',way],when:{safe},goal:'Vào sân trong tìm Lâm',place:'court',on:castle(-1,14.4),within:4.5,bar:way ? YARD : PASS,gift:{kind:'tnt',id:'six-w-'+way+safe},lines:[
  ...safe === 'open' ? [['Cắt','Lệnh này ký ba tháng sau đám tang của ông ấy. Đúng nét chữ đó.'],['Vy','Vậy người trong quan tài là ai?']] : [],
  way ? ['Vy','Sân nhỏ phía tây có một toán chặn. Lối chính quanh tháp thì trống... trống quá. Coi chừng bẫy.']
    : ['Vy','Lối chính quanh tháp có một toán chặn, có cả khiên. Sân nhỏ phía tây thì không ai canh.'],
  ['Cắt','Còn đoạn tường nứt ở sân tây, dấu vàng. Một gói TNT là qua.']]})

export const six = {
  title:'Đường lên núi', number:6, left:'Còn 26 giờ', next:'Chương 7: Đường máu', post:'c', start:{position:[3700,-19.05,101.4],yaw:-Math.PI/2,pitch:-.02}, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, friend:{place:'lam',yaw:-Math.PI/2,seed:21}, scene,
  beats:[
    {kind:'talk',when:{book:['read',null]},lines:[
      ['Cắt','Cuốn sổ có chữ ký của tổ tôi. Chúng tôi đã ký mà không đọc.'],
      ['Vy','Lệnh nào cũng gửi từ tòa lâu đài trên núi. Lâm cũng bị giam ở đó.'],
      ['Cắt','Căn cứ C ở sau lưng rồi. Ta vòng qua nó, lên thẳng làng Thụy Sĩ.']]},
    {kind:'talk',when:{book:'lost'},lines:[
      ['Cắt','Mất cuốn sổ rồi. Giờ chỉ còn Lâm nhớ trong đó viết gì.'],
      ['Vy','Chúng giam anh ấy trong tòa lâu đài trên núi. Lệnh nào cũng gửi từ đó.'],
      ['Cắt','Căn cứ C ở sau lưng rồi. Ta vòng qua nó, lên thẳng làng Thụy Sĩ.']]},
    {kind:'go',save:true,limit:[125,155],sides:[[3850,101.2]],size:4,goal:'Lái xe lên làng trước khi đường bị chặn',place:'village',on:place(4110,-216),within:20,gift:{kind:'grenade',id:'six'},lines:[
      ['Vy','Chúng sắp chặn đường lên núi! Lấy một chiếc xe, vòng qua ngọn núi nhọn, làng ở ngay sau.']],
      at:[[.45,['Vy','Cáp treo bị khóa rồi. Vào lâu đài chỉ còn cây cầu gỗ qua hồ.']],[.7,['Cắt','Sao trên đường không có lính?']],[.72,['Vy','Vì chúng ở trên cao. Lính bắn tỉa.']]]},

    // The long gun: from those who remember him, or as Vy finds it.
    {kind:'use',save:true,when:{family:'saved'},goal:'Lấy súng ngắm trong thùng',place:'hide',prop:'case',on:place(4106.4,-239,.13),time:2.5,within:3.2,lines:[
      ['Người mẹ','Nhà tôi ở làng này. Khẩu súng săn của chồng tôi còn trong thùng đầu làng, anh lấy đi.']]},
    {kind:'use',save:true,when:{family:['lost',null]},goal:'Lấy súng ngắm trong thùng',place:'hide',prop:'case',on:place(4106.4,-239,.13),time:2.5,within:3.2,lines:[
      ['Vy','Đầu làng có cái thùng của đội săn. Trong đó phải có súng ngắm, anh sẽ cần đấy.']]},
    {kind:'clear',save:true,when:{brother:'friend'},scene:'gun',duel:{at:'village',men:2,after:5},goal:'Hạ lính bắn tỉa trong làng',place:'square',on:place(4109.5,-344,.14),lines:[
      [brother,'Trên làng có ba tay súng. Tôi tháo đạn của một tên rồi, còn hai. Đừng hỏi tôi là ai.'],
      ['Vy','Thấy tia đỏ là hắn đang ngắm: nấp ngay. Bắn xong hắn đổi chỗ, đợi hắn ló ra rồi bắn.']]},
    {kind:'clear',save:true,when:{brother:['bound','dead',null]},scene:'gun',duel:{at:'village',men:3,after:5},goal:'Hạ lính bắn tỉa trong làng',place:'square',on:place(4109.5,-344,.14),lines:[
      ['Vy','Ba tay súng trên mấy ban công, hai bên đường làng.'],
      ['Vy','Thấy tia đỏ là hắn đang ngắm: nấp ngay. Bắn xong hắn đổi chỗ, đợi hắn ló ra rồi bắn.']]},

    {kind:'go',save:true,when:{barge:'saved'},goal:'Ra cầu gỗ bên hồ',place:'shore',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-v'},lines:[
      ['Vy','Sạch rồi. Người trên sà lan anh cứu đang đốt lửa bên kia hồ, tốp tuần tra kéo hết sang đó.'],
      ['Vy','Bờ hồ đang trống. Đi nhanh đi.']]},
    {kind:'go',save:true,when:{barge:['lost',null]},patrol:1,goal:'Ra cầu gỗ bên hồ',place:'shore',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-v2'},lines:[
      ['Vy','Sạch rồi. Cầu ở bờ hồ phía đông. Dọc bờ còn một tốp tuần tra, tránh hoặc hạ.']]},
    {kind:'clear',save:true,duel:{at:'bridge',men:2,after:2,skill:1.05},goal:'Hạ lính bắn tỉa giữ cầu',place:'bridge',on:place(4297,-430,1.3),lines:[
      ['Cắt','Hai trăm mét, trống trơn. Đúng kiểu cầu tôi ghét.'],
      ['Vy','Hai tên: tìm trên mái cầu và trên cột cáp treo. Nấp sau bao cát mà bắn trả.']]},
    {kind:'go',save:true,limit:[58,76],goal:'Qua cầu trước khi chúng giật sập',place:'gate',on:castle(-25,-19),within:4,lines:[
      ['Vy','Chúng nối dây kích nổ dưới gầm cầu! Chạy đi!'],
      ['Vy','Trên cầu có bẫy, cái bên trái, cái bên phải. Lách qua, hoặc bắn nổ từ xa.']]},

    {kind:'fight',save:true,when:{engineer:['power','radio']},duel:{at:'north',men:1,after:6},limit:[120,155],goal:'Chiếm sân trước khi cổng trong khóa lại',gift:{kind:'rocket',id:'six-c'},force:{waves:1,size:5,shields:1,shooters:3,skill:1,roles:['captain','bomber','medic']},lines:[
      ['Vy','Bẫy đấy! Trên tường phía bắc cũng có một tay súng! Nhanh lên, chúng đang khóa cổng trong.'],
      ['Vy','Kỹ sư anh cứu ngoài đảo dặn: sân tây có đoạn tường nứt, dấu vàng, thuốc nổ là đổ.']]},
    {kind:'fight',save:true,when:{engineer:null},duel:{at:'north',men:1,after:6},limit:[120,155],goal:'Chiếm sân trước khi cổng trong khóa lại',gift:{kind:'rocket',id:'six-c2'},force:{waves:1,size:5,shields:1,shooters:3,skill:1,roles:['captain','bomber','medic']},lines:[
      ['Vy','Bẫy đấy! Trên tường phía bắc cũng có một tay súng! Nhanh lên, chúng đang khóa cổng trong.'],
      ['Vy','Tôi tìm ra bản vẽ cũ: sân tây có đoạn tường nứt, dấu vàng, thuốc nổ là đổ.']]},
    {kind:'solve',save:true,riddle:'safe',level:2,limit:[125,155],goal:'Mở két của chỉ huy',place:'safe',prop:'safe',on:SAFE,panel:'lock',panelProp:'lock',panelOn:LOCK,force:{waves:1,size:3,shooters:1,skill:.95},facts:{safe:'open',proof:'+1'},lines:[
      ['Vy','Chúng định chở cái két này đi! Nó có hai ổ khóa đặt xa nhau, số của ổ này ghi ở ổ kia.']],
      fail:{facts:{safe:'shut'},lines:[['Cắt','Két tự khóa cứng rồi.'],['Vy','Bỏ đi. Tìm Lâm trước đã.']]}},
    toCourt(0,'open'),toCourt(0,'shut'),toCourt(1,'open'),toCourt(1,'shut'),

    // He speaks while Lâm is cut loose; no one stands and listens.
    {kind:'use',save:true,scene:'khoi',goal:'Cởi trói cho Lâm',place:'lam',on:castle(15.6,8.6),time:4,within:3.4,lines:[
      ['Giọng lạ','Vẫn vào bằng cửa chính. Tôi dạy cậu tệ thật.'],
      ['Cắt','...Đại tá Khôi. Tôi đã khiêng quan tài của ông.'],
      ['Khôi','Quan tài nhẹ, đúng không? Cậu chưa bao giờ hỏi.'],
      ['Khôi','Tôi cần cô gái đọc tin, không cần anh kỹ sư. Cậu ở đây càng lâu càng tốt.'],
      ['Lâm','Cắt, cầm lấy... thẻ mở phòng máy trên tháp Eiffel. Tôi giấu trong đế giày.']]},
    {kind:'talk',cut:true,scene:'shot',lines:[
      ['Cắt','Lâm! ...Viên đó nhắm vào tôi.'],
      ['Lâm','Tôi biết. Tôi thấy trước anh.'],
      ['Vy','Cắt, Khôi đang chạy ra cầu!']]},
    {kind:'choose',id:'court',save:true,goal:'Chọn ngay, Lâm mất máu nhiều',options:[
      {id:'stay',title:'Ở lại cứu Lâm',text:'Băng cho anh ấy, giữ sân tới khi thuyền đến. Khôi sẽ thoát.',facts:{lam:'alive',khoi:'free'}},
      {id:'go',title:'Đuổi theo Khôi',text:'Bắn hạ được ông ta thì Vy đỡ nguy. Nhưng Lâm sẽ không qua khỏi.',facts:{lam:'dead',khoi:'hurt'}}]},

    ...FLEES.map((way,k) => ({kind:'chase',save:true,cut:true,when:{court:'go'},roll:['flee',k],goal:'Đuổi theo Khôi',quarry:{who:'khoi',way,far:70,least:.62},lines:[
      ['Lâm','Đi đi... đừng để ông ta tới chỗ Vy.']],
      at:[[.18,['Lâm','Tôi viết một tờ giấy, cả thành phố phải đi. Cầm thẻ đó... cho họ về nhà.']],[.42,['Lâm','Ở đây... nước đứng yên thật.']]]})),
    {kind:'talk',cut:true,when:{court:'go'},scene:'won',lines:[
      ['Cắt','Ông ta trúng đạn, rơi xuống hồ rồi. Có ca nô vớt đi. Lâm?'],
      ['Cắt','Lâm, trả lời đi.'],
      ['Vy','...Anh ấy không trả lời nữa, Cắt. Tôi nghe tới lúc cuối.'],
      ['Cắt','Khôi nói cần cô gái đọc tin. Vy, cô đang ở đâu?']]},

    {kind:'use',save:true,cut:true,when:{court:'stay'},goal:'Băng cho Lâm',place:'lam',time:5,within:3.4,lines:[
      ['Lâm','Anh vừa để lọt người đáng bắt nhất.'],
      ['Cắt','Tôi bỏ người ở lại một lần rồi. Nằm yên.']]},
    {kind:'fight',save:true,when:{court:'stay',boatmen:'saved'},duel:{at:'south',men:1,after:9},limit:[135,170],goal:'Bảo vệ Lâm, dọn sân cho thuyền vào',gift:{kind:'rocket',id:'six-l'},force:{waves:2,size:4,shields:1,shooters:3,skill:1,roles:['rush','bomber','medic']},lines:[
      ['Người lái thuyền','Anh Cắt, tôi vào cửa nước sau tường đây! Dọn sạch sân đi, tôi đỡ anh ấy lên!']]},
    {kind:'fight',save:true,when:{court:'stay',boatmen:['lost',null]},duel:{at:'south',men:1,after:9},limit:[120,155],goal:'Bảo vệ Lâm, dọn sân cho thuyền vào',gift:{kind:'rocket',id:'six-l2'},force:{waves:2,size:4,shields:1,shooters:3,skill:1,roles:['rush','bomber','medic']},lines:[
      ['Vy','Tôi gọi được một chiếc ca nô. Nó chỉ dám đợi sau tường vài phút, dọn sạch sân đi!']]},
    {kind:'go',save:true,cut:true,when:{court:'stay'},patrol:1,limit:[105,135],goal:'Qua cầu, xuống núi ngay',place:'back',on:place(4276,-425),within:7,gift:{kind:'grenade',id:'six-o'},lines:[
      ['Lâm','Tôi lên thuyền rồi. Còn thở... Đi đi, Cắt.'],
      ['Vy','Khôi nói cần anh ở đó càng lâu càng tốt. Tại sao?'],
      ['Cắt','Để tôi không ở chỗ khác. Vy, cô đang ở đâu?']]},

    {kind:'talk',cut:true,lines:[
      ['Vy','Phòng thu. Khoan... có người ngoài cửa.'],
      ['Cắt','Khóa lại. Ra bằng lối sau. Tôi xuống núi ngay.'],
      ['Vy','Cắt, nếu tôi mất sóng...']]}
  ]
}
// Lâm sits till he is freed, and from the shot on; a boat takes him once the
// court is theirs. One who goes after Khôi leaves him lying there.
const {beats,friend} = six, shot = beats.findIndex(b => b.scene === 'shot')
friend.hide = beats.flatMap((b,k) => b.scene === 'khoi' || k >= shot ? [k] : [])
friend.hurt = shot
friend.gone = beats.findLastIndex(b => b.kind === 'fight')+1
