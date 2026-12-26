// The chapters there are, in order.
import {one} from './one.js'
import {two} from './two.js'
import {three} from './three.js'
import {four} from './four.js'
import {five} from './five.js'
import {six} from './six.js'

export const chapters = [one,two,three,four,five,six]
export const chapterOf = number => chapters.find(c => c.number === Number(number)) ?? one
