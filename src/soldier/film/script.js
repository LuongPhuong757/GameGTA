// What is said in the films: the one before the first chapter, and the short
// ones before each of the others. Plain data, so that whoever speaks the lines
// (tools/voices) finds them here.
//
// A line: [who, text, when, {wait, as, there}]. `when`: said only where that is
// so (story/director.js, met): null for one not settled at all, so that
// whoever begins in the middle is told nothing untrue. `wait`: seconds of
// quiet before it; `as`: under what name it is shown, `who` being whose voice
// it is; `there`: he is no voice on a radio.
import {HA,LAM} from '../story/saga.js'

// By the picture it is said over (opening.js). `least`: seconds the picture
// stays at the least; `after`: how long it stays once all is said.
export const OPENING = [
  {id:'san',least:8,after:.6,lines:[
    ['Cắt','Chim Cắt là tên tổ chúng tôi. Một ông thầy, mấy đứa học trò.',null,{wait:1.2}],
    ['Cắt','Việc của tổ là đưa người ta về nhà.']]},
  {id:'tang',least:5.5,after:1.2,lines:[['Cắt','Thầy mất rồi. Bài học thì còn.',null,{wait:1.4}]]},
  {id:'pho',least:7,after:.3,lines:[
    ['Đài Hoàn Cầu','Tập đoàn Hoàn Cầu. Chúng tôi đo từng hơi thở của thành phố, để bạn yên tâm sống.',null,{wait:.7}]]},
  {id:'tram',least:6.5,after:.6,lines:[
    ['Cắt','Họ dựng trạm đo, sửa cầu, nuôi cả nhà đài. Ai cũng mang ơn họ. Tôi cũng vậy.',null,{wait:.4}]]},
  {id:'thu',least:8.5,after:1,lines:[
    ['Lâm','Số đo hôm nay đây. ...Ăn sáng chưa?',null,{wait:2.3,as:'Đầu dây bên kia'}],
    ['Phát thanh viên','Chưa. Để tôi đọc tin xong đã.',null,{wait:.5,there:true}]]},
  {id:'tin',least:8,after:.3,lines:[
    ['Phát thanh viên','Đây là bản tin khẩn. Khí độc đã lan ra toàn thành phố.',null,{wait:.9,there:true}],
    ['Phát thanh viên','Tám triệu người phải rời đi trước khi trời tối.',null,{there:true}]]},
  {id:'vang',least:9,after:4.2,lines:[['Phát thanh viên','Đừng mang theo đồ nặng. Đừng quay lại.',null,{wait:.8}]]},
  {id:'cong',least:7.5,after:.8,lines:[
    ['Đài Hoàn Cầu','Sau bảy mươi hai giờ không còn ai ở lại, thành phố sẽ được giao cho Tập đoàn Hoàn Cầu trông giữ.',null,{wait:.5}]]},
  {id:'cua',least:6,after:1.4,lines:[['Cắt','Họ thuê tôi đi sau cùng. Gõ từng cánh cửa, xem còn ai không.',null,{wait:1.3}]]},
  {id:'don',least:4.6,after:1.2,lines:[['Cắt','Rồi tới lượt chiếc xe đón tôi.',null,{wait:.7}]]},
  {id:'den',least:4.4,after:0,lines:[]},
  {id:'toi',least:5,after:.9,lines:[['Giọng lạ','Không để ai ở lại. Kể cả người của mình.',null,{wait:1.5}]]},
  {id:'ten',least:2.9,after:0,lines:[]},
  {id:'day',least:7.6,after:0,lines:[]}]

