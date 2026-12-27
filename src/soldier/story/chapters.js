// The chapters there are, in order. Those between that are still to be built
// leave their numbers free.
import {one} from './one.js'
import {two} from './two.js'
import {three} from './three.js'
import {four} from './four.js'
import {five} from './five.js'
import {six} from './six.js'
import {seven} from './seven.js'
import {eight} from './eight.js'
import {nine} from './nine.js'
import {ten} from './ten.js'

export const chapters = [one,two,three,four,five,six,seven,eight,nine,ten]
// The one asked for, or the next there is after it.
export const chapterOf = number => chapters.find(c => c.number >= Number(number)) ?? one
