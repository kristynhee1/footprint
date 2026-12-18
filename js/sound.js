// Sounds follow the theme: brick clicks for LEGO, soft wool strokes for felt. Both files share one API.
import * as lego from './sound-lego.js';
import * as felt from './sound-felt.js';
import { isFelt } from './theme.js';

const sound = isFelt ? felt : lego;
export const recipes = sound.recipes;
export const isMuted = () => sound.isMuted();
export const setMuted = value => sound.setMuted(value);
export const play = (name, options) => sound.play(name, options);