// By the chapter they come before. Told by him, of what lies behind.
export const BRIDGES = {
  2:[
    ['Cắt','Có người gọi nhờ cột phát: số đo là giả. Anh ấy tên Lâm.'],
    ['Cắt','Nhà ba người đi được rồi. Bà mẹ để lại cho tôi nắm cơm.',{family:'saved'}],
    ['Cắt','Trong căn nhà kia còn lại ba cái ghế trống.',{family:'lost'}],
    ['Cắt','Sáu giờ sáng mai máy của Vy phải reo. Cô ấy đã ngồi chờ rồi.']],
  3:[
    ['Cắt','Nước kênh chảy lại, thuyền chở Lâm và Vy xuôi về phía nam.',{...LAM,route:['river',null]}],
    ['Cắt','Cổng kênh kẹt hẳn. Lâm và Vy đi đường bộ, tôi ở lại chặn đuôi.',{...LAM,route:'road',canal:'shut'}],
    ['Cắt','Lâm và Vy đi đường bộ. Tôi chặn đuôi, tới khi không còn nghe tiếng máy.',{...LAM,route:'road',canal:['open',null]}],
    ['Cắt','Tôi đắp áo lên mặt Lâm rồi mới đi. Viên đạn đó là của tôi.',HA],
    ['Cắt','Số đo thật nằm trong một cuốn sổ, ở khu Kyoto. Tôi đi cả đêm.']],
  4:[
    ['Cắt','Trên bến còn sáu đôi dép ướt. Sáu người trên sà lan đều tự đi được.',{barge:'saved'}],
    ['Cắt','Sáu người trên sà lan để lại sáu đôi dép. Tôi xếp lại cho ngay hàng rồi đi.',{barge:'lost'}],
    ['Cắt','Chúng cần Lâm sống tới khi có cuốn sổ. Vậy tôi phải có nó trước.',LAM],
    ['Cắt','Chúng cần Hà sống tới khi có cuốn sổ. Vậy tôi phải có nó trước.',HA]],
  5:[
    ['Cắt','Cuốn sổ nằm trong áo tôi, còn mùi hương trầm.',{book:'read'}],
    ['Cắt','Nửa trang sổ cháy, gói trong khăn tay. Tôi cứ sờ lại mãi.',{book:'lost'}],
    ['Cắt','Em trai Vy ở lại trong đó, đợi ngày mở cửa cho người khác.',{brother:'friend'}],
    ['Cắt','Tôi trói em trai Vy, chặt đúng như cậu ấy bảo. Tay tôi còn vết dây.',{brother:'bound'}],
    ['Cắt','Trong túi tôi có phong bì của em trai Vy. Cô ấy không hỏi tới.',{brother:'dead'}],
    ['Cắt','Đường bộ hết ở đây. Phía trước là cửa sông.']],
  6:[
    ['Cắt','Số đo của bác Mẫn sáng nay vẫn đủ từng giờ.',{bombs:'clear'}],
    ['Cắt','Đảo im rồi. Cây bút chì của bác Mẫn còn trong túi tôi.',{bombs:'lost'}],
    ['Cắt','Thuyền có hai chỗ. Kỹ sư Hà ngồi một chỗ, chỗ kia để trống.',{engineer:'radio',...LAM}],
    ['Cắt','Thuyền có hai chỗ. Kỹ sư Nguyệt ngồi một chỗ, chỗ kia để trống.',{engineer:'radio',...HA}],
    ['Cắt','Thuyền có hai chỗ. Kỹ sư Tín ngồi một chỗ, chỗ kia để trống.',{engineer:'power'}],
    ['Cắt','Giờ tới người trên núi.']],
  7:[
    ['Cắt','Lâm lên thuyền rồi. Trước khi đi anh ấy còn hỏi mấy giờ.',{lam:'alive'}],
    ['Cắt','Hà lên thuyền rồi. Cô ấy không quay lại nhìn tôi.',{ha:'alive'}],
    ['Cắt','Lâm nằm lại trong sân lâu đài. Tôi đặt máy gọi vào tay anh ấy.',{...LAM,lam:'dead'}],
    ['Cắt','Hà nằm lại trong sân lâu đài. Bảng số tôi để dưới tay cô ấy.',{ha:'dead'}],
    ['Cắt','Thầy tôi còn sống. Cỗ quan tài hôm đó rỗng.'],
    ['Cắt','Suốt đường xuống núi, máy tôi không kêu tiếng nào.']],
  8:[
    ['Cắt','Cô Thảo đếm bảy người xuống xe buýt, đủ rồi mới chịu ngồi.',{folk:'saved'}],
    ['Cắt','Ba người không kịp xuống xe buýt. Trong đó có cô Thảo, người vẫn đếm.',{bus:'stay',folk:'lost'}],
    ['Cắt','Tôi đã chạy qua chiếc xe buýt có bảy người. Khói theo trong gương rất lâu.',{bus:'on'}],
    ['Cắt','Cuộn băng của Vy nằm trong túi áo, chỗ tôi từng để đạn.',{tape:'kept'}],
    ['Cắt','Cuộn băng của Vy không còn tiếng nào. Tôi vẫn cầm theo.',{tape:'lost',bus:['on',null]}],
    ['Cắt','Trong túi áo tôi còn một mẩu băng cháy.',{tape:'lost',bus:'stay'}],
    ['Cắt','Thầy tôi hẹn đêm nay tắt đèn. Vy ở sau một ô cửa còn sáng nào đó.']],
  9:[
    ['Cắt','Cuốn sổ ở trong tay thầy Khôi. Còn Vy thì ông ta không trả.',{deal:'real'}],
    ['Cắt','Số bảy thiếu một gạch. Vì một gạch đó mà Vy vẫn ở chỗ thầy Khôi.',{deal:'fake'}],
    ['Cắt','Tôi không đổi cuốn sổ. Lúc tôi tới nơi, ghế của Vy còn ấm.',{deal:'refused'}],
    ['Cắt','Sau lưng tôi đèn sáng lại rồi. Có nhà mở cửa sổ nhìn xuống.',{grid:'lit'}],
    ['Cắt','Kỹ sư Tín giữ cầu dao tới cùng. Đèn vẫn không lên.',{grid:'dark',fallen:'tin'}],
    ['Cắt','Kỹ sư Hà giữ cầu dao tới cùng. Đèn vẫn không lên.',{grid:'dark',fallen:'ha'}],
    ['Cắt','Kỹ sư Nguyệt giữ cầu dao tới cùng. Đèn vẫn không lên.',{grid:'dark',fallen:'nguyet'}],
    ['Cắt','Tôi không nối được lưới điện. Đèn vẫn không lên.',{grid:'dark',fallen:null}],
    ['Cắt','Giấy ghi chỗ giữ Vy nằm trong Tổng hành dinh, cuối con đường này.']],
  10:[
    ['Cắt','Tờ lệnh gài bom nằm trong túi ngực tôi, còn nguyên.',{order:'got'}],
    ['Cắt','Tờ lệnh gài bom chỉ còn một góc giấy cháy.',{order:'lost'}],
    ['Cắt','Em trai Vy đi sau tôi một quãng, vừa đi vừa huýt sáo.',{ally:'brother'}],
    ['Cắt','Hai người lái thuyền đợi dưới bến, máy vẫn nổ.',{ally:'boatmen'}],
    ['Cắt','Bảy người trên xe buýt đang gõ từng cánh cửa, lần này để gọi người về.',{ally:'folk'}],
    ['Cắt','Tôi bảo mọi người ở lại. Đi một mình nhẹ chân hơn.',{ally:'alone'}],
    ['Cắt','Năm ngày trước Vy đọc cho tám triệu người đi. Một giờ nữa họ bắt cô đọc lần cuối.']]
}
