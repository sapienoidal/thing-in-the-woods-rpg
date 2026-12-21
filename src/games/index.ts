import { GameDefinition } from '../shared/host';
import { thingInTheWoodsGame } from './thing-in-the-woods/manifest';
import { sunkenKeepGame } from './sunken-keep/manifest';
import { porterGame } from './porter/manifest';

/**
 * Central list of hosted games.
 * To add a new game, create an isolated folder under `src/games/<game-id>/`
 * exporting a `GameDefinition` and add it here.
 */
export const HOSTED_GAMES: GameDefinition[] = [
  thingInTheWoodsGame,
  sunkenKeepGame,
  porterGame
];
