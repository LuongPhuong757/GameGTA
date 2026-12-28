// Chapter 10, "Tháp Eiffel": the last. In over the lawn, through the camp
// between the tower's feet, to Vy; the mast is raised and held; Khôi, in
// three parts (boss.js); and what is sent out, which the squad votes on. See
// one.js and two.js for how a chapter is written. Here also: a beat of kind
// 'boss' lasts till Khôi has had enough of that `phase` and the men of its
// `force`, if any, are down. One of kind 'choose' has `options`, and lasts
// till the squad has voted; a beat with `if` is only for those who chose
// that. `endings`: what the last card says then. `base`: a post of its own,
// after those of the city, which are the squad's. `start`: just where he stands at first.
import {BREAKS,CAMP,WORKS,STANDS,tower} from './eiffel.js'
import {createBoss} from './boss.js'

export const ten = {
  title:'Tháp Eiffel', number:10, left:'Còn 1 giờ', next:'Hết truyện', post:'e', base:CAMP, start:{position:[-290,-19.15,1278],yaw:Math.PI/2,pitch:-.09}, dark:true, knows:['grenade','rocket'],
  works:WORKS, breaks:BREAKS, glow:[-556,40,1277,1], friend:{place:'vy',yaw:.9,seed:22}, scene:env => createBoss(env,STANDS),
  beats:[
    {kind:'talk',lines:[
      ['Cắt','Vy, tôi thấy tháp rồi. Cô còn nghe không?'],
      ['Vy','...còn. Họ trói tôi dưới chân tháp. Họ cần tôi đọc bản tin cuối cùng.'],
      ['Khôi','Một giờ nữa, luật sẽ gọi nơi này là đất bỏ hoang. Cậu tới muộn rồi, Cắt.'],
      ['Cắt','Ông dạy tôi đừng bao giờ bỏ người ở lại.'],
      ['Khôi','Tôi cũng dạy cậu đọc kỹ trước khi ký.']]},
    {kind:'go',save:true,patrol:1,goal:'Vào bãi cỏ dưới chân tháp',place:'lawn',on:tower(216,0),within:9,gift:{kind:'grenade',id:'six'},lines:[
      ['Vy','Bãi cỏ dẫn thẳng vào giữa hai chân tháp. Có một tốp đang đi tuần, nấp cho họ qua hoặc hạ cả tốp.']]},
    {kind:'fight',save:true,cut:true,goal:'Phá tuyến gác trên bãi cỏ',gift:{kind:'rocket',id:'six-r'},force:{waves:2,size:6,shields:1,shooters:3,skill:1.05},lines:[
      ['Vy','Chúng biết anh ở đây rồi! Mỗi toán sáu tên, có một tên cầm khiên. Vòng ra sau lưng hắn!']]},
    {kind:'go',save:true,patrol:2,shields:1,goal:'Tới chân tháp',place:'arch',on:tower(86,0),within:7,gift:{kind:'tnt',id:'six-t',by:'arch'},lines:[
      ['Cắt','Hai toán xong. Tôi vào giữa hai chân tháp.'],
      ['Vy','Còn lính đi tuần dọc bãi cỏ. Họ chưa biết anh ở đâu, đi thấp thôi.']]},
    {kind:'post',save:true,goal:'Chiếm trại dưới tháp',post:'e',gift:{kind:'grenade',id:'six-e'},lines:[
      ['Vy','Có hai lối vào. Cổng chính ngay trước mặt, chúng canh kỹ. Bên trái là cổng phụ, khóa chặt, có dấu vàng.'],
      ['Vy','Trong thùng gần anh có TNT. Phá cổng phụ là vào được bên hông chúng.'],
      ['Khôi','Cả tổ, giữ vòng trong. Đừng coi thường, tôi đã huấn luyện cậu ta.'],
      ['Vy','Bốn máy phá sóng, mỗi chân tháp một cái. Chúng còn chạy thì không gì phát đi được.'],
      ['Vy','Cắt một máy là ba máy kia dò lại. Dọn lính trước, rồi cắt cả bốn trong một lượt!']],
      at:[[1,['Cắt','Bốn máy tắt cả rồi. Vy, tôi tới đây.']]]},
    {kind:'go',save:true,goal:'Tìm Vy',place:'vy',on:tower(-27,-19),within:3.2,lines:[
      ['Vy','Tôi ở góc tây bắc, cạnh hai cái lều. Nhanh lên!']]},
    {kind:'use',goal:'Cởi trói cho Vy',place:'vy',time:4,lines:[
      ['Vy','Tôi cứ nghĩ giọng anh già hơn thế này.'],
      ['Cắt','Tôi cứ nghĩ cô thấp hơn. Đi được không?']]},
    {kind:'talk',cut:true,when:{lam:['dead',null]},lines:[
      ['Vy','Được. Cột phát của họ nối thẳng lên đỉnh tháp. Từ đó cả nước sẽ nghe thấy.'],
      ['Cắt','Cuốn sổ của Lâm đây. Anh ấy đổi mạng để nó tới được tay cô.']]},
    {kind:'talk',cut:true,when:{lam:'alive'},lines:[
      ['Vy','Được. Cột phát của họ nối thẳng lên đỉnh tháp. Từ đó cả nước sẽ nghe thấy.'],
      ['Cắt','Cuốn sổ của Lâm đây. Anh ấy còn sống, và đang đợi nghe cô đọc.']]},
    {kind:'use',save:true,goal:'Mở phòng máy bằng thẻ của Lâm',place:'radio',prop:'case',on:tower(-22,22),time:6,gift:{kind:'grenade',id:'six-g'},lines:[
      ['Vy','Máy ở dưới chân cột, phía tây nam. Phải có thẻ mới mở được.'],
      ['Cắt','Lâm đưa thẻ cho tôi. Anh ấy muốn mọi người về nhà.']]},
    {kind:'hold',save:true,goal:'Giữ cột phát sóng',place:'radio',within:17,force:{waves:3,size:6,shields:1,shooters:3,skill:1.15},lines:[
      ['Vy','Máy cần thời gian để nóng. Họ kéo tới kìa, đừng rời cột!']],
      at:[[.35,['Vy','Một phần ba rồi. Đèn trên đỉnh tháp sáng lên rồi kìa!']],[.7,['Khôi','Đủ rồi. Tránh ra hết, để tôi.']]]},
    {kind:'boss',phase:1,save:true,cut:true,goal:'Hạ Đại tá Khôi',gift:{kind:'rocket',id:'six-k'},force:{waves:1,size:3,shooters:3,skill:1.1,beside:1},lines:[
      ['Khôi','Tôi tập cho cậu từng bước chân. Để xem cậu còn nhớ không.'],
      ['Vy','Người mặc đồ xám, dải đỏ trên tay! Ông ta đi cùng hai lính cận vệ!']],
      at:[[.5,['Khôi','Vẫn ngó bên phải trước. Tôi sửa cho cậu bao nhiêu lần rồi?']]]},
    {kind:'boss',phase:2,save:true,cut:true,goal:'Đuổi Khôi khỏi tháp canh',gift:{kind:'rocket',id:'six-k2'},force:{waves:1,size:3,shooters:2,skill:1.1,beside:1},lines:[
      ['Vy','Ông ta lên tháp canh rồi! Thấy tia đỏ thì nấp ngay, đừng đứng yên!'],
      ['Khôi','Bốn mươi người của tôi chết vì một tờ lệnh không ai đọc. Hoàn Cầu trả cho họ. Còn cậu?']],
      at:[[.34,['Vy','Ông ta đổi sang tháp khác!']],[.67,['Khôi','Viên đạn ở lâu đài là dành cho cậu. Lâm đỡ thay cậu.']]]},
    {kind:'boss',phase:3,save:true,cut:true,goal:'Kết thúc với Khôi',gift:{kind:'grenade',id:'six-k3'},lines:[
      ['Khôi','Hết lính rồi. Chỉ còn thầy với trò.'],
      ['Vy','Ông ta ném lựu đạn đấy! Thấy vòng đỏ dưới đất thì chạy ra ngay!']],
      at:[[.5,['Khôi','Tốt. Lần đầu tiên cậu không chờ lệnh.']]]},
    {kind:'talk',cut:true,lines:[
      ['Khôi','Chim... về tổ rồi. Nghe này, Cắt. Chữ ký của cậu cũng nằm trong cuốn sổ đó.'],
      ['Cắt','Tôi biết.'],
      ['Vy','Máy nóng rồi. Cắt... tôi có đọc cả trang có tên tổ anh không?']]},
    {kind:'choose',save:true,goal:'Chọn điều sẽ phát đi',options:[
      {id:'truth',title:'Phát tất cả',text:'Đọc cả trang có chữ ký của tổ Chim Cắt'},
      {id:'silence',title:'Giấu trang cuối',text:'Chỉ đọc phần của Hoàn Cầu, bỏ tên tổ mình'}]},
    // Both endings are drafts, for the user to judge.
    {kind:'talk',cut:true,if:'truth',lines:[
      ['Cắt','Đọc hết. Bắt đầu từ tên tôi.'],
      ['Vy','Đây là Vy, từ Manhattan. Không có khí độc nào cả. Tôi có sổ đo thật, và tên những người đã ký.'],
      ['Vy','Người ta đang quay về, Cắt. Kín cả mấy cây cầu. Có cả xe cảnh sát, chắc là tìm anh.'],
      ['Cắt','Để họ tìm. Lần này tôi đọc kỹ rồi mới ký.']]},
    {kind:'talk',cut:true,if:'silence',lines:[
      ['Cắt','Bỏ trang cuối đi. Phần của Hoàn Cầu là đủ rồi.'],
      ['Vy','Đây là Vy, từ Manhattan. Không có khí độc nào cả. Tôi có sổ đo thật... của Hoàn Cầu.'],
      ['Vy','Người ta đang quay về, và gọi tên các anh. Họ gọi các anh là người hùng.'],
      ['Cắt','Còn cô gọi là gì?'],
      ['Vy','Tôi giữ trang cuối, Cắt. Tôi sẽ không nói. Nhưng tôi biết.']]}
  ],
  endings:{
    truth:{title:'Sự thật trọn vẹn',text:'Thành phố được trả lại cho người dân. Tổ Chim Cắt ra tòa, và không ai trong tổ chối một chữ nào.'},
    silence:{title:'Những người hùng',text:'Thành phố được trả lại cho người dân. Tổ Chim Cắt được tung hô. Trang cuối của cuốn sổ nằm trong ngăn kéo của Vy.'}
  }
}
// Bound, and later while they fight about her, Vy keeps low.
ten.friend.hide = ten.beats.flatMap((b,k) => b.place === 'vy' || b.kind === 'hold' || b.kind === 'boss' ? [k] : [])
