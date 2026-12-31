// Who speaks with which voice, and in what mood each line is said: the tables
// to turn. After a change `bash tools/voices/make.sh` makes anew only the lines
// it touches. The voices are the presets of VieNeu-TTS, and nobody else's.

export const CAST = {
  // Chosen by the user: these five are nobody else's.
  'Vy':'Ngọc Huyền', 'Cắt':'Quốc Tuấn', 'Khôi':'Thiện Minh', 'Lâm':'Xuân Vĩnh', 'Em trai Vy':'Hải Đăng',
  'Hà':'Ngọc Linh', 'Kỹ sư điện':'Minh Triết', 'Kỹ sư sóng':'Ngọc Trân',
  'Người mẹ':'Mỹ Duyên', 'Ông cụ lái đò':'Đức Trí', 'Người lái thuyền':'Thái Sơn',
  'Bác ghi sổ':'Thiền Tâm Đức', 'Đài Hoàn Cầu':'Thùy Dung', 'Lính Khôi':'Minh Đức', 'Anh lính':'Phạm Tuyên',
  // The three of the old squad.
  'Kền':'Adam bựa', 'Vạc':'Thanh Bình', 'Nhạn':'Quỳnh Anh',
 
  'Người đánh cá':'Adam', 'Người trên xe':'Đoan Trang',
  // Those who stand at the wall in the end.
  'Người đàn ông':'Phạm Tuyên', 'Người phụ nữ':'Thục Đoan', 'Cô gái':'Đoan Trang', 'Ông cụ':'Quang Sơn',
  // Behind the doors of chapter 8.
  'Người trong nhà':'Trúc Ly', 'Ông cụ trong nhà':'Quang Sơn'
}
// One person under another name. The soldier's voice of chapter 4 is Vy's
// brother before she knows him; the voice on the enemy's radio is the colonel's.
export const SAME = {'Vy (băng ghi)':'Vy','Giọng trên sóng':'Vy','Phát thanh viên':'Vy','Đầu dây bên kia':'Lâm','Kỹ sư Hà':'Hà','Giọng lạ':'Khôi','Lính Hoàn Cầu':'Lính Khôi','Giọng lính':'Em trai Vy','Giọng cười':'Kền','Giọng trầm':'Vạc','Giọng con gái':'Nhạn'}
export const personOf = who => SAME[who] ?? who
// Another of the same name: the colonel has more than one soldier; and the
// voice in the dark at the end of the first film is the marksman's who lay
// there that night, not the colonel's: nobody is to know him by ear so soon.
const OTHER = [['Giọng lạ','Không để ai ở lại','Thanh Bình'],['Lính Khôi','Đại tá không trả lời','Phạm Tuyên'],['Lính Khôi','Đúng ám hiệu','Phạm Tuyên'],['Lính Khôi','Xe đưa thư','Phạm Tuyên']]
export const voiceOf = (who, text = '') => starts(OTHER,who,text)?.[2] ?? CAST[personOf(who)] ?? null

