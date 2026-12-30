"""The opening film's cue sheet, as data for mix.py. Every time hangs on a shot: '4+2.2' is 2.2 s into shot 4, '4-.8' so
long before it (heard before it is seen), '4$-.5' before its end. A moved cut is one number in SHOTS.
Loud: `lufs` for what lasts, `peak` (dB under full) for what strikes once. `far` 0 at the ear, 1 streets away; `side` -1 left to 1 right."""
SHOTS = [  # name, seconds, what is seen
    ('1',7.,'Sân thượng, rạng sáng: thầy và học trò'), ('2',4.,'Kền bẻ bánh'), ('3',3.,'Vạc, dải lụa đỏ'), ('4',5.,'Thầy sửa mũ cho học trò'), ('5',6.,'Đưa tiễn, mưa, ngọn nến'),
    ('6',7.,'Thành phố buổi sáng (4+3)'), ('7',4.5,'Vy trước micro'), ('8',4.5,'Lâm nghe điện thoại'), ('9',2.,'Con số bảy đang được viết'), ('10',3.,'Vy cười'), ('11',4.,'Tin khẩn'),
    ('12a',5.,'Sơ tán, toàn cảnh'), ('12b',6.,'Sơ tán, sát mặt đường'), ('12c',2.5,'Món đồ chơi bỏ lại'), ('13',4.,'Những hàng xe'), ('14',6.,'Thành phố trống (3x2)'),
    ('15a',6.,'Gõ cửa số 27'), ('15b',4.5,'Lắng nghe'), ('16a',4.,'Trong xe'), ('16b',5.,'Phục kích'), ('16c',3.5,'Màn đen'), ('17',5.,'Tên phim'), ('18',4.,'Tỉnh dậy')]
TAIL = .8                       # after the last shot, for what still sounds
VOICE, UNDER, BEDS = -16., 12., 5.   # voices in LUFS; music at least so far below a word; noises give way so much
SOONER, FALL, STAYS, RISE = .10, .20, .25, .8   # music is down this long before a word, goes down and comes back in these
APART = 2.                      # dB more for music and noises where nobody speaks: the ear hears some 15 % more (asked for by the user)
WHOLE, MOST, TOP = -16., 1., -1.5    # the film in LUFS, but never raised more than MOST dB; its true peak

# file: out/voice/<file>.flac, .wav or .mp3; `meanwhile`: an older one that stands in until it is made; `slot`: as long as it may be, the tool says when it is longer. how: near (he who tells), booth, room, phone, horns (loudspeakers of a city), dark. `alone`: where it goes in a cut without its shot.
VOICES = [
    dict(at='1+1.2',file='01-san',how='near',text='Chim Cắt là tên tổ chúng tôi. Một ông thầy, mấy đứa học trò.'),
    dict(at='3+.7',file='02-san',how='near',text='Việc của tổ là đưa người ta về nhà.'),
    dict(at='5+1.2',file='03-tang',how='near',text='Thầy mất rồi. Bài học thì còn.'),
    dict(at='7+.55',file='07-chao',how='booth',slot=2.5,text='Sáu giờ sáng. Đây là Vy, chào cả thành phố.'),
    # Her name is said here for the first time: it comes after the cut to him, and from 8+.6 to 8+2.4 nothing strikes and no music is heard.
    dict(at='8-1.2',file='06b-lam',meanwhile='06-thu',slot=2.8,how='phone',then=('8+0','room'),text='Số đo hôm nay đây… Ăn sáng chưa, Vy?'),
    dict(at='10+.35',file='07-thu',how='booth',slot=1.75,alone=('8+2.1','phone'),text='Chưa. Để tôi đọc tin xong đã.'),
    dict(at='11+.5',file='08-tin',how='booth',slot=3.35,text='Đây là bản tin khẩn. Khí độc đã lan ra toàn thành phố.'),
    dict(at='12a+2.1',file='09-tin',how='horns',slot=2.7,text='Tám triệu người phải rời đi trước khi trời tối.'),
    dict(at='12b+1.7',file='10-vang',how='horns',slot=2.5,text='Đừng mang theo đồ nặng. Đừng quay lại.'),
    dict(at='12c+1.6',file='11-cong',how='horns',lufs=-17.,text='Sau bảy mươi hai giờ không còn ai ở lại, thành phố sẽ được giao cho Tập đoàn Hoàn Cầu trông giữ.'),
    dict(at='14$-2.0',file='12-cua',how='near',alone=('15a-1.2','near'),text='Họ thuê tôi đi sau cùng. Gõ từng cánh cửa, xem còn ai không.'),
    dict(at='16a+.9',file='13-don',how='near',text='Rồi tới lượt chiếc xe đón tôi.'),
    dict(at='17+1.7',file='14-toi',how='dark',alone=('16b+1.2','dark'),text='Không để ai ở lại. Kể cả người của mình.')]

