// Chapter 5, "Đảo San Hô": over the river by speedboat to the coral island,
// a landing before guards who do not know of it, two small camps in either
// order, and the prison between them, where the engineers are who measured
// the air with Lâm. See three.js for how a chapter is written; isle.js for
// the ground. `back`: where the fallen come back to; `sets`: a gate that is
// gone once the beat is over (director.js).
import {BOATMAN,BOATS,BREAKS,CAMPS,HEAD,POINT,START,WATCH,WORKS,isle} from './isle.js'
import {createStealth} from './stealth.js'

export const five = {
  title:'Đảo San Hô', number:5, left:'Còn 35 giờ', next:'Chương 6: Đường lên núi', post:'n', base:CAMPS[0], outposts:CAMPS.slice(1), start:START, boats:BOATS, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, scene:env => createStealth(env,{teams:WATCH,spares:null}),
  friend:{place:'cells',yaw:.43,seed:58}, friends:[{place:'cells',yaw:.1,seed:71,dx:1.5,dz:.5},{place:'boatman',yaw:-2.2,seed:33},{place:'pier',yaw:.43,seed:58,dx:2.2,dz:-1},{place:'pier',yaw:.9,seed:71,dx:3.4,dz:-1.8}],
  beats:[
    {kind:'talk',place:'boatman',on:BOATMAN,lines:[
      ['Vy','Trong sổ có tên hai người đo cùng Lâm: kỹ sư Hà và kỹ sư Tín.'],
      ['Cắt','Họ còn sống thì sổ có người làm chứng.'],
      ['Vy','Chúng giữ họ trên Đảo San Hô, giữa cửa sông.'],
      ['Người lái thuyền','Hai chiếc ca nô nằm sẵn dưới nước kia. Tôi nợ anh một lần.']]},
    // First round the end of a long quay that lies across the way. (Nothing is
    // kept out on the water: boats are back at their moorings after a fall.)
    {kind:'go',save:true,goal:'Lấy ca nô, vòng qua đầu bến đá',place:'quay',on:POINT,within:42,lines:[
      ['Người lái thuyền','Bến đá dài chắn ngang phía trước. Vòng qua đầu bến bên phải rồi hãy tăng ga.']]},
    {kind:'go',goal:'Chạy ra Đảo San Hô',place:'reef',on:isle(20,228,-22),within:46,lines:[
      ['Người lái thuyền','Quanh đảo toàn đá ngầm. Vào đúng luồng nước sẫm, thẳng hướng cầu tàu.']],
      at:[[.2,['Cắt','Sao chúng không thủ tiêu hai người đó?']],[.22,['Vy','Vì mỗi giờ vẫn phải có số đo mới. Giả cũng phải có người biết cách giả.']],
        [.55,['Vy','Trên đảo có hai trại nhỏ và một nhà giam. Lính ở đó đông hơn trước.']],[.57,['Cắt','Có đường nào vào mà chúng không thấy không?']],[.6,['Vy','Cầu tàu có thùng hàng che. Hoặc cho ca nô ủi thẳng lên bãi cát phía tây.']]]},
    {kind:'go',save:true,back:HEAD,watch:true,goal:'Đổ bộ lên bãi cát',place:'sand',on:isle(20,33),within:17,gift:{kind:'grenade',id:'isle'},lines:[
      ['Vy','Chúng chưa biết anh tới. Trên bãi có hai tốp canh.'],
      ['Vy','Ở đầu cầu tàu luôn có ca nô neo sẵn. Khi nào cần rời đảo, cứ ra đó.']]},
    {kind:'post',save:true,watch:true,goal:'Chiếm hai trại, trại nào trước cũng được',post:['n','s'],gift:{kind:'rocket',id:'isle-r'},lines:[
      ['Vy','Trại Dừa ở đầu tây: tên chỉ huy giữ thẻ mở cổng nhà giam.'],
      ['Vy','Trại Sóng ở đầu đông: hai máy liên lạc. Phá chúng đi thì đảo không gọi được ai.'],
      ['Cắt','Mỗi trại một nửa. Đánh trại nào trước cũng thế.']],
      at:[[.5,['Vy','Một trại rồi. Trại kia ở đầu bên kia của đảo.']],[1,['Vy','Cả hai trại im rồi. Nhà giam ở giữa đảo, sau mấy thùng thép.']]]},
    {kind:'fight',save:true,goal:'Chặn toán lính phản công',gift:{kind:'grenade',id:'isle-f'},force:{waves:2,size:4,shields:1,shooters:2,skill:.9},lines:[
      ['Vy','Chúng kéo ra rồi, có tên mang khiên! Vòng ra sau, bắn vào chân, hoặc ném lựu đạn.']]},
    {kind:'clear',save:true,captors:3,goal:'Hạ bọn canh nhà giam',place:'lock',on:isle(4,-11.6),lines:[
      ['Vy','Một toán trước cổng. Chúng không biết hai trại đã mất.'],
      ['Cắt','Càng tốt.']]},
    {kind:'use',save:true,sets:'cage',goal:'Quẹt thẻ, mở cổng nhà giam',place:'lock',time:3,within:3.4,lines:[
      ['Kỹ sư Hà','Có người... Anh Tín, có người tới!']]},
    {kind:'use',save:true,goal:'Cởi trói cho hai kỹ sư',place:'cells',on:isle(3.4,-19.2),time:4,within:3.4,lines:[
      ['Kỹ sư Tín','Anh là lính của họ à?'],
      ['Cắt','Từng là. Lâm nhờ tôi giữ cuốn sổ.'],
      ['Kỹ sư Hà','Vậy anh ấy chưa khai. Chúng tôi đo từng giờ, không có khí nào hết. Chúng tôi sẽ nói điều đó trước bất cứ ai.']]},
    {kind:'hold',save:true,goal:'Bảo vệ hai kỹ sư',place:'cells',within:19,gift:{kind:'grenade',id:'isle-h'},force:{waves:3,size:4,shields:1,shooters:2,skill:.92},lines:[
      ['Vy','Chúng đang đổ về nhà giam! Bao cát ở hai bên cổng.']],
      at:[[.3,['Kỹ sư Tín','Lâm bị đưa lên lâu đài. Chúng tôi từng lắp máy đo ở đó một tháng.']],[.6,['Kỹ sư Hà','Đừng chỉ nhìn cổng chính. Trong sân có một đoạn tường nứt, dấu vàng, thuốc nổ là đổ.']],[.85,['Cắt','Tường nứt, dấu vàng. Tôi nhớ rồi.']]]},
    {kind:'break',save:true,limit:200,goal:'Phá trạm đo giả',place:'station',what:'station',on:isle(-22,17.4),gift:{kind:'tnt',id:'isle-t'},lines:[
      ['Kỹ sư Hà','Trạm đo giả ở phía tây nhà giam. Hơn ba phút nữa nó gửi đi bản số liệu mới.'],
      ['Vy','Gửi được thì cả nước lại tin là còn khí độc. Đặt TNT đi, Cắt!']]},
    {kind:'fight',save:true,goal:'Hạ toán lính ở trạm đo',gift:{kind:'grenade',id:'isle-s'},force:{waves:1,size:4,shields:1,shooters:3,skill:.92},lines:[
      ['Vy','Trạm câm rồi. Hai kỹ sư đang chạy ra cầu tàu, giữ chân bọn này lại!']]},
    {kind:'go',save:true,patrol:1,goal:'Ra chỗ hai kỹ sư ở cầu tàu',place:'pier',on:isle(13,36,-21.1),within:7,lines:[
      ['Người lái thuyền','Tôi thấy họ rồi. Cho tôi hai phút, tôi đang vòng qua đá ngầm.'],
      ['Vy','Còn một tốp đi lùng trong rừng dừa. Tránh hoặc hạ, tùy anh.']]},
    {kind:'hold',save:true,goal:'Giữ cầu tàu chờ thuyền vào',place:'pier',within:20,gift:{kind:'rocket',id:'isle-p'},force:{waves:2,size:4,shields:1,shooters:2,skill:.94},lines:[
      ['Vy','Toán cuối cùng trên đảo. Đừng cho chúng ra tới nước!']],
      at:[[.5,['Người lái thuyền','Tôi thấy cầu tàu rồi!']]]},
    {kind:'go',save:true,goal:'Lấy ca nô ở đầu cầu tàu, rời đảo',place:'sea',on:isle(20,262,-22),within:44,lines:[
      ['Người lái thuyền','Hai người đi với tôi. Anh chạy trước mở đường.'],
      ['Kỹ sư Hà','Nếu gặp Lâm, bảo anh ấy là chúng tôi không ký thêm tờ nào nữa.']]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Hai nhân chứng, một cuốn sổ. Chúng ta sắp đủ rồi.'],
      ['Cắt','Còn thiếu người đã viết nó.'],
      ['Vy','Lâu đài trên núi. Đường lên đó qua Căn cứ C.'],
      ['Cắt','Tôi biết. Và tôi biết cả bức tường nứt.']]}
  ]
}
// They sit bound till they are cut loose, and keep low while they are shot
// at. While the station burns they make for the jetty by themselves.
const {beats} = five, loose = beats.findIndex(b => b.kind === 'use' && b.place === 'cells'), left = beats.findIndex(b => b.kind === 'break')+1
const low = beats.flatMap((b,k) => k <= loose || b.force ? [k] : [])
for (const f of [five.friend,...five.friends]) { if (f.place !== 'boatman') f.hide = low; if (f.place === 'cells') f.gone = left }