// How a mood is said: `tempo` 1 as it comes; `pitch` in semitones; `gain` in dB
// against a calm line; `heat`, how freely the voice moves (the generator's
// temperature); `rest`, the silence at "..." and `after`, the silence the line
// leaves behind it, in seconds; `pick`: so many takes, and the liveliest one.
// calm, urgent, sad, startled and glad are those of the mood sample the user
// approved; soft, grave and cry those of the scene with Vy's brother, whose Vy
// is the standard for all deaths and the quiet after them. To turn a mood up or
// down, turn it here. Not beyond 1.2 either way: it is to stay the same person.
export const MOODS = {
  calm:    {tempo:1,    pitch:0,   gain:0,    heat:.7,  rest:.38, after:.25},
  urgent:  {tempo:1.2,  pitch:.8,  gain:2,    heat:.9,  rest:.22, after:.1},
  sad:     {tempo:.86,  pitch:-.8, gain:-3,   heat:.7,  rest:.65, after:.7},
  startled:{tempo:1.05, pitch:1,   gain:1,    heat:.95, rest:.3,  after:.4, pick:2},
  glad:    {tempo:1.08, pitch:.9,  gain:1,    heat:.95, rest:.3,  after:.3},
  // Kind, and a little down: she speaks to her brother.
  soft:    {tempo:.91,  pitch:-.3, gain:-1,   heat:.75, rest:.5,  after:.6},
  // Someone has died, and she goes on.
  grave:   {tempo:.84,  pitch:-1.1,gain:-4,   heat:.55, rest:.8,  after:1.1},
  // The one scream.
  cry:     {tempo:1.2,  pitch:1.2, gain:3,    heat:1,   rest:.1,  after:0,  pick:3},
  // Between calm and urgent: in the thick of it, but not a cry.
  brisk:   {tempo:1.09, pitch:.35, gain:1,    heat:.8,  rest:.28, after:.15},
  // Wounded or dying: slow, low, in pieces.
  weak:    {tempo:.86,  pitch:-.7, gain:-4,   heat:.7,  rest:.8,  after:.6},
  // Held, or hunted, and heard by the wrong ears: low, breathless, in haste.
  fear:    {tempo:1.17, pitch:.7,  gain:-1,   heat:.98, rest:.15, after:.08,pick:2},
  // The colonel: never in a hurry, never loud.
  cold:    {tempo:.93,  pitch:-.4, gain:-.5,  heat:.6,  rest:.55, after:.4}
}
// Some persons have less of it than others.
export const LESS = {
  'Cắt':{urgent:{tempo:1.18,pitch:.7,heat:.95},sad:{tempo:.88,pitch:-.6}},
  'Em trai Vy':{soft:{tempo:.93,pitch:0,heat:.8},startled:{tempo:1.05,pitch:.3,gain:0,heat:.8,pick:1}}
}
export const recipeOf = (who, mood) => ({...MOODS[mood],...LESS[personOf(who)]?.[mood]})

