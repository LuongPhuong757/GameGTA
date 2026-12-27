// Chapter 2, "Nước đứng": the post on the way, then Venice, square by
// square and bridge by bridge, to the church where Lâm hides. See one.js
// for how a chapter is written. `post`: the enemy's post it is about
// (../posts.js), those before it being the squad's already. `from`: where
// the squad starts, near [x, z]. A beat of kind 'post' lasts till the post
// is taken, team by team of its guards, and what else is to be done there
// (../tasks.js); `at`: lines for when so much of that is. `force`: so many waves of three, the
// next only once the last is down; men of a force with a `post` set out from there. `spot`: a place
// on its own ground; `on`: one in the city, [x, z, y]. `works`: what the
// enemy has put up about the city; `friend`: who waits there (friend.js).
import {WORKS,venice} from './venice.js'

export const two = {
  title:'Nước đứng', number:2, left:'Còn 60 giờ', next:'Chương 3: Bến du thuyền', post:'a', knows:['grenade','rocket'],
  works:WORKS, friend:{place:'lam',yaw:0,seed:21}, friends:[{place:'lam',yaw:.5,seed:38,dx:-1.5,dz:.5},{place:'lam',yaw:-.6,seed:55,dx:1.5,dz:.5}],
  beats:[
    {kind:'talk',lines:[
      ['Vy','Đường sang Venice bị chặn rồi. Họ dựng một chốt ngay trên phố.'],
      ['Cắt','Bao nhiêu người?'],
      ['Vy','Năm người gác, chia hai cụm. Và một toán vừa rời chốt, đi về phía anh.']]},
    {kind:'fight',save:true,goal:'Chặn toán lính từ Chốt A',post:'a',gift:{kind:'grenade',id:'two'},force:{waves:1,shooters:2,skill:0.8},lines:[
      ['Vy','Chấm đỏ trên bản đồ là họ. Chọn chỗ nấp trước đi.']]},
    {kind:'post',save:true,goal:'Chiếm Chốt A',post:'a',lines:[
      ['Cắt','Xong toán đó. Tôi tới chốt.'],
      ['Vy','Trong chốt có hai máy liên lạc. Bắn hoặc ném lựu đạn cho hỏng cả hai, chúng sẽ không gọi được ai.']],
      at:[[1,['Vy','Sóng của chúng im rồi. Chốt là của anh.']]]},
    {kind:'use',save:true,goal:'Đọc sổ trực',post:'a',spot:[-3.2,-.8],place:'log',prop:'case',time:6,lines:[
      ['Cắt','Có sổ trực. Lệnh lục soát khu Venice, từng nhà một.'],
      ['Vy','Tìm một kỹ sư mà cần cả một chốt lính?'],
      ['Cắt','Lâm biết thứ họ sợ.']]},
    {kind:'go',save:true,goal:'Lái xe tới Venice',place:'gate',on:venice(451,40.3),within:12,lines:[
      ['Vy','Venice cách đây hơn một cây số. Lấy một chiếc xe bỏ lại bên đường mà đi.'],
      ['Cắt','Lâm còn liên lạc được không?'],
      ['Vy','Mất sóng rồi. Tin cuối chỉ có ba chữ: nước đang đứng.'],
      ['Cắt','Nghĩa là gì?'],
      ['Vy','Là không có thuyền nào chạy. Chúng đã khóa hết các con kênh.']]},
    {kind:'go',save:true,goal:'Qua cầu, tới quảng trường nhỏ',place:'well',on:venice(352.5,56.8),within:7,lines:[
      ['Vy','Từ đây phải đi bộ. Cứ theo đèn lồng và cờ đỏ mà đi, đường thẳng tới quảng trường lớn.'],
      ['Vy','Lỡ rơi xuống kênh thì tìm bậc đá có đèn mà lên. Bơi dưới kênh cũng vòng được ra sau lưng chúng.'],
      ['Cắt','Nếu Lâm phải chạy, anh ấy sẽ để lại dấu cho người tới sau.']]},
    {kind:'fight',save:true,goal:'Phá ổ phục kích',gift:{kind:'grenade',id:'two-v'},force:{waves:1,shooters:2,skill:0.85},lines:[
      ['Vy','Phục kích! Chúng ra từ các ngõ nhỏ. Nấp sau bao cát!']]},
    {kind:'use',goal:'Xem dấu phấn trên miệng giếng',place:'well',time:4,lines:[
      ['Cắt','Có dấu phấn. Một cây cầu có mái, và số 159.'],
      ['Vy','Cầu Rialto, cây cầu lớn trên kênh chính. Đi về hướng nam.']]},
    {kind:'go',save:true,goal:'Lên đỉnh cầu Rialto',place:'rialto',on:venice(292,159,-10.6),within:4,lines:[
      ['Vy','Lên chỗ cao nhất giữa cầu, tôi mới bắt được sóng của Lâm.']]},
    {kind:'use',goal:'Dò sóng của Lâm',place:'rialto',time:7,within:6,lines:[
      ['Lâm','...ai nghe được thì đừng trả lời. Tôi ở nhà thờ nhỏ phía nam quảng trường lớn.'],
      ['Vy','Là Lâm! Nhưng chúng cũng nghe thấy rồi. Chúng kéo tới hai đầu cầu!']]},
    {kind:'fight',save:true,goal:'Đánh bật địch khỏi cầu',force:{waves:2,shooters:2,skill:0.8},lines:[
      ['Cắt','Trên cao nhìn xuống. Chúng chọn sai chỗ rồi.']]},
    {kind:'go',save:true,patrol:1,goal:'Tới quảng trường San Marco',place:'first',on:venice(360.5,232),within:7,lines:[
      ['Vy','Lâm phải chờ thêm chút nữa. Quảng trường lớn ở phía nam, qua hai cây cầu, rồi chui dưới tháp đồng hồ.'],
      ['Cắt','Chúng đóng quân ở đó?'],
      ['Vy','Có bao cát, có lều. Nhiều hơn cả Chốt A. Trên cầu còn có tốp đi tuần, để ý phía trước.']]},
    {kind:'go',goal:'Tới quảng trường San Marco',place:'second',on:venice(367,340),within:6},
    {kind:'go',goal:'Tới quảng trường San Marco',place:'mark',on:venice(359.5,384.4),within:6},
    {kind:'fight',save:true,goal:'Đánh chiếm quảng trường',gift:{kind:'rocket',id:'two-r'},force:{waves:2,shooters:2,skill:0.8},lines:[
      ['Vy','Chúng thấy anh rồi! Nấp sau quầy chợ mà tiến. Thùng đạn cạnh lều, giữa quảng trường.']]},
    {kind:'go',save:true,limit:240,goal:'Tới nhà thờ cứu người',place:'third',on:venice(360,476),within:6,lines:[
      ['Vy','Chúng tới nhà thờ trước anh rồi! Lâm và hai người dân bị giữ. Bốn phút nữa xe tới chở họ đi.'],
      ['Cắt','Quảng trường sạch rồi. Tôi qua cầu giữa hai cây cột.'],
      ['Vy','Nhà thờ nhỏ, ngay sau dãy nhà bên kia nước.']]},
    {kind:'clear',timed:true,captors:3,goal:'Hạ bọn canh con tin',place:'lam',on:venice(341.5,520.6)},
    {kind:'use',save:true,goal:'Cởi trói cho con tin',place:'lam',time:4,within:3.4,lines:[
      ['Cắt','Nằm yên. Tôi cắt dây.']]},
    {kind:'talk',cut:true,lines:[
      ['Lâm','Tôi là Lâm. Vy cử anh tới phải không? Hai người này giấu tôi trong nhà thờ mấy ngày nay.'],
      ['Cắt','Đi được không?'],
      ['Lâm','Được. Nhưng nghe kìa... chúng tới rồi.']]},
    {kind:'hold',save:true,goal:'Bảo vệ Lâm',place:'lam',within:15,force:{waves:2,shooters:2,skill:0.8},lines:[
      ['Vy','Thuyền đón Lâm đang tới. Chặn hai đợt nữa, đừng rời anh ấy!']],
      at:[[.35,['Lâm','Tôi chỉ viết một báo cáo thôi. Rồi cả thành phố phải đi.']],[.7,['Vy','Thuyền vào kênh rồi. Cố thêm chút nữa!']]]},
    {kind:'talk',cut:true,lines:[
      ['Lâm','Báo cáo khí độc là giả. Số đo thật tôi chép tay, trong một cuốn sổ.'],
      ['Cắt','Cuốn sổ ở đâu?'],
      ['Lâm','Khu Kyoto. Tôi giấu nó ở đó trước khi chạy sang đây.'],
      ['Vy','Thuyền tới rồi, Lâm đi với tôi. Anh lo cuốn sổ nhé, Cắt.']]}
  ]
}
// Bound till they are cut loose, and low while there is shooting.
const freed = two.beats.findIndex(b => b.kind === 'use' && b.place === 'lam')
for (const f of [two.friend,...two.friends]) f.hide = two.beats.flatMap((b,k) => k <= freed || b.kind === 'hold' ? [k] : [])
