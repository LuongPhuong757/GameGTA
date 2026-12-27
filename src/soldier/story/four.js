// Chapter 4, "Cuốn sổ": the second post, then Kyoto by stealth, the ledger
// in its golden pavilion, and out by the thousand gates (see two.js). In a
// beat with `watch` its guards stand about unaware (stealth.js); in the one
// with `spares` someone lets the player go. The enemy comes by fours from here
// on, and has his first shields.
import {BROTHER,WATCH,WORKS,kyoto} from './kyoto.js'
import {createStealth} from './stealth.js'

export const four = {
  title:'Cuốn sổ', number:4, left:'Còn 44 giờ', next:'Chương 5: Đảo San Hô', post:'b', from:[-10,60], knows:['grenade','rocket'],
  works:WORKS, scene:env => createStealth(env,{teams:WATCH,spares:BROTHER}),
  beats:[
    {kind:'talk',lines:[
      ['Vy','Lâm nói số liệu thật nằm trong một cuốn sổ, giấu ở khu Kyoto.'],
      ['Cắt','Ai giữ cổng vào?'],
      ['Vy','Chốt B. To hơn chốt trước, có hai lớp tường và ba cụm lính. Hạ từng cụm một.']]},
    {kind:'fight',save:true,goal:'Hạ toán tuần tra',gift:{kind:'grenade',id:'three'},force:{waves:2,size:4,shooters:2,skill:0.88},lines:[
      ['Vy','Tuần tra! Gần anh lắm. Từ giờ mỗi toán có bốn tên.']]},
    {kind:'post',save:true,goal:'Chiếm Chốt B',post:'b',gift:{kind:'rocket',id:'three-r'},lines:[
      ['Cắt','Chúng bọc sườn đúng bài tôi được học.'],
      ['Vy','Vậy anh biết chúng sẽ làm gì tiếp theo. Tới Chốt B đi.'],
      ['Vy','Kho đạn của chúng nằm sát tường bên phải. Gài thuốc nổ vào đó, rồi chạy thật xa.']],
      at:[[1,['Cắt','Kho đạn đi rồi. Chúng hết thứ để bắn.']]]},
    {kind:'use',save:true,goal:'Nghe máy trực ban',post:'b',spot:[-4.4,-1.6],place:'desk',prop:'case',time:7,lines:[
      ['Giọng lính','Chốt B gọi. Có người ở trong chốt. Tôi thấy anh ta... tôi không bắn.'],
      ['Giọng lạ','Nhắc lại đi.'],
      ['Giọng lính','Không có gì. Hết.'],
      ['Vy','Khoan. Cho tôi nghe lại giọng đó.']]},
    {kind:'hold',save:true,goal:'Giữ Chốt B',place:'desk',within:14,force:{waves:3,size:4,shields:1,shooters:2,skill:0.92},
      lines:[['Cắt','Để sau. Chúng quay lại đông hơn.'],['Vy','Tên đi đầu mang khiên! Bắn thẳng chỉ phí đạn.'],['Cắt','Vòng ra sau lưng, bắn vào chân, hoặc một quả lựu đạn.']],
      at:[[.5,['Vy','Tôi mở được cổng khu Kyoto rồi, đang tắt chuông báo.']],[.85,['Vy','Thêm chút nữa thôi.']]]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Cổng mở. Trong đó yên ắng lắm, đi nhẹ thôi.'],
      ['Cắt','Giọng lúc nãy, cô quen à?'],
      ['Vy','Tôi mong là không.']]},
    {kind:'go',save:true,goal:'Lái xe tới Kyoto',place:'gate',on:kyoto(226,239),within:12,patrol:1,lines:[
      ['Vy','Kyoto cách anh khoảng một cây số về phía tây bắc. Lấy một chiếc xe mà đi.'],
      ['Vy','Lâm dặn: cuốn sổ nằm dưới mái vàng, sát mặt nước.']]},
    {kind:'go',save:true,watch:true,goal:'Đi thật êm tới chân tháp',place:'pagoda',on:kyoto(226,108),within:8,gift:{kind:'grenade',id:'three-k'},lines:[
      ['Vy','Bỏ xe lại đây. Chúng chưa biết anh tới.'],
      ['Vy','Bấm nhanh Shift để đi khom, chúng không nghe thấy và khó nhìn ra anh hơn. Chạy hay nổ súng thì cả khu biết.'],
      ['Vy','Có dấu hiện trên đầu là chúng đang ngờ, sẽ có tên tới tận nơi xem. Đổi chỗ ngay.'],
      ['Cắt','Còn nếu chúng thấy tôi?'],
      ['Vy','Thì đánh, hoặc trốn đi. Mất dấu anh, chúng lùng một lúc rồi lại đi tuần.']]},
    {kind:'go',save:true,watch:true,goal:'Tới lầu vàng bên hồ',place:'ledger',prop:'ledger',on:kyoto(94,60.4),within:3.2,lines:[
      ['Vy','Hồ nước ở phía tây. Đi men theo mấy thùng hàng, đừng ra giữa bãi cỏ.'],
      ['Vy','Trước lầu có một tên mang khiên đi qua đi lại. Đợi nó quay lưng.'],
      ['Cắt','Thấy mái vàng rồi.']]},
    {kind:'use',save:true,watch:true,goal:'Đọc cuốn sổ',place:'ledger',time:7,lines:[
      ['Cắt','Số đo từng giờ, chép tay. Không có khí độc. Chưa bao giờ có.'],
      ['Cắt','Trang cuối là biên bản an toàn. Có chữ ký... của tổ Chim Cắt.'],
      ['Vy','Tổ của anh đã ký vào đó sao?'],
      ['Cắt','Cùng đo với Lâm còn hai người nữa: kỹ sư Hà và kỹ sư Tín.']]},
    {kind:'talk',cut:true,spares:true,goal:'Đứng yên',place:'soldier',on:BROTHER.stand,lines:[
      ['Giọng lính','Đứng yên. Bỏ cuốn sổ... Khoan. Là anh, ở Chốt B.'],
      ['Cắt','Cậu có thể bắn. Hoặc đọc trang này.'],
      ['Giọng lính','Tôi đọc rồi. Tôi không thấy ai ở đây cả. Đi đi.'],
      ['Vy','Giọng đó... Cắt, đừng bắn. Đó là em trai tôi.']]},
    {kind:'fight',save:true,goal:'Phá vòng vây',gift:{kind:'rocket',id:'three-kr'},force:{waves:2,size:4,shields:1,shooters:2,skill:0.92},lines:[
      ['Giọng lạ','Cuốn sổ không còn ở đó. Khóa cả khu Kyoto lại!'],
      ['Vy','Chuông báo kêu rồi! Chúng đang tới lầu vàng!']]},
    {kind:'go',save:true,goal:'Chạy tới đường ngàn cổng',place:'gates',on:kyoto(257,214),within:6,patrol:1,lines:[
      ['Vy','Cổng lớn bị chặn. Còn một lối: đường ngàn cổng đỏ, lên ngôi đền trên đồi.'],
      ['Cắt','Ở đâu?'],
      ['Vy','Phía đông cổng lớn. Còn một tốp đang lùng trong vườn, nghe ngóng rồi hãy chạy.']]},
    {kind:'fight',save:true,goal:'Giữ đường ngàn cổng',gift:{kind:'grenade',id:'three-kg'},force:{waves:2,size:4,shields:1,shooters:2,skill:0.95},lines:[
      ['Vy','Chúng bám theo anh! Chặn lại ở đây, đừng để chúng lên theo.']]},
    {kind:'go',save:true,goal:'Lên ngôi đền trên đồi',place:'temple',on:kyoto(397,94,4.8),within:4,lines:[
      ['Vy','Sạch rồi. Đi hết đường cổng, rẽ trái, lên bậc đá.'],
      ['Cắt','Người lính đó. Cô chắc là em trai cô?'],
      ['Vy','Nó đi lính thuê ba năm rồi. Tôi tưởng nó ở nước ngoài.'],
      ['Cắt','Cậu ấy đã tha cho tôi hai lần.']]},
    {kind:'talk',cut:true,lines:[
      ['Vy','Tôi tìm ra kỹ sư Hà và kỹ sư Tín rồi. Chúng giam họ trên Đảo San Hô, giữa cửa sông.'],
      ['Cắt','Có họ thì cuốn sổ mới có người làm chứng. Tôi sẽ đọc hết nó trên đường ra đó.'],
      ['Vy','Còn chữ ký của tổ anh?'],
      ['Cắt','Đó là lý do tôi phải đọc.']]}
  ]
}
