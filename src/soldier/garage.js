// The five rare cars: what each is called and how each drives. All of their
// figures are here; an ordinary car's are in body.js (ORDINARY and MAKES).
//   name    on the dash
//   top     metres a second at most; pull, its push off the line (m/s2)
//   brake   how hard it stops (m/s2)
//   grip    how hard it can corner (m/s2); hold, how soon a slide ends
//   turn    how far its wheels turn, and how soon, beside a sedan's
//   mass    a sedan is 1: who gives way when two meet
//   ram     how much worse it leaves what it runs into
//   armour  how much more it takes, of rounds, blasts and walls alike
//   rev     its gears, stretched over its speed (the engine's note)
export const GARAGE = {
  g:    {name:'Sơn Tướng',top:33,pull:9.5, brake:18,grip:12,  hold:8,  turn:1,   mass:2.3, ram:2,  armour:1.7,rev:.94},
  nine: {name:'Gió Bấc',  top:44,pull:13,  brake:29,grip:18,  hold:12, turn:1.08,mass:.95, ram:1,  armour:1,  rev:.7},
  bull: {name:'Lôi Vũ',   top:50,pull:17,  brake:23,grip:14,  hold:6.5,turn:1,   mass:1,   ram:1,  armour:.85,rev:.62},
  grand:{name:'Đại Phong',top:31,pull:7.5, brake:15,grip:10.5,hold:7,  turn:.78, mass:2.7, ram:1.5,armour:2.5,rev:1},
  saloon:{name:'Tĩnh Vân',top:38,pull:10, brake:19,grip:12.5,hold:10, turn:.9,  mass:2.2, ram:1.3,armour:1.6,rev:.7}
}
export const RARE = Object.keys(GARAGE)
export const nameOf = type => GARAGE[type]?.name ?? ''
