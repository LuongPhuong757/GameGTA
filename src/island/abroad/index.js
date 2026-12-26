// The two places past the bay, as pieces of the harbour
// (../water/index.js): Hallstatt and Santorini. Their mountains and cliff
// stand with the bay's rocks (../halong/index.js).
import {hallstatt} from './hallstatt.js'
import {santorini} from './santorini.js'
import {FAR_PLACES} from '../clearings.js'

export const abroad = (plain = false) => FAR_PLACES ? [hallstatt({plain}),santorini({plain})] : []
