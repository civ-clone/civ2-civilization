import { Game, defaultGame } from '@civ-clone/core-game';
import leaderTitle from './Rules/Leader/title';
import { personalities } from '@civ-clone/base-leader-personality/Personality';
import personality from './Rules/Player/personality';
import registerPersonalities from '@civ-clone/base-leader-personality/registerPersonalities';

export const register = (game: Game): void => {
  game.rules.register(...leaderTitle());
  registerPersonalities(game);
  game.rules.register(
    ...personality(game.rules, game.traits, game.extension(personalities))
  );
};

// The plugin loader imports each package for this side effect. Until it passes
// a `Game` of its own, dropping it would produce a game with silently absent
// rules — no error, just wrong behaviour.
register(defaultGame);

export default register;