// The lines that matter, by how they begin; the first that fits. All others go
// by rule (moodOf). [who, the beginning, mood]
export const MOOD = [
  // Before all others, as some of these begin like them: what lies between Vy and him (story/saga.js, trust)
  ['Vy (băng ghi)','Họ đưa tôi về phía','sad'],['Vy','Đọc thử: ai còn','calm'],['Cắt','Vy? ...Cô đang','startled'],['Vy','Cắt? ...Tôi phải đọc','fear'],['Nhạn','Lúc em giao chị','cold'],['Nhạn','Em từng tin một','sad'],
  ['Cắt','Trên máy kẹp','cold'],['Cắt','Hôm sơ tán cô','sad'],['Cắt','Lịch ghi một','brisk'],['Cắt','Tờ giấy em tìm','sad'],['Cắt','Ảnh chụp thì','grave'],['Cắt','Nửa cuốn sổ thôi','grave'],['Vy','Khoan. Nghe tôi','startled'],
  ['Vy','Đây là Vy. Ai còn trong','urgent'],['Khôi','Lôi cô ta ra','cold'],['Đài Hoàn Cầu','Ai còn ở trong','calm'],['Vy','Tôi xin đọc là','sad'],
  ['Vy','Họ trói tôi ở tầng','grave'],['Vy','Cởi dây đi','grave'],['Cắt','Đi được không','sad'],['Vy','Chưa ai đứng nghe lâu thế nên','grave'],['Vy','Tôi định đọc','soft'],
  ['Vy','Anh bắn em tôi','grave'],['Vy','Tôi đã dặn anh cẩn','grave'],['Vy','Tôi xin anh đừng','grave'],['Vy','Anh bỏ Lâm','grave'],['Vy','Hôm đó họ bảo','grave'],['Vy','Tên đầu tiên','grave'],['Vy','Cả nước đang nghe. Không','grave'],
  ['Vy','Nhìn xuống kìa. Đèn','calm'],['Cắt','Cô đọc cả tên','sad'],['Vy','Tôi chỉ đọc thôi','grave'],['Vy','Anh về trước đi','grave'],['Vy','Anh đi chuyến trước','grave'],
  // Written anew in the second round, by chapter
  ['Cắt','Tổ tôi có lệ','soft'],['Cắt','Có mấy phát súng','soft'],['Vy','Xe thùng chạy mất rồi','soft'],['Vy','Lúc ta giữ xe thùng','grave'],['Vy','Ông bà tưởng có khí','grave'],
  ['Cắt','Đêm lụt, bốn mươi người lính','sad'],
  ['Vy','Cắt! Sáu người không','startled'],['Vy','Ông cụ đếm hai lần. Sáu','sad'],['Ông cụ lái đò','Chúng đến đúng từng nhà','sad'],['Kền','Không được. Vợ','sad'],['Kền','Còn ai sai tôi','weak'],['Vy','Hà, người cãi','glad'],
  ['Vy','Anh có đọc trước','soft'],['Cắt','Không. Tôi không hỏi','sad'],['Cắt','Kẹp ở trang cuối','sad'],['Cắt','Dưới tờ báo cáo là','sad'],['Vy','Nó nói ở lại thì','soft'],
  ['Cắt','Hôm nay cô không hát','soft'],['Cắt','Nhớ giúp tôi người','sad'],['Bác ghi sổ','Cầm giúp tôi','soft'],['Vy','Ca nô chở','sad'],['Cắt','Ca nô chở','sad'],['Kỹ sư điện','Chưa. Anh nói','sad'],['Kỹ sư sóng','Chưa. Ngày trước','sad'],['Vy','Còn cô kỹ sư sóng','sad'],
  ['Cắt','Tám năm ngồi cạnh','sad'],['Cắt','Anh ấy dạy tôi thở','sad'],['Hà','Các anh là người bắn','cold'],['Cắt','Viên trúng','sad'],['Vy','Khôi bảo anh cứ','startled'],['Cắt','Để tôi không ở chỗ','urgent'],['Vy','Chưa. Tôi đang đọc nốt','startled'],['Vy','Sắp sáng rồi. Lại','sad'],['Cắt','Bác tài quay lại','sad'],
  ['Hà','Còn chuyện Lâm','cold'],['Cắt','Lâm mà còn thì','sad'],['Người trên xe','...Đếm lại đi','weak'],['Cắt','Cạnh máy là tờ','sad'],['Cắt','Tôi chạy tiếp để giữ','grave'],
  ['Cắt','Tờ báo cáo, vạch phấn','sad'],['Kỹ sư điện','Sáng cả thành phố','glad'],['Kỹ sư sóng','Điện chạy rồi','glad'],['Kỹ sư sóng','Cháy tủ','urgent'],['Cắt','Trạm bắc? Trả lời','startled'],['Nhạn','Em đi tìm tờ','sad'],['Cắt','Lính Khôi bắn em ấy','sad'],
  ['Khôi','Điện chỉ đủ','weak'],['Cắt','Sao thầy tắt','soft'],['Vy','Trên bờ thêm một','grave'],['Vy','Đừng vào. Chúng dí','grave'],['Vy','Quanh đảo có ba còi báo lụt. Quay','grave'],['Vy','Có chốt chặn đường','grave'],['Vy','Nếu tôi mất sóng...','grave'],['Cắt','Tôi còn mỗi nửa','sad'],['Cắt','Chuyện tờ tin là','soft'],['Em trai Vy','Anh... một anh bạn','sad'],['Em trai Vy','Anh Cắt, chúng tra','sad'],['Em trai Vy','...Chúng bắn anh','sad'],['Cắt','Đi một mình. Đỡ','sad'],
  ['Cắt','...May mà','sad'],['Vy','Họ trói tôi','grave'],['Vy','Hôm ở Venice tôi','glad'],['Cắt','Tôi thì chỉ thấy','soft'],['Cắt','Cô ấy giữ cầu dao','sad'],['Khôi','Vợ con bốn mươi','weak'],['Khôi','Trang cuối cuốn sổ','cold'],['Cắt','Chuyến này, tôi','sad'],['Cắt','Nói chậm thôi, thầy','soft'],['Cô gái','Bố tôi vẽ','sad'],['Vy','Chưa. Đi thôi','sad'],['Lâm','Vậy lên thuyền','glad'],
  // Chapter 1
  ['Giọng trên sóng','Có ai nghe không? Tám','startled'],['Cắt','Ai đấy? Sao','startled'],['Giọng trên sóng','Sau lưng anh có','urgent'],['Giọng trên sóng','Hai ngày nay tôi mở','sad'],['Cắt','...Tôi là Cắt','calm'],['Vy','Tôi tên Vy','soft'],['Vy','Sáng hôm đó Lâm','soft'],['Vy','Đọc xong tôi không','soft'],['Vy','Hai gạch?','soft'],['Vy','Câu cuối luôn là','soft'],
  ['Vy','Có người gọi cầu cứu','startled'],['Lâm','...số đo là giả','fear'],['Vy','Đó là bằng chứng đầu tiên','sad'],['Cắt','Ngày đầu ra phố','soft'],['Vy','Hôm sơ tán có','soft'],
  // Lâm lost, or alive
  ['Lâm','Tôi... vẫn đi được','weak'],['Lâm','Suỵt!','fear'],['Lâm','Sáng nay tôi không','fear'],['Lâm','Cổng kênh, chạy','fear'],['Lâm','Chúng tới kìa','fear'],['Lâm','Kẹt cứng','fear'],['Lâm','Lỡ chúng bắt','fear'],['Lâm','Chúng chỉ hỏi','fear'],['Lâm','Sơ đồ này','soft'],['Lâm','Tờ tin đó','sad'],['Lâm','Chỗ giấu tôi','soft'],['Cắt','Chưa. Đi đã','brisk'],['Vy','Cắt, anh bắn trúng Lâm','startled'],['Lâm','Cuốn sổ... khu','weak'],['Lâm','Sáu giờ... anh gọi','weak'],
  ['Vy','Lâm? ...Lâm!','startled'],['Vy','Là đạn của anh','grave'],['Vy','Là đạn của tổ','grave'],['Cắt','Trong túi anh ấy','sad'],['Vy','Chúng đang vây anh. Ra','grave'],['Vy','Ra lại cây cầu','grave'],['Vy','Chúng bịt đầu cầu rồi. Phá','grave'],
  ['Cắt','Tôi ra rồi','sad'],['Cắt','Cả tổ ra rồi','sad'],['Vy','Một mình','grave'],['Vy','Không có Lâm.','grave'],['Vy','Đường tới chỗ cuốn','grave'],['Vy','Tôi tự lái','soft'],['Vy','Chúng chặn xe, bắt lại','sad'],
  ['Vy','Sáu giờ sáng rồi','grave'],['Vy','Không ai gọi','grave'],['Vy','Chúng bắt lại Lâm','sad'],['Lâm','Anh Cắt uống','soft'],['Lâm','Chúng cần tôi','fear'],['Vy','Nó không bắt máy','sad'],
  ['Ông cụ lái đò','Năm, sáu. Tôi','glad'],['Vy','Bom tắt rồi','glad'],['Vy','Kìa, sau cổng','startled'],['Người lái thuyền','Bạn anh còn sống','glad'],['Vy','Nó chìm rồi','sad'],['Cắt','Lâm thì tôi không','sad'],
  // The brother
  ['Giọng lính','Đội tìm kiếm đây','calm'],['Giọng lính','Đứng yên!','startled'],['Giọng lính','Chị Vy','soft'],['Giọng lính','Ngừng bắn','urgent'],['Vy','Út? Là em','startled'],['Vy','Khoan. Cho tôi nghe','startled'],
  ['Vy','Khoan! Cắt, đừng','cry'],['Vy','Em nói em gác kho','soft'],['Vy','Không cần gửi','soft'],['Vy','Nằm yên nhé','soft'],['Vy','Bài thằng Út','soft'],['Vy','...Bài thằng Út','soft'],['Vy','Hôm cả thành phố đi','soft'],['Vy','Sáu giờ sáng mai, anh','soft'],['Vy','Chúng cởi trói','soft'],['Cắt','Vy, trả lời tôi','sad'],['Em trai Vy','Đội tìm kiếm đây!','urgent'],['Em trai Vy','Cửa tôi mở rồi, anh đi','soft'],
  ['Em trai Vy','Gác kho thì','soft'],['Vy','Mái dột thì','soft'],
  ['Vy','Bọn dưới lên. Hai','grave'],['Vy','Dưới này sạch.','grave'],['Vy','Dưới sạch.','grave'],['Vy','Trên đền có một toán. Mạnh','grave'],['Vy','Thêm một tốp,','grave'],['Vy','Bọn trong vườn ra. Hai','grave'],
  ['Vy','Ngoài cổng có một toán. Mạnh','grave'],['Vy','Trong vườn sạch.','grave'],['Cắt','Trong áo cậu ấy','sad'],['Vy','Cứu họ đi','grave'],
  ['Vy','Vì mấy người trên','grave'],['Vy','Phong bì tiền','grave'],['Cắt','Tôi giữ.','sad'],['Vy','...Không có ai báo','grave'],['Vy','Giá sáu người trên','sad'],
  // The island
  ['Bác ghi sổ','Ra hết đi','urgent'],['Bác ghi sổ','Bút chì của tôi','glad'],['Người đánh cá','Bom!','startled'],['Người đánh cá','Ra được hết','sad'],['Cắt','Tôi còn cầm','sad'],
  ['Vy','Còn kỹ sư','sad'],['Cắt','Không kịp rồi','urgent'],
  // The castle
  ['Vy','Vậy người trong quan','startled'],['Cắt','...Thầy Khôi','startled'],['Lâm','Cắt? Đừng','fear'],['Lâm','Nhanh lên... trên','fear'],
  ['Hà','Anh là người bắn','cold'],['Hà','Thôi, cởi nhanh','fear'],['Cắt','Lâm! ...Viên','startled'],['Cắt','Hà! Cô chạy','startled'],['Lâm','Tôi thấy trước','weak'],['Lâm','Vậy đưa máy','weak'],['Hà','Tôi chỉ muốn tránh','weak'],
  ['Hà','Lâm viết ba','weak'],['Cắt','Gần sáu giờ','sad'],['Cắt','Nằm yên','sad'],['Lâm','Đi đi...','weak'],['Hà','Đi đi. Tôi','weak'],['Lâm','Vy à... sáu','weak'],['Hà','Số lẻ thứ ba...','weak'],['Lâm','Ăn sáng... chưa','weak'],['Hà','Là...','weak'],
  ['Cắt','Khôi trúng đạn','startled'],['Vy','...Tôi chưa kịp','grave'],['Vy','Là bốn','grave'],['Cắt','Tôi bỏ người','sad'],['Cắt','Tôi đã để một','sad'],['Lâm','Anh vừa để','weak'],['Hà','Anh để ông ta','weak'],['Lâm','Tôi lên thuyền','weak'],['Hà','Tôi lên thuyền','weak'],
  ['Vy','Cắt, nếu tôi','startled'],['Cắt','Vy, ra khỏi','urgent'],['Vy','Tôi khóa cửa','brisk'],['Cắt','Ra bằng lối','urgent'],
  // The way to the studio
  ['Cắt','Vy, tôi xuống núi','startled'],['Cắt','Hà nghe được sóng','sad'],['Cắt','Ba giờ chiều','sad'],['Cắt','Chắc còn bốn','sad'],['Cắt','Bảy người trốn lại','sad'],['Cắt','Cửa sau!','urgent'],
  ['Người trên xe','Bốn. Lúc lên','sad'],['Cắt','Vy, tôi vẫn nói','sad'],['Cắt','Xin lỗi... Vy','sad'],['Cắt','Đừng nhìn gương','sad'],
  ['Vy (băng ghi)','...anh Cắt, họ','startled'],['Vy (băng ghi)','Thử máy','glad'],['Vy (băng ghi)','Cắt, họ phá','startled'],['Vy (băng ghi)','...Cắt, nếu','sad'],['Vy (băng ghi)','Cắt, họ đưa','startled'],
  ['Cắt','Hết rồi. Nó','sad'],['Cắt','Muộn rồi. Chúng','sad'],['Cắt','Cô ấy đâu','cold'],['Khôi','Cậu bắn tôi đau','weak'],
  // The night
  ['Cắt','Vy? ...Đúng','startled'],['Kỹ sư điện','Cháy tủ','urgent'],['Kỹ sư Hà','Cháy tủ','urgent'],['Cắt','Trạm bắc tắt','sad'],['Cắt','Ba giây rưỡi','sad'],
  ['Kỹ sư Hà','3,2 giây','glad'],['Người mẹ','Đèn sáng rồi','glad'],['Cắt','Lâm chết vì tôi rồi','sad'],['Vy','Cắt, đừng! Không có','startled'],['Vy','Cắt... ông','startled'],

  // The doors
  ['Lính Khôi','Cửa có vạch','calm'],['Cắt','Vòng phấn đó','sad'],['Cắt','Đừng mở. Đừng','soft'],['Cắt','Cửa số hai mươi','sad'],['Cắt','Vạch này tôi','sad'],['Người trên xe','Xe tới tận','sad'],['Khôi','Danh sách của cậu','cold'],
  ['Người trong nhà','Vào mau. Nãy','fear'],['Người trong nhà','Ai khoanh','cold'],['Người trong nhà','Tôi đoán vậy','soft'],['Ông cụ trong nhà','Hôm sơ tán anh','sad'],['Ông cụ trong nhà','Khuya rồi','soft'],['Ông cụ trong nhà','Đón được thì','soft'],
  ['Cắt','Hôm đó ông đừng','soft'],['Cắt','Tôi khoanh.','sad'],['Cắt','Đi đón một','soft'],['Cắt','Lúc nãy tôi xóa','sad'],['Cắt','Tôi từng khoanh','sad'],['Cắt','Lần này tôi gõ','soft'],
  ['Vy','Hôm đó tôi ngồi','soft'],['Cắt','Tôi có nghe','soft'],['Vy','Chưa ai đứng','soft'],['Cắt','Cửa nào có vòng','soft'],['Cắt','Bom đấy','urgent'],
  ['Cắt','Bốn mươi cái mũ','sad'],['Cắt','Danh sách đêm lụt','sad'],['Cắt','Tờ lệnh gốc','cold'],['Cắt','Sổ gửi tiền','sad'],['Bác ghi sổ','Đêm lụt tôi','sad'],['Khôi','Nhạn chờ cậu','weak'],['Khôi','Vạc bắn trượt vì','weak'],['Khôi','Đại tá mà đuổi','weak'],['Khôi','Vì tôi dạy các','weak'],['Cắt','Giờ tôi hỏi','grave'],['Cắt','Còn tờ báo cáo','grave'],['Vy','Trang cuối còn trong áo Khôi','sad'],
  // Headquarters
  ['Cắt','...Để tôi tự tìm','sad'],['Người trên xe','Bấm còi','urgent'],['Vy','Tôi lên tới rồi. Còn','startled'],['Khôi','Đêm nay tôi tắt đèn thành phố. Tối','cold'],['Cắt','Hôm đó tôi cũng ký','sad'],['Khôi','Đêm lụt, bốn mươi lính của tôi','soft'],['Cắt','Sao hồi đó thầy','soft'],['Khôi','Có ai hỏi đâu','soft'],['Khôi','Tôi dạy cậu gõ cửa','cold'],['Cắt','Bốn mươi người. Thầy','soft'],['Vy','Ông ta sẽ khai cả tên','soft'],['Cắt','Không ai nổ súng thật','calm'],['Cắt','Sáng đó Lâm chưa','sad'],['Khôi','Tôi hứa trả Vy','cold'],['Lâm','Cuốn giả đây','weak'],['Vy','Cắt, đừng! Ông','startled'],['Cắt','Còn người đây, mà','sad'],['Vy','Chỉ có người mình','sad'],['Vy','Người ra lệnh chết','sad'],['Vy','Ngoài kia tưởng có','grave'],['Cắt','Mà ngoài kia tưởng','sad'],['Lính Hoàn Cầu','Hắn đây rồi','urgent'],['Em trai Vy','Chị! Em tập mãi','glad'],['Bác ghi sổ','Đêm lụt tôi ghi','soft'],
  ['Cắt','Không ai cãi nhau','sad'],['Cắt','Lâm, Hà. Khóa','sad'],
  // The tower
  ['Vy','Anh đưa họ sổ thật','sad'],['Vy','Trên camera anh trông','glad'],['Cắt','Vy...','sad'],['Vy','Xong việc đã','grave'],['Cắt','Lùi lại! Nằm','urgent'],['Vy','Cột phát gãy','sad'],
  ['Cắt','Hà giữ cầu dao','sad'],['Vy','...Vậy thì còn','sad'],['Khôi','Viên đạn của cậu','weak'],['Khôi','Cậu vẫn nhìn','weak'],['Khôi','Tòa à','weak'],['Khôi','Đưa máy cho tôi','weak'],['Khôi','Tôi là đại tá','weak'],
  ['Cắt','Cái này là','cold'],['Cắt','Lâm chết vì tôi. Mọi','cold'],['Vy','Cả nước đang','glad'],['Vy','Kênh nào cũng','glad'],['Vy','Cả nước nghe được','sad'],['Vy','Giấy tờ có đủ','sad'],['Vy','Sóng yếu','sad'],['Vy','Một ngọn. Hai ngọn','glad'],['Vy','Họ về rồi','glad'],
  ['Vy','Tôi giữ trang cuối','sad'],['Vy','Không có ngọn đèn','sad'],['Em trai Vy','Chị! Em','glad'],['Vy','Cứ sai đi','glad'],['Vy','Nghe không? Sai','startled'],['Cắt','Sai một nốt','sad'],['Vy','Nó toàn sai','grave'],
  ['Cắt','Phong bì lợp','sad'],['Lâm','Hôm nay tôi gọi','glad'],['Lâm','Vậy về đi','glad'],['Vy','Qua sáu giờ','sad'],['Cắt','...Ăn sáng chưa','sad'],['Cắt','Số đo hôm nay','sad'],['Vy','Chưa. Về thôi','sad'],['Hà','Đúng đến số lẻ','calm'],
  // The old squad
  ['Cắt','Tổ tôi còn thiếu','sad'],['Vy','Vậy tôi để đèn','soft'],['Cắt','...Kền','startled'],['Kền','Khoan... để','weak'],['Kền','...Chúng bảo chở','weak'],['Kền','Thế thì tôi không','weak'],['Kền','Tôi đi tìm mấy','weak'],['Kền','Đừng bắt tôi','grave'],['Cắt','Người của tổ tôi','sad'],['Cắt','Sáu người dân anh','sad'],['Cắt','Anh ấy chưa hỏi','sad'],['Cắt','Tôi gỡ bom kịp','soft'],['Cắt','Tôi không gỡ kịp','sad'],
  ['Kền','Cậu tránh ra','cold'],['Cắt','Trong áo anh ấy còn nửa','sad'],['Cắt','Nửa to','sad'],['Kền','Cắt! Tôi gửi','glad'],
  ['Cắt','Vạc. Trên tường','grave'],['Cắt','Một tay súng mà','sad'],['Người lái thuyền','Để tôi dìu','calm'],['Vạc','Tám năm ngồi','weak'],['Vạc','Lệnh. Tôi','weak'],['Vạc','...Tại sao','startled'],['Cắt','Vạc, kênh cũ','soft'],['Cắt','Vạc nằm dưới','sad'],['Cắt','Sổ của anh ấy','sad'],['Cắt','Cả cuốn chỉ có','sad'],['Cắt','"Ba mươi mét','sad'],['Cắt','Đêm chặn xe','sad'],['Cắt','Đúng.','grave'],['Cắt','Trang cuối không','sad'],
  ['Cắt','Đêm lụt năm ngoái','sad'],['Cắt','Em biết thầy còn','sad'],['Cắt','Còn thiếu Nhạn','sad'],['Cắt','Còn trang cũ này','startled'],['Cắt','...Nhạn','startled'],['Nhạn','"Đừng bỏ ai','cold'],['Nhạn','Chị ấy ở chỗ','weak'],['Nhạn','Em dắt chị ấy','cold'],['Nhạn','...Đèn không tự','weak'],['Cắt','Đèn tắt, anh','sad'],['Nhạn','Chín ngày. Giờ','weak'],
  ['Cắt','...Em có lạnh','soft'],['Nhạn','Ai chẳng nói','weak'],['Cắt','Em ấy để lại','sad'],
  ['Nhạn','Em ở dưới bến','glad'],['Cắt','Khoan. Để anh','soft'],['Vy','Đèn trên này','soft'],['Cắt','Để đó. Còn','sad'],
  // The film
  ['Phát thanh viên','Đây là bản tin khẩn','calm'],['Phát thanh viên','Đừng mang theo','soft'],['Cắt','Thầy mất rồi','sad'],['Cắt','Tôi đắp áo lên','sad'],['Cắt','Sáu người trên sà lan để','sad'],['Cắt','Đảo im rồi','sad'],['Cắt','Cuộn băng của Vy không','sad'],['Cắt','Sáu giờ sáng mai máy','sad'],['Cắt','Suốt đường xuống núi','sad'],
  ['Cắt','Tôi đã đặt máy gọi','sad'],['Cắt','Tôi đã đặt bảng số','sad'],['Cắt','Nắm cơm của bà mẹ','soft'],['Cắt','Ba người không kịp','sad'],['Cắt','Kỹ sư Hà giữ','sad'],['Cắt','Trong túi tôi có phong bì','sad']
]

