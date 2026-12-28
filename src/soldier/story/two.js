// Chapter 2, "Nước đứng": to Venice by car, and after Lâm, who takes him for
// one of them and runs, by a way the dice give; then the canal gates by a
// scheme, and out with Lâm by water or by road. See one.js and director.js
// for how a chapter is written. `post`: the enemy's post on the way
// (../posts.js), which is to be got past and may be left alone. `on`: a place
// in the city, [x, z, y]. `works`: what the enemy has put up about the city;
// `friend`: who waits there (friend.js).
import {FLIGHTS,WORKS,venice} from './venice.js'

export const two = {
  title:'Nước đứng', number:2, left:'Còn 60 giờ', next:'Chương 3: Bến du thuyền', post:'a', knows:['grenade','rocket'],
  works:WORKS, friend:{place:'locks',yaw:0,seed:21,dx:-1.6,dz:.9},
  beats:[
    {kind:'talk',lines:[
      ['Vy','Lâm trốn ở khu Venice, và chúng đang lục từng nhà. Có một chốt chặn ngay trên phố, tránh nó ra.'],
      ['Cắt','Còn liên lạc được với Lâm không?'],
      ['Vy','Mất sóng rồi. Tin cuối chỉ có ba chữ: nước đang đứng.']]},
    {kind:'talk',when:{family:'saved'},lines:[['Vy','À, gia đình anh cứu nhắn: Lâm là người cao, áo sáng màu. Dân ở đó giấu Lâm mấy ngày nay.']]},

    {kind:'fight',save:true,roll:['road',0],limit:[95,130],goal:'Hạ toán lính trước khi chốt kịp chi viện',gift:{kind:'grenade',id:'two'},force:{waves:1,shooters:2,skill:.8,roles:['rush','bomber']},lines:[
      ['Vy','Một toán vừa rời chốt, đi về phía anh. Hạ nhanh, để lâu là cả chốt kéo ra!']]},
    {kind:'go',save:true,roll:['road',0],goal:'Lái xe tới Venice',place:'gate',on:venice(451,40.3),within:12,lines:[
      ['Vy','Venice cách đây hơn một cây số. Lấy một chiếc xe bỏ lại bên đường mà đi.']]},
    {kind:'go',save:true,roll:['road',1],limit:[215,250],goal:'Lái xe tới Venice trước khi cầu bị khoá',place:'gate',on:venice(451,40.3),within:12,gift:{kind:'grenade',id:'two-b'},lines:[
      ['Vy','Chúng sắp khoá cầu vào Venice! Hơn một cây số, chưa tới bốn phút. Lấy xe mà đi!']]},

    {kind:'go',save:true,patrol:1,goal:'Qua cầu, tới quảng trường nhỏ',place:'well',on:venice(352.5,56.8),within:7,lines:[
      ['Vy','Từ đây phải đi bộ. Lỡ rơi xuống kênh thì tìm bậc đá có đèn mà lên.'],
      ['Cắt','Nếu Lâm phải chạy, anh ấy sẽ để lại dấu cho người tới sau.']]},
    {kind:'use',goal:'Xem dấu phấn trên miệng giếng',place:'well',time:3,lines:[
      ['Cắt','Có dấu phấn, còn mới. Khoan... có người sau cột kia.']]},

    ...FLIGHTS.map((way,k) => ({kind:'chase',save:true,roll:['flight',k],goal:'Đuổi theo Lâm',quarry:{who:'lam',way,seed:21},gift:{kind:'grenade',id:'two-v'+k},force:{waves:1,size:3,shooters:1,skill:.8,roles:['rush']},lines:[
      ['Lâm','Tránh xa tôi ra! Tôi không về với các người đâu!'],
      ['Vy','Là Lâm! Anh ấy tưởng anh là lính của chúng. Bám theo, đừng bắn!']],
      at:[[.35,['Cắt','Tôi không phải người của chúng! Vy cử tôi tới!']],[.7,['Vy','Chúng cũng đuổi theo Lâm đấy. Đừng để mất dấu!']]]})),
    {kind:'talk',cut:true,lines:[
      ['Lâm','Vy... cử anh tới? Sao anh mặc đồ của chúng?'],
      ['Cắt','Tôi từng là người của chúng. Giờ thì không.'],
      ['Lâm','Báo cáo khí độc là giả. Số đo thật tôi chép tay trong một cuốn sổ, giấu ở khu Kyoto.']]},

    {kind:'go',save:true,goal:'Cùng Lâm tới cổng kênh',place:'locks',prop:'valve',on:venice(360.5,232),within:4,gift:{kind:'rocket',id:'two-l'},lines:[
      ['Lâm','Theo lối tắt của tôi, gặp nhau ở cổng kênh. Phải có nước chảy thì thuyền mới ra được.']]},
    {kind:'solve',save:true,riddle:'locks',level:1,limit:[130,165],goal:'Mở cổng kênh theo sơ đồ',place:'locks',force:{waves:1,size:3,shooters:1,skill:.8},facts:{canal:'open'},lines:[
      ['Lâm','Tôi có sơ đồ. Gạt cần sai thì nước tràn chỗ khác. Lính đang tới, làm nhanh lên!']],
      fail:{facts:{canal:'shut',route:'road'},lines:[['Lâm','Kẹt cứng rồi! Không thuyền nào qua được nữa.'],['Vy','Vậy chỉ còn đường bộ. Đi ngay!']]}},
    {kind:'choose',id:'route',when:{canal:'open'},save:true,goal:'Chọn đường đưa Lâm đi',options:[
      {id:'river',title:'Đường sông',text:'Kín hơn. Bạn ở lại trên bờ, bắn yểm trợ cho thuyền.'},
      {id:'road',title:'Đường bộ',text:'Nhanh hơn, bạn đi cùng Lâm. Nhưng cả bến phía trước sẽ nghe thấy.'}]},

    {kind:'fight',save:true,when:{route:'river'},goal:'Yểm trợ thuyền của Lâm',gift:{kind:'rocket',id:'two-r'},force:{waves:2,shooters:2,skill:.8,roles:['bomber','rush','medic']},lines:[
      ['Vy','Tôi đón Lâm rồi, thuyền đang ra. Chúng dàn quân dọc bờ, giữ chân chúng giúp tôi!']]},
    {kind:'go',save:true,when:{route:'road'},limit:[75,100],goal:'Mở đường tới quảng trường San Marco',place:'mark',on:venice(359.5,384.4),within:8,force:{waves:1,shooters:2,skill:.8,roles:['rush']},lines:[
      ['Vy','Xe tôi chờ ở phía nam quảng trường lớn. Chưa tới hai phút nữa chúng chặn hết cầu!']]},
    {kind:'fight',save:true,when:{route:'road'},limit:[110,145],goal:'Phá chốt trên quảng trường',gift:{kind:'rocket',id:'two-m'},force:{waves:1,size:5,shooters:2,skill:.82,roles:['captain','bomber','medic']},lines:[
      ['Vy','Chúng dựng chốt giữa quảng trường. Tên mũ xanh dương là toán trưởng, hạ hắn trước! Thùng đạn cạnh lều.']]},

    {kind:'talk',cut:true,when:{route:'river'},lines:[
      ['Lâm','Nước chảy lại rồi. Nghe kìa... cả khu phố như sống dậy.'],
      ['Vy','Tôi với Lâm xuôi sông về phía nam. Gặp nhau ở Bến du thuyền nhé, Cắt.']]},
    {kind:'talk',cut:true,when:{route:'road'},lines:[
      ['Lâm','Tôi chỉ viết một báo cáo thôi. Rồi cả thành phố phải đi.'],
      ['Vy','Lên xe đi Lâm. Cắt, chặn đuôi giúp tôi, gặp nhau ở Bến du thuyền!']]}
  ]
}
// Lâm keeps low while there is shooting, and is gone once he is on his way.
const parting = two.beats.findIndex(b => b.when?.route)
Object.assign(two.friend,{hide:two.beats.flatMap((b,k) => b.kind === 'solve' ? [k] : []),gone:parting})
