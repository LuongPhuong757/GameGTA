// The names of the same island where the soldier's story is told (src/soldier):
// its own, and none of New York's. The frame and the rows are those of
// manhattan.js. The posts have marks of their own on the maps, chapter by
// chapter, and are not among them.
export const places = [
  ['Sông',3862,-2550,'water',1],
  ['Sông',261,1951,'water',1],
  ['Cửa sông',-5600,-1900,'water',1],
  ['Hồ Thụy Sĩ',4650,-300,'water',3],
  ['Công viên',3000,-341,'park',1],
  ['Khu Venice',-1299,1492,'sight',1],
  ['Khu Kyoto',-589,-912,'sight',1],
  ['Đảo San Hô',-3890,-1575,'sight',1],
  ['Làng Thụy Sĩ',4110,-344,'sight',1],
  ['Tháp Eiffel',-556,1277,'sight',1],
  ['Lâu đài',4490,-300,'sight',2],
  ['Bến du thuyền',62,-1986,'sight',2],
  ['Bãi biển phía tây',-195,-1950,'sight',2]
]

// For the line under the corner map: the place he is in, [name, x, z, kind,
// rank, reach], if he is within `reach` metres of it, and over water the
// nearest. Anywhere else in the city there is no line.
export const around = [
  ...places.filter(p => p[3] === 'water'),
  ['Khu Venice',-1299,1492,'area',1,400],
  ['Khu Kyoto',-589,-912,'area',1,260],
  ['Đảo San Hô',-3890,-1575,'area',1,330],
  ['Làng Thụy Sĩ',4110,-344,'area',1,170],
  ['Lâu đài',4490,-300,'area',1,120],
  ['Tháp Eiffel',-556,1277,'area',1,150],
  ['Bến du thuyền',62,-1986,'area',1,170],
  ['Kho cảng',118,-1922,'area',1,45],
  ['Bãi biển phía tây',-195,-1950,'area',1,130],
  ['Tổng hành dinh',-706,870,'area',1,190],
  ['Chốt A',-20,112,'area',1,60],
  ['Chốt B',-133.5,54,'area',1,60],
  ['Căn cứ C',104,-263,'area',1,80],
  ['Trạm Công Viên',2092,60,'area',1,60]
]

export {ways} from './manhattan.js'