// Said otherwise than written, where the rules (spoken.mjs) do not do: [who,
// the beginning, as said]. `[thở dài]` and `[cười]` are the generator's own
// cues: hardly ever, and never for one who is dying. A `|` is a breath.
export const SAID = [
  ['Vy','Sáu giờ sáng rồi','[thở dài] Sáu giờ sáng rồi.'],
  ['Vy','Qua sáu giờ rồi','[thở dài] Qua sáu giờ rồi.'],
  ['Vy','Trên camera anh trông','[cười] Tôi cứ nghĩ, giọng anh già hơn thế này.'],
  // Cut short in the middle of a word: said to the end, and cut (`cut`, below).
  ['Vy','Khoan! Cắt, đừng! Nó','Khoan! Cắt, đừng! Nó là em tôi! Nó mới có mười chín!']
]
// [who, the beginning, how much is taken off the end, in seconds]
export const CUT = [['Vy','Khoan! Cắt, đừng! Nó',.3],['Vy','Khoan. Nghe tôi một câu',.1],['Vy','Đây là Vy. Ai còn trong nhà',.2]]

// Who stands there as he speaks, and is not heard by radio: [chapter or 0 for
// any, who, and, where not always, (beat, text) => whether]. Cắt is always there.
const held = b => b.kind === 'use' || b.kind === 'talk'
export const THERE = [
  [0,'Cắt'],[7,'Người trên xe'],[1,'Người mẹ'],
  [2,'Lâm',b => b.when?.route !== 'river'],[3,'Ông cụ lái đò'],[3,'Người lái thuyền'],[3,'Kền'],[6,'Vạc',b => ['down','wait'].includes(b.rival)],[6,'Người lái thuyền'],[8,'Nhạn'],[8,'Giọng con gái'],[8,'Người trong nhà'],[8,'Ông cụ trong nhà'],
  [4,'Giọng lính'],[4,'Em trai Vy',(b,t) => !/^Cửa tôi mở rồi, nhưng/.test(t)],
  [5,'Người lái thuyền'],[5,'Người đánh cá'],[5,'Bác ghi sổ'],[5,'Kỹ sư Hà'],[5,'Kỹ sư sóng'],[5,'Kỹ sư điện'],
  [6,'Lâm',(b,t) => !/^(Vy à|Ăn sáng\.|Tôi lên)/.test(t)],[6,'Hà',(b,t) => !/^(Số lẻ|Là|Tôi lên)/.test(t)],[6,'Khôi',held],[6,'Giọng lạ'],
  [8,'Khôi',b => b.scene === 'khoi'],[8,'Vy',b => b.scene === 'khoi' && !b.riddle],[9,'Em trai Vy',b => b.kind === 'go'],[9,'Người lái thuyền',b => b.kind === 'go'],[9,'Người trên xe',(b,t) => /^Anh kéo chúng tôi/.test(t)],
  [10,'Khôi',(b,t) => b.kind === 'boss' || b.kind === 'talk' && !/^Lôi cô ta/.test(t)],[10,'Vy',(b,t,k,late) => late],[10,'Em trai Vy',b => b.place === 'met'],
  ...['Người đàn ông','Người mẹ','Người phụ nữ','Cô gái','Ông cụ'].map(who => [10,who]),[10,'Người lái thuyền',(b,t) => /^Nhà em gái/.test(t)]
]

