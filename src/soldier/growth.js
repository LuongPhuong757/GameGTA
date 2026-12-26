// What the soldier is given from chapter to chapter, more each time: health,
// rounds in the first rifle's magazine, and how much of each explosive he can carry. In the
// war for the posts alone, every post taken counts as a chapter.
const GRADES = [
  {health:150,rounds:30,grenade:5,rocket:4,fire:3,smoke:3,flash:3,medkit:3},
  {health:175,rounds:35,grenade:6,rocket:4,fire:3,smoke:3,flash:3,medkit:3},
  {health:200,rounds:40,grenade:7,rocket:5,fire:4,smoke:4,flash:4,medkit:3},
  {health:225,rounds:45,grenade:8,rocket:5,fire:4,smoke:4,flash:4,medkit:4},
  {health:250,rounds:50,grenade:9,rocket:6,fire:5,smoke:5,flash:5,medkit:4},
  {health:300,rounds:60,grenade:10,rocket:6,fire:6,smoke:6,flash:6,medkit:5}
]
export const gradeOf = n => GRADES[Math.max(1,Math.min(GRADES.length,Math.floor(n) || 1))-1]

// The enemy comes in teams of so many, the next only once the last is down
// and so many seconds have gone by, in which he gets back some of his health.
export const TEAM = 3, LULL = 8
