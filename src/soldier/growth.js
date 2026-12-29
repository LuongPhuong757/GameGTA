// What the soldier is given from chapter to chapter, more each time: health,
// rounds in the first rifle's magazine, and how much of each explosive he can carry. In the
// war for the posts alone, every post taken counts as a chapter.
const GRADES = [
  {health:150,rounds:30,grenade:5,rocket:4,fire:3,smoke:3,flash:3,medkit:3,tnt:3,cover:2},
  {health:165,rounds:33,grenade:5,rocket:4,fire:3,smoke:3,flash:3,medkit:3,tnt:3,cover:2},
  {health:180,rounds:36,grenade:6,rocket:4,fire:3,smoke:3,flash:3,medkit:3,tnt:3,cover:2},
  {health:195,rounds:40,grenade:7,rocket:5,fire:4,smoke:4,flash:4,medkit:3,tnt:3,cover:3},
  {health:210,rounds:43,grenade:7,rocket:5,fire:4,smoke:4,flash:4,medkit:4,tnt:3,cover:3},
  {health:225,rounds:46,grenade:8,rocket:5,fire:4,smoke:4,flash:4,medkit:4,tnt:3,cover:3},
  {health:245,rounds:50,grenade:8,rocket:6,fire:5,smoke:5,flash:5,medkit:4,tnt:3,cover:3},
  {health:260,rounds:53,grenade:9,rocket:6,fire:5,smoke:5,flash:5,medkit:4,tnt:3,cover:4},
  {health:280,rounds:56,grenade:9,rocket:6,fire:6,smoke:6,flash:6,medkit:5,tnt:3,cover:4},
  {health:300,rounds:60,grenade:10,rocket:6,fire:6,smoke:6,flash:6,medkit:5,tnt:3,cover:4}
]
export const gradeOf = n => GRADES[Math.max(1,Math.min(GRADES.length,Math.floor(n) || 1))-1]

// The enemy comes in teams of so many, the next only once the last is down
// and so many seconds have gone by. For two players and more a team is twice
// that; at a post no more than so many stand in all.
export const TEAM = 4, LULL = 8, HELD = 16
export const teamOf = players => players > 1 ? 2*TEAM : TEAM
// What one of them stands and what his rounds do, against what they once did:
// a hundred of health, and a few hundredths of the player's.
export const HARDY = 2, HARSH = 2
// What one stands in chapter `n`: a fifth of the first's more each time.
export const hardyOf = n => HARDY*(1+.2*(Math.max(1,Math.min(GRADES.length,n || 1))-1))
// How many more fire at a time for each player beside the first, and how many
// at the most have the same one under fire.
export const besides = players => Math.ceil(1.5*Math.max(0,players-1)), ATONCE = 4

// How few of them have the squad at a time, for one player, two, and so on:
// all who know of it and are about, a team, marksmen, guards. As one falls the
// next comes (few.js, battle.js), till as many have come as ever did.
// `fewer`: so many less, where the machine is short of breath (ease.js).
export const ABOUT = [4,5,6,8,8]
export const aboutOf = (players, fewer = 0) => Math.max(3,ABOUT[Math.max(0,Math.min(ABOUT.length,Math.floor(players) || 1)-1)]-fewer)
// So many seconds after one has fallen the next is on his way.
export const NEXT = [2,4]
