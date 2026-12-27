// Chapter 6, "Đường lên núi" (see two.js): Base C, the first post with
// marksmen on its towers, then the Swiss village, the roofed bridge and the
// castle on the water, where the squad's old colonel turns out to be alive.
// Its inner court is reached past the men in the main way, or by TNT.
import {BREAKS,PASS,WORKS,castle,place} from './castle.js'
import {scene} from './six-scene.js'

export const six = {
  title:'Đường lên núi', number:6, left:'Còn 26 giờ', next:'Chương 7: Đường máu', post:'c', from:[60,-110], knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, friend:{place:'lam',yaw:-Math.PI/2,seed:21}, scene,
  beats:[
    {kind:'talk',lines:[
      ['Cắt','Cuốn sổ có chữ ký của tổ tôi. Chúng tôi đã ký mà không đọc.'],
      ['Vy','Vậy giờ anh đọc đi. Lệnh nào cũng gửi từ tòa lâu đài trên núi.'],
      ['Cắt','Hai kỹ sư nói Lâm ở trong đó. Đường lên phải qua Căn cứ C.']]},
    {kind:'fight',save:true,goal:'Chặn toán lính từ Căn cứ C',post:'c',gift:{kind:'rocket',id:'four'},force:{waves:3,size:4,shields:1,shooters:3,skill:0.95},lines:[
      ['Vy','Ba toán đang xuống, toán này sau toán kia. Toán nào cũng có một tên mang khiên.']]},
    {kind:'post',save:true,goal:'Chiếm Căn cứ C',post:'c',gift:{kind:'grenade',id:'four-g'},lines:[
      ['Vy','Rộng gấp đôi Chốt B. Trên hai tháp canh có lính bắn tỉa. Thấy tia đỏ thì chạy, hoặc nấp ngay.'],
      ['Cắt','Hạ tháp trước, rồi mới vào.'],
      ['Vy','Cổng chỉ mở khi mất điện. Có ba cầu dao, mỗi sân một cái, ngắt hết đi.']],
      at:[[1,['Vy','Mất điện rồi. Cổng căn cứ mở.']]]},
    {kind:'use',save:true,goal:'Mở két chỉ huy',post:'c',spot:[-8.6,-3.6],place:'safe',prop:'case',time:7,lines:[
      ['Cắt','Bản đồ tòa lâu đài. Và lịch của một người, chỉ ghi là "Đại tá".'],
      ['Vy','Người nói câu "chim về tổ"?'],
      ['Cắt','Người tôi biết đã chết. Tôi đứng cạnh mộ ông ấy.']]},
    {kind:'hold',save:true,goal:'Giữ Căn cứ C',place:'safe',within:16,force:{waves:3,size:4,shields:1,shooters:3,skill:1.0},
      lines:[['Vy','Cả khu đang đổ về chỗ anh!']],
      at:[[.5,['Vy','Tôi đang mở đường lên khu Thụy Sĩ. Giữ thêm chút nữa.']],[.85,['Vy','Mở được rồi, dọn đường đi!']]]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Đường lên núi mở rồi.'],
      ['Cắt','Nếu tôi không gọi lại, cô cứ phát những gì mình có.'],
      ['Vy','Anh sẽ gọi lại.']]},
    {kind:'go',save:true,goal:'Lái xe lên làng Thụy Sĩ',place:'village',on:place(4110,-350,.13),within:130,lines:[
      ['Vy','Làng nằm trong Công viên Trung tâm, dưới chân núi. Xa đấy, kiếm chiếc xe nào chạy khỏe.'],
      ['Cắt','Cáp treo ở đó còn chạy không?'],
      ['Vy','Chúng khóa rồi. Vào lâu đài giờ chỉ còn cây cầu gỗ qua hồ.']],
      at:[[.2,['Cắt','Trong sổ, dưới chữ ký của tổ tôi, còn một chữ ký nữa bị gạch đi.']],[.21,['Vy','Của ai?']],[.22,['Cắt','Người dạy tôi cầm súng. Lúc ký thì ông ấy đã có mộ rồi.']],
        [.55,['Vy','Người lái thuyền nói đúng. Xe chở Lâm đi lên núi, không quay lại.']],[.56,['Vy','Tôi vừa bắt được sóng của nó. Xe dừng ở tòa lâu đài.']],[.57,['Cắt','Sao cô không nói sớm?']],[.58,['Vy','Vì tôi sợ anh sẽ đi một mình. Mà anh vẫn đang đi một mình.']],
        [.86,['Vy','Thấy ngọn núi nhọn chưa? Đi vòng qua nó, làng ở ngay sau.']]]},
    {kind:'go',save:true,goal:'Vào quảng trường làng',place:'square',on:place(4112,-370),within:7,lines:[
      ['Cắt','Làng trống trơn. Đèn vẫn sáng.'],
      ['Vy','Họ dọn dân đi trong một đêm, giống hệt trong phố.']]},
    {kind:'fight',save:true,goal:'Giải tỏa quảng trường',gift:{kind:'grenade',id:'four-v'},force:{waves:2,size:4,shields:1,shooters:3,skill:0.95},lines:[
      ['Vy','Có tiếng ủng trên đá! Nấp sau bao cát!']]},
    {kind:'go',save:true,goal:'Ra cầu gỗ bên hồ',place:'shore',on:place(4283,-431),within:6,lines:[
      ['Vy','Cầu ở bờ hồ phía đông, có mái che. Nó dẫn thẳng tới cổng lâu đài.']]},
    {kind:'go',save:true,goal:'Qua cầu, vào lâu đài',place:'gate',on:castle(-25,-19),within:4,bar:PASS,lines:[
      ['Cắt','Hai trăm mét, không chỗ nấp. Đúng kiểu cầu tôi ghét.'],
      ['Giọng lạ','Để cậu ấy qua. Không ai được bắn.'],
      ['Vy','Họ nói trên sóng mở... họ muốn anh nghe thấy.']]},
    {kind:'fight',save:true,goal:'Đánh chiếm sân trước',gift:{kind:'rocket',id:'four-c'},bar:PASS,force:{waves:2,size:4,shields:1,shooters:3,skill:1.0},lines:[
      ['Vy','Bẫy đấy! Lính bắn tỉa trên tường thành phía bắc!']]},
    {kind:'go',save:true,goal:'Vào sân trong tìm Lâm',place:'court',on:castle(-1,12.4),within:4,bar:PASS,gift:{kind:'tnt',id:'four-w'},lines:[
      ['Cắt','Sân trước sạch. Còn một sân nữa phía sau tháp chính.'],
      ['Vy','Lối chính bên trái tháp có ba tên chặn, một tên mang khiên.'],
      ['Cắt','Kỹ sư Hà nói còn một đoạn tường nứt, dấu vàng.'],
      ['Vy','Ở sân nhỏ phía tây. Từ cổng, men theo tường ngoài mà vào, đặt TNT là đổ. Lối nào tùy anh.']]},
    {kind:'talk',scene:'khoi',lines:[
      ['Giọng lạ','Vẫn vào bằng cửa chính. Tôi dạy cậu tệ thật.'],
      ['Cắt','...Đại tá Khôi. Tôi đã khiêng quan tài của ông.'],
      ['Khôi','Quan tài nhẹ, đúng không? Cậu không hỏi. Cậu chưa bao giờ hỏi.'],
      ['Khôi','Tờ báo cáo cũng thế. Tôi đưa bút, cả tổ ký.'],
      ['Cắt','Lâm đâu?'],
      ['Khôi','Dưới sân, bên trái cậu. Tôi không cần anh ta nữa. Tôi cần cậu ở đây, càng lâu càng tốt.']]},
    {kind:'use',save:true,goal:'Cởi trói cho Lâm',place:'lam',on:castle(15.6,8.6),time:4,lines:[
      ['Lâm','Cắt... anh không nên tới. Họ hỏi cuốn sổ ở đâu. Tôi không nói.'],
      ['Cắt','Tôi biết. Ngồi yên, tôi cắt dây.']]},
    {kind:'hold',save:true,goal:'Bảo vệ Lâm',place:'lam',within:15,force:{waves:3,size:4,shields:1,shooters:3,skill:1.0},lines:[
      ['Vy','Chúng khép cổng rồi! Giữ lấy cái sân đó!']],
      at:[[.34,['Lâm','Tháp Eiffel có cột phát mạnh nhất thành phố. Họ định đọc bản báo cáo giả từ đó.']],[.67,['Lâm','Tôi có thẻ mở phòng máy trên tháp. Giấu trong đế giày, họ không tìm ra.']]]},
    {kind:'talk',cut:true,lines:[
      ['Cắt','Hết rồi. Đứng dậy được không?'],
      ['Lâm','Được... Cắt! Trên tường, sau lưng anh!']]},
    {kind:'talk',save:true,scene:'shot',lines:[
      ['Cắt','Lâm! ...Viên đó nhắm vào tôi.'],
      ['Lâm','Tôi biết. Tôi thấy trước anh.'],
      ['Lâm','Tôi đã viết một tờ giấy làm cả thành phố phải đi. Cầm thẻ này... cho họ về nhà.'],
      ['Cắt','Đừng nói nữa. Vy đang gọi thuyền.'],
      ['Lâm','Ở đây... nước đứng yên thật.'],
      ['Cắt','Lâm?']]},
    {kind:'go',save:true,goal:'Mở đường ra cổng',place:'out',on:castle(-25,-19),within:4,scene:'out',lines:[
      ['Cắt','Anh ấy đi rồi, Vy.'],
      ['Vy','...Tôi nghe thấy. Cầm lấy cái thẻ. Đi đi, Cắt.']]},
    {kind:'fight',save:true,goal:'Phá vòng vây ở cổng',gift:{kind:'grenade',id:'four-o'},force:{waves:2,size:4,shields:1,shooters:3,skill:1.05},lines:[
      ['Vy','Chúng chặn đầu cầu!']]},
    {kind:'go',save:true,goal:'Qua cầu, trở lại bờ',place:'back',on:place(4283,-431),within:6,lines:[
      ['Vy','Cắt, ông ta nói cần anh ở đó càng lâu càng tốt. Tại sao?'],
      ['Cắt','Để tôi không ở chỗ khác. Vy, cô đang ở đâu?']]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Phòng thu. Khoan... có người ngoài cửa.'],
      ['Cắt','Khóa lại. Ra bằng lối sau. Tôi xuống núi ngay.'],
      ['Vy','Cắt, nếu tôi mất sóng...']]}
  ]
}
// Lâm sits till he is freed, while he is shot at, and from the shot on.
const at = six.beats.findIndex(b => b.scene === 'shot')
six.friend.hide = six.beats.flatMap((b,k) => b.kind === 'use' && b.place === 'lam' || b.kind === 'hold' && b.place === 'lam' || k >= at ? [k] : [])
six.friend.hurt = at