# `alone`: what is otherwise when the shot of `on` is not in the cut.
# `turn`: the second of the recording where it turns; `on`: the place in the picture that turn falls on. From `at` to `to` it is heard.
MUSIC = [
    dict(piece='in-this-moment',at='1+4.8',to='5+0',on='4+2.2',turn=13.40,alone=dict(on='1+4.9',turn=2.70),lufs=-21.5,fade=(.05,0),ring=1.4,what='vào khi họ cười, sau câu đầu; dày lên đúng lúc mũ nằm ngay; đứt ở nhát cắt sang mưa'),
    dict(piece='she-moved-mountains',at='5+3.5',to='6+6.4',on='5+3.55',turn=12.40,lufs=-19.,fade=(.02,2.6),what='dàn dây vào sau chữ "còn", tan dần trong tiếng phố sáng'),
    dict(piece='in-this-moment',at='9-.5',to='11-.05',on='10+2.15',turn=17.94,lufs=-25.,fade=(.10,.04),what='đàn trở lại khi con số bảy được viết, nốt mạnh rơi vào nụ cười; tiếng rơ-le cắt ngang giữa câu nhạc'),
    dict(piece='uprising',at='11+.1',to='12c+0',on='12a+0',turn=126.97,alone=dict(at='12b-2.0',on='12b+0'),lufs=-13.5,fade=(.8,0),ring=2.0,what='nín thở dưới bản tin, bung ra đúng nhát cắt sang sơ tán; nhịp 1 giây trùng cả ba nhát cắt; ngắt ở món đồ chơi'),
    dict(piece='time-and-space',at='14-.04',to='15a+1.3',on='14+0',turn=9.00,lufs=-23.,fade=(.01,1.6),what='một tiếng ngân duy nhất cho thành phố trống, tắt trước cú gõ cửa'),
    dict(piece='intervention',at='16a+.1',to='16b$-1.05',on='16a+.5',turn=2.70,lufs=-28.,fade=(.4,.10),swell=[(0,-3),(4,0),(8,3)],what='đàn dây trầm rất nhỏ, lớn dần, rồi mất hẳn trước phát súng'),
    dict(piece='she-moved-mountains',at='17+.12',to='18+3.2',on='17+.15',turn=212.52,lufs=-15.5,fade=(.01,2.4),what='tên phim bật ra từ im lặng; tan khi mở mắt')]

