import {dice} from './dice.js'
export const cipher = {make:seed => ({goal:dice(seed).upto(9)}),fresh:() => ({n:0}),act:(r, s, move) => move?.n === r.goal ? 'done' : 'miss',share:() => 0,solve:r => ({n:r.goal})}