const starts = (list, who, text) => list.find(([w,at]) => w === who && text.startsWith(at))
export const sayingOf = (who, text) => starts(SAID,who,text)?.[2] ?? null
export const cutOf = (who, text) => starts(CUT,who,text)?.[2] ?? null
// `b`: the beat it belongs to; `part`: which list of the beat's it is in.
export function moodOf(who, text, b = {}, part = 'lines') {
  const set = starts(MOOD,who,text)
  if (set) return set[2]
  // At the end of a chapter (src/soldier/story/coda.js).
  if (b.coda) return b.warm ? 'soft' : 'sad'
  const person = personOf(who), when = b.when ?? {}
  if (person === 'Khôi' || person === 'Đài Hoàn Cầu') return person === 'Khôi' ? 'cold' : 'calm'
  const loss = b.kind === 'talk' && (/^lam-/.test(b.loud ?? '') || when.brother === 'dead' || when.lam === 'dead' || when.ha === 'dead' || typeof when.fallen === 'string' || when.folk === 'lost')
  const thick = ['fight','chase','boss','hold'].includes(b.kind) || !!b.force || !!b.limit || !!b.timed || ['fail','wake','hurt','early'].includes(part)
  const cry = /!/.test(text)
  if (person === 'Vy' && !cry && (when.brother === 'dead' || /^lam-/.test(b.loud ?? ''))) return 'grave'
  if (loss) return cry ? 'brisk' : 'sad'
  return thick && cry ? 'urgent' : thick && b.kind !== 'solve' || cry ? 'brisk' : 'calm'
}
export function thereOf(chapter, who, text, b = {}, k = 0, late = false) {
  // The film says so itself.
  if (b.there) return true
  return THERE.some(([c,w,is]) => (!c || c === chapter) && w === who && (!is || is(b,text,k,late)))
}