# `is_`: noi (a place) or tieng (a thing done). `of`: a file of sounds/, or 'made:' and its name in noises.py. `swell`: [(second, dB)].
NOISES = [
    # 1-4 the roof at dawn: warm, near, awake
    dict(at='1+0',to='5+0',is_='noi',of='wind-roof',lufs=-37.,fade=(1.4,.05),what='gió nhẹ trên sân thượng'),
    dict(at='1+0',to='5+0',is_='noi',of='city-far',lufs=-41.,fade=(2.,.05),lo=70,hi=1400,what='thành phố chưa thức, xa bên dưới'),
    dict(at='1+.2',to='4+3',is_='noi',of='bird',lufs=-45.,fade=(.5,1.),lo=1500,far=.5,side=.6,in_='roof',what='một con chim, bên phải'),
    dict(at='1+.5',is_='tieng',of='made:cup',peak=-25.,side=.15,far=.12,in_='roof',what='cốc đặt xuống thùng gỗ'),
    dict(at='1+4.55',is_='tieng',of='laugh',peak=-20.,side=-.05,far=.28,in_='roof',what='họ cười'),
    dict(at='1+0',to='3+0',is_='tieng',of='made:ribbon',lufs=-46.,side=.5,far=.3,what='dải lụa trong gió, còn xa'),
    dict(at='2+.75',is_='tieng',of='made:crust',peak=-15.,side=-.05,far=.02,what='vỏ bánh vỡ, sát tai'),
    dict(at='2+2.1',is_='tieng',of='made:crust long=.5',peak=-20.,side=.1,far=.02,what='miếng thứ hai'),
    dict(at='2+3.1',is_='tieng',of='cloth2',peak=-29.,side=.2,far=.05,what='tay áo khi đưa bánh'),
    dict(at='3-.1',to='4+.4',is_='tieng',of='made:ribbon',lufs=-31.,side=(.35,.1),far=.03,fade=(.1,.5),what='dải lụa đỏ phần phật, gần'),
    dict(at='3+.25',is_='tieng',of='made:strap',peak=-25.,side=-.2,far=.04,what='dây da khẩu súng cọ vai'),
    dict(at='3+2.75',is_='tieng',of='made:strap',from_=.7,peak=-28.,side=-.25,far=.04,what='dây da lần nữa'),
    dict(at='4+1.45',is_='tieng',of='cloth3',peak=-23.,side=-.1,far=0.,what='vải mũ trong tay thầy'),
    dict(at='4+2.14',is_='tieng',of='cloth1',peak=-18.,side=.05,far=0.,hi=5200,what='mũ nằm ngay'),
    # 5 the farewell: the rain is there before it
    dict(at='4$-1.3',to='6+.9',is_='noi',of='rain',lufs=-31.,fade=(1.3,1.1),what='mưa: nghe trước khi thấy, còn vương sang buổi sáng'),
    dict(at='5+0',to='6+.1',is_='tieng',of='rain',from_=5.,rate=.8,lufs=-37.,lo=250,hi=2600,fade=(.1,.3),what='mưa trên vải ô, ngay trên đầu'),
    dict(at='5+.1',to='6-.1',is_='tieng',of='made:flame',lufs=-41.,side=-.1,far=0.,fade=(.2,.1),what='ngọn nến run'),
    # 6 the city wakes
    dict(at='6-.4',to='7+0',is_='noi',of='city-far',from_=8.,lufs=-30.,fade=(1.5,.08),what='phố sáng'),
    dict(at='6+.6',to='7+0',is_='noi',of='traffic',lufs=-31.,side=(-.6,.6),far=.2,in_='street',fade=(1.4,.06),what='xe qua, trái sang phải'),
    dict(at='6+2.6',is_='tieng',of='toot',peak=-25.,side=.5,far=.45,in_='street',what='một tiếng còi ngắn'),
    dict(at='6+4.05',is_='tieng',of='wings',peak=-21.,side=(-.3,.7),far=.1,in_='street',what='bồ câu bay lên ở nhát cắt trong cảnh'),
    dict(at='6+4.6',to='7+0',is_='tieng',of='made:many_feet steps=5',lufs=-34.,far=.2,in_='street',fade=(.4,.05),what='bước chân đi làm'),
    # 7-10 two rooms and a line between them
    dict(at='7-.09',is_='tieng',of='made:relay',peak=-17.,side=.35,far=.03,in_='booth',what='rơ-le: đèn ĐANG PHÁT bật, sớm hơn hình'),
    dict(at='7+0',to='8+0',is_='noi',of='made:hush',lufs=-50.,fade=(.02,.02),what='phòng thu, đột ngột lặng'),
    dict(at='7+.2',is_='tieng',of='made:paper',peak=-27.,side=-.15,far=.02,in_='booth',what='tờ tin lật'),
    dict(at='8-1.34',to='8+0',is_='tieng',of='made:line_hum',lufs=-40.,side=-.35,narrow=1.,lo=350,hi=3300,fade=(.01,.01),what='đường dây mở, trong tai nghe của Vy'),
    dict(at='8+0',to='9+0',is_='noi',of='made:hush',lufs=-49.,fade=(.02,.1),what='phòng của Lâm'),
    dict(at='8+0',to='9+0',is_='noi',of='city-far',from_=3.,lufs=-42.,hi=900,side=.5,fade=(.02,.2),what='phố sau cửa sổ, bên phải'),
    dict(at='8+0',to='9+0',is_='tieng',of='made:line_hum',lufs=-47.,side=-.2,narrow=1.,lo=700,hi=3300,fade=(.01,.1),what='ống nghe rỉ ra tiếng dây'),
    dict(at='8+3.1',is_='tieng',of='made:cup',from_=0.,peak=-26.,side=-.25,far=.03,in_='room',what='chiếc cốc thứ hai được đẩy lên'),
    dict(at='9+.2',is_='tieng',of='pencil-seven',peak=-14.,side=.05,far=0.,what='bút chì: ngang, sổ, hai gạch'),
    dict(at='9+0',to='11+0',is_='noi',of='made:hush',lufs=-50.,fade=(.1,.02),what='phòng lặng'),
    # 10-12 the siren is in the music before anyone says a word of it
    dict(at='10+1.6',to='12a+0',is_='noi',of='made:siren rise=4.5',lufs=-37.,far=.85,side=.35,in_='town',fade=(.8,.05),swell=[(0,-9),(1.4,-3),(5.4,3)],what='còi báo động, rất xa, trước bản tin'),
    dict(at='11-.05',is_='tieng',of='made:relay',peak=-11.,side=.35,far=0.,in_='booth',what='rơ-le: cắt đứt đàn'),
    dict(at='11+0',to='12a+0',is_='noi',of='made:hush',lufs=-46.,fade=(.02,.02),what='phòng thu nín thở'),
    dict(at='11+.3',is_='tieng',of='made:paper',from_=.2,peak=-24.,side=-.1,far=.02,in_='booth',what='tờ giấy run'),
    dict(at='12a+0',to='12c+0',is_='noi',of='made:siren rise=.4',lufs=-30.,far=.55,side=(-.5,.1),in_='town',fade=(.02,.05),what='còi giữa trời'),
    dict(at='12a+0',to='12c+0',is_='noi',of='crowd',lufs=-29.,far=.12,in_='street',fade=(.03,.04),swell=[(0,-3),(5,-2),(5.2,1),(11,1)],what='biển người, không ai gào'),
    dict(at='12a+0',to='12c+0',is_='noi',of='made:cars many=9',lufs=-31.,side=-.45,far=.15,in_='street',fade=(.03,.05),what='xe nổ máy, bên trái'),
    dict(at='12a+0',to='12b+0',is_='tieng',of='made:many_feet steps=16',lufs=-33.,far=.35,in_='street',fade=(.02,.05),what='bước chân, xa'),
    dict(at='12b+0',to='12c+0',is_='tieng',of='made:many_feet steps=10',lufs=-28.,side=.25,far=.05,in_='street',fade=(.02,.04),what='bước chân, sát máy quay'),
    dict(at='12b+0',to='12c+.5',is_='tieng',of='made:wheels',lufs=-29.,side=(.1,.75),far=.05,in_='street',fade=(.05,.4),what='bánh va li trên gạch, đi qua bên phải'),
    dict(at='12b+.6',is_='tieng',of='made:squeak',peak=-28.,side=.1,far=.08,in_='street',what='xe lăn kêu'),
    dict(at='12b+4.3',is_='tieng',of='horn',peak=-22.,side=-.7,far=.3,in_='street',what='còi ô tô, sau câu loa'),
    # 12c all at once small
    dict(at='12c-.0',to='14+0',is_='noi',of='crowd',from_=12.,lufs=-41.,far=.8,in_='town',fade=(.05,1.6),what='đám đông đã đi xa'),
    dict(at='12c+0',to='13+0',is_='noi',of='wind-roof',lufs=-40.,hi=1300,fade=(.05,.1),what='gió sát mặt đường'),
    dict(at='12c+.45',is_='tieng',of='made:duck',peak=-19.,side=-.05,far=.02,in_='street',room=.10,what='món đồ chơi kêu nửa tiếng, một lần'),
    dict(at='13-.7',to='14+.02',is_='noi',of='made:cars many=14',lufs=-27.,far=.15,in_='street',fade=(.7,.03),what='hàng xe, nghe trước khi thấy'),
    dict(at='13+1.5',is_='tieng',of='toot',peak=-27.,side=-.6,far=.6,in_='town',what='còi, xa'),
    dict(at='13+2.6',is_='tieng',of='horn',peak=-28.,side=.7,far=.7,in_='town',what='còi đáp lại, xa hơn'),
    # 14-15 nobody. Each sound alone.
    dict(at='14+0',to='15b+0',is_='noi',of='wind-roof',lufs=-38.,hi=1300,fade=(.03,2.6),swell=[(0,0),(6,-2),(9.6,-14)],what='gió trong phố trống'),
    dict(at='14+.5',to='15a+.8',is_='tieng',of='made:papers',lufs=-37.,far=.15,in_='street',fade=(.1,.4),what='giấy lướt trên đường'),
    dict(at='14+3.05',is_='tieng',of='made:creak',peak=-28.,side=-.6,far=.5,in_='street',what='một cánh cửa bỏ ngỏ, đâu đó'),
    dict(at='15a-1.55',is_='tieng',of='tar1',peak=-24.,side=-.1,far=.05,in_='porch',what='bước chân, trước khi thấy anh'),
    dict(at='15a-.95',is_='tieng',of='tar3',peak=-23.,side=0.,far=.04,in_='porch',what='bước thứ hai'),
    dict(at='15a-.35',is_='tieng',of='tar1',peak=-22.,side=.05,far=.03,rate=.93,in_='porch',what='bước lên bậc cửa'),
    dict(at='15a+1.3',is_='tieng',of='made:strap',peak=-29.,side=0.,far=.03,what='dây súng khi giơ tay'),
    dict(at='15a+2.3',is_='tieng',of='knock1',peak=-8.,side=.15,far=0.,in_='porch',room=.22,what='gõ: một'),
    dict(at='15a+3.1',is_='tieng',of='knock2',peak=-8.,side=.15,far=0.,in_='porch',room=.22,what='gõ: hai'),
    dict(at='15a+3.9',is_='tieng',of='knock3',peak=-7.,side=.15,far=0.,in_='porch',room=.24,what='gõ: ba'),
    dict(at='15a+4.2',to='16a+0',is_='noi',of='made:hush',lufs=-57.,fade=(1.,.01),what='im lặng sau cánh cửa'),
    dict(at='15b+.7',is_='tieng',of='cloth4',peak=-37.,side=.05,far=0.,hi=4000,what='anh ghé tai vào gỗ'),
    dict(at='15b$-.52',is_='tieng',of='made:chalk',peak=-21.,side=.2,far=0.,in_='porch',room=.12,what='một nét phấn ngắn trên gỗ'),
    # 16 the car, the ambush
    dict(at='16a+0',to='16b+0',is_='noi',of='made:idling turns=1500',lufs=-32.,hi=260,in_='car',fade=(.02,.08),what='trong xe: máy, trầm và kín'),
    dict(at='16a+0',to='16b+0',is_='noi',of='made:air lo=60 hi=380',lufs=-31.,in_='car',fade=(.02,.08),what='mặt đường ướt dưới sàn xe'),
    dict(at='16a+2.9',is_='tieng',of='made:strap',from_=.3,peak=-30.,side=.3,far=0.,what='ghế da'),
    dict(at='16b-1.1',is_='tieng',of='made:pull_up',lufs=-31.,side=-.25,far=.3,in_='street',fade=(.3,.3),what='tiếng máy ngoài kia, trước ánh đèn'),
    dict(at='16b+1.4',to='16b$+0',is_='noi',of='made:cars many=3',lufs=-35.,side=-.1,far=.35,in_='street',fade=(.8,.02),what='ba chiếc xe đứng nổ máy sau ánh đèn'),
    dict(at='16b+0',to='16b$+0',is_='noi',of='made:drips each=1.6',lufs=-42.,far=.15,in_='street',fade=(.1,.02),what='nước còn nhỏ giọt'),
    dict(at='16b+.3',to='16b$-1.0',is_='tieng',of='made:boots men=5 pace=1.3',lufs=-31.,side=-.15,far=.25,in_='street',fade=(.5,.05),swell=[(0,-7),(3.7,2)],what='giày trên nhựa ướt, không vội, gần dần rồi dừng'),
    dict(at='16b+.8',is_='tieng',of='made:breath',peak=-29.,side=.1,far=0.,what='hơi thở của chính anh'),
    dict(at='16b$-.03',over=True,is_='tieng',of='made:rifle',long=1.1,peak=0.,side=-.1,far=0.,fade=(0,.75),what='MỘT phát súng, trên nhát cắt sang đen'),
    dict(at='16c+.02',to='17-.35',over=True,is_='tieng',of='made:ringing',lufs=-29.,fade=(.03,.5),swell=[(0,0),(.9,-3),(2.1,-15),(3.1,-34)],what='ù tai, tắt dần'),
    dict(at='16c+2.1',over=True,is_='tieng',of='made:laid_metal',peak=-25.,side=.3,far=.05,in_='street',room=.05,what='kim loại đặt xuống mặt đường, một lần'),
    # 18 the empty street, a wet white morning: what the first chapter begins with. No room.
    dict(at='18+0',to='18$+.6',is_='noi',of='wind-roof',from_=6.,lufs=-39.,hi=1700,far=.15,in_='street',fade=(.9,.6),what='gió sớm trong phố trống'),
    dict(at='18+0',to='18$+.6',is_='noi',of='made:drips each=1.1',lufs=-46.,side=.35,far=.4,in_='street',fade=(.8,.6),what='nước từ mái hiên nhỏ xuống mặt đường'),
    dict(at='18+.5',to='18$+.6',is_='noi',of='bird',from_=9.,lufs=-49.,lo=1500,far=.7,side=-.5,in_='street',fade=(.8,.6),what='một con chim, xa'),
    dict(at='18+.7',is_='tieng',of='made:breath',peak=-20.,side=0.,far=0.,what='hít vào: tỉnh'),
    dict(at='18+1.9',is_='tieng',of='cloth2',peak=-28.,side=.1,far=.02,what='cựa mình trên mặt đường')]

# Where everything else holds its breath: from, to, and how far the noises go down (dB); music goes altogether.
STILL = [('16b$-1.0','16b$+0',-26.)]
