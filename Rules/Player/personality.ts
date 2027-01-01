import {
  ArmyScale,
  BoldnessScale,
  BuildingScale,
  LearningScale,
  SeafaringScale,
  SettlingScale,
  StewardshipScale,
  WarWearinessScale,
} from '@civ-clone/base-leader-personality/Scales';
import { ownPlace } from '@civ-clone/base-leader-personality/lib/playerPlace';
import { PersonalityRegistry } from '@civ-clone/base-leader-personality/Personality';
import {
  AggressionScale,
  MilitarismScale,
} from '@civ-clone/core-civilization/LeaderScale';
import {
  TraitRegistry,
  instance as traitRegistryInstance,
} from '@civ-clone/core-civilization/TraitRegistry';
import ArmySize from '@civ-clone/base-leader-personality/Rules/Player/ArmySize';
import AttackConfidence from '@civ-clone/base-leader-personality/Rules/Player/AttackConfidence';
import BuildWeight from '@civ-clone/base-leader-personality/Rules/Player/BuildWeight';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Expansion from '@civ-clone/base-leader-personality/Rules/Player/Expansion';
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import HomeGuard from '@civ-clone/base-leader-personality/Rules/Player/HomeGuard';
import LandCare from '@civ-clone/base-leader-personality/Rules/Player/LandCare';
import { Library } from '@civ-clone/base-city-improvement-library/Library';
import MarchCaution from '@civ-clone/base-leader-personality/Rules/Player/MarchCaution';
import MilitaryUnhappinessTolerance from '@civ-clone/base-leader-personality/Rules/Player/MilitaryUnhappinessTolerance';
import NonCombatant from '@civ-clone/base-unit-trait-non-combatant/NonCombatant';
import OverseasReach from '@civ-clone/base-leader-personality/Rules/Player/OverseasReach';
import OverseasRoom from '@civ-clone/base-leader-personality/Rules/Player/OverseasRoom';
import OverseasSettlers from '@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers';
import Player from '@civ-clone/core-player/Player';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceGrade from '@civ-clone/base-leader-personality/Rules/Player/AdvanceGrade';
import { Alphabet } from '@civ-clone/base-science-advance-alphabet/Alphabet';
import { MapMaking } from '@civ-clone/base-science-advance-mapmaking/MapMaking';
import { Navigation } from '@civ-clone/base-science-advance-navigation/Navigation';
import { Pottery } from '@civ-clone/base-science-advance-pottery/Pottery';
import { Seafaring } from '@civ-clone/base-science-advance-seafaring/Seafaring';
import PollutionConcern from '@civ-clone/base-leader-personality/Rules/Player/PollutionConcern';
import Rule from '@civ-clone/core-rule/Rule';
import SeaAmbition from '@civ-clone/base-leader-personality/Rules/Player/SeaAmbition';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import ScienceBias from '@civ-clone/base-leader-personality/Rules/Player/ScienceBias';
import Terraforms from '@civ-clone/base-unit-trait-terraforms/Terraforms';
import Unit from '@civ-clone/core-unit/Unit';
import { ResearchLab } from '@civ-clone/base-city-improvement-researchlab/ResearchLab';
import { University } from '@civ-clone/base-city-improvement-university/University';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { hasTrait } from '@civ-clone/core-unit/traits';
import between, {
  placeReader,
} from '@civ-clone/base-leader-personality/lib/byPlace';

// What each leader's three attitudes (@LEADERS' attack, expand and civilize, each −1, 0 or 1, as `registerTraits` gives
//  them) make a computer player do, as base-leader-personality's rules, so the AI that reads those plays Civ2's leaders
//  by their attitudes with no change of its own. Which attitude drives what follows where the original's AI reads it
//  (OpenCiv2, richardpenman/civ2@e39fe7b); the amounts are the ones Civ1's personality uses for the same traits, as
//  the AI is tuned to them. The original's full negotiation personality is civ2-diplomacy's, which reads the traits
//  itself.

// What a city builds for science.
const forScience: object[] = [Library, University, ResearchLab];

const isImprovement = (item: object): boolean =>
  Object.prototype.isPrototypeOf.call(CityImprovement, item) &&
  !Object.prototype.isPrototypeOf.call(Wonder, item);

// A unit built to fight: not a worker (`Terraforms`) and not a unit of diplomacy or trade (`NonCombatant`), as the
//  game's rules declare them.
const isMilitary = (item: object, ruleRegistry: RuleRegistry): boolean =>
  Object.prototype.isPrototypeOf.call(Unit, item) &&
  !hasTrait(item as typeof Unit, Terraforms, ruleRegistry) &&
  !hasTrait(item as typeof Unit, NonCombatant, ruleRegistry);

// A unit that can found a city.
const foundsCities = (item: object, ruleRegistry: RuleRegistry): boolean =>
  Object.prototype.isPrototypeOf.call(Unit, item) &&
  hasTrait(item as typeof Unit, FoundsCities, ruleRegistry);

// The advances that lead to ships: the Trireme, what comes before it, and ships that can leave the coast.
const forShips: (typeof Advance)[] = [
  Alphabet,
  MapMaking,
  Pottery,
  Seafaring,
  Navigation,
];

export const getRules = (
  ruleRegistry: RuleRegistry,
  traitRegistry: TraitRegistry = traitRegistryInstance,
  personalityRegistry?: PersonalityRegistry
): Rule[] => {
  const place = placeReader(traitRegistry, undefined, personalityRegistry),
    // Each of @LEADERS' attitudes read here, from where the leader stands on its scale: −1, 0 or 1 for the original's
    //  leaders, and anywhere between for a leader who stands between two of them (civ-clone/web-renderer#2361).
    //  civilize is the militarism scale turned round, 1 for a Civilized leader; `0 -` so that the middle is 0, not −0.
    attack = (player: Player): number => place(player, AggressionScale),
    civilize = (player: Player): number => 0 - place(player, MilitarismScale),
    // Each behaviour goes by a scale of its own, which follows one of those three until a player is given a place on
    //  it (base-leader-personality's `Scales`): the original's leaders, and a player moved only on the three, get
    //  the same numbers as before, to the last bit.
    learning = (player: Player): number => place(player, LearningScale),
    // How much improvements weigh in what its cities build. Units go by the army's scale instead, so that the two can be
    //  set apart (civ-clone/web-renderer#2361): both follow militarism until they are. A place of its own leans further,
    //  as nothing else then does for it.
    improving = (player: Player): number => {
      const own = ownPlace(player, BuildingScale, personalityRegistry);

      return own === null
        ? (place(player, BuildingScale) + 3) / 3
        : between(own, 0.5, 1, 2);
    },
    // Settlers count for as much more or less as improvements do, for a leader with a place of its own: otherwise a
    //  builder's come after its improvements, and it ends with fewer cities to build them in (civ-clone/web-renderer#2361).
    founding = (player: Player): number =>
      ownPlace(player, BuildingScale, personalityRegistry) === null
        ? 1
        : improving(player),
    // War weariness runs the other way from what its rule asks, how much a leader tolerates; `0 -` as below.
    tolerance = (player: Player): number =>
      0 - place(player, WarWearinessScale),
    settling = (player: Player): number => place(player, SettlingScale),
    seafaring = (player: Player): number => place(player, SeafaringScale),
    boldness = (player: Player): number => place(player, BoldnessScale),
    // The army's scale runs the other way from civilize; `0 -` so that the middle is 0, not −0.
    peaceable = (player: Player): number => 0 - place(player, ArmyScale),
    // How much units that fight weigh in what its cities build: as far again, too, for a place of its own.
    fighting = (player: Player): number => {
      const own = ownPlace(player, ArmyScale, personalityRegistry);

      return own === null
        ? (3 - peaceable(player)) / 3
        : between(own, 0.5, 1, 2);
    },
    // Pollution goes by two scales at once, which one place can't stand for exactly: a player's own, or `null`.
    stewardship = (player: Player): number | null =>
      ownPlace(player, StewardshipScale, personalityRegistry),
    id = (name: string): string =>
      `civ2-civilization:player/personality/${name}`;

  return [
    // Science: the AI's rate is civilize + (10 − luxuries) / 2 (`civ.cpp` 3283–3333). A player with a place of their own
    //  on the scale leans twice as far, two tenths at its ends (civ-clone/web-renderer#2361): one is too little to tell.
    new ScienceBias(
      id('science-bias'),
      new Effect((player: Player): number => {
        const own = ownPlace(player, LearningScale, personalityRegistry);

        return own === null ? learning(player) : own * 2;
      })
    ),

    // War weariness under the Republic and Democracy weighs (attack + aggressive units) × (7 − civilize) in its
    //  government score (`city.cpp` 4525–4553).
    new MilitaryUnhappinessTolerance(
      id('military-unhappiness-tolerance'),
      new Effect((player: Player): number => tolerance(player))
    ),

    // Learning also shows in what cities build first: what makes science counts for twice as much to a scholarly leader,
    //  and half as much to one who cares little for it (civ-clone/web-renderer#2361).
    new BuildWeight(
      id('build-weight/learning'),
      new Effect((player: Player, item: object): number =>
        forScience.includes(item) ? between(learning(player), 0.5, 1, 2) : 1
      )
    ),

    // But not at the cost of its cities: a scholarly leader's Settlers count for as much more, so that a Library doesn't
    //  come before the next city (civ-clone/web-renderer#2361).
    new BuildWeight(
      id('build-weight/scholars-settle'),
      new Effect((player: Player, item: object): number =>
        foundsCities(item, ruleRegistry)
          ? between(learning(player), 1, 1, 2)
          : 1
      )
    ),

    // War weariness (civ-clone/web-renderer#2361): a leader placed above the middle of its scale has fewer attackers out
    //  at once, at its end one for each eight cities. Only one given a place of its own: the original's weary leaders
    //  are its Militaristic ones, who mind no more than which government suits them.
    new WarStrain(
      id('war-strain'),
      new Effect((player: Player): number =>
        between(
          ownPlace(player, WarWearinessScale, personalityRegistry) ?? 0,
          0,
          0,
          8
        )
      )
    ),

    // The land (civ-clone/web-renderer#2361): a leader who looks after it keeps twice as many workers improving it, and a
    //  careless one half as many, as under Civ1's rules. Each is a founder the leader does without, so the AI holds back
    //  while there are cities to found (simple-ai-client's `workersWanted`).
    new LandCare(
      id('land-care'),
      new Effect((player: Player): number =>
        between(place(player, StewardshipScale), 0.5, 1, 2)
      )
    ),

    // Marching (civ-clone/web-renderer#2361): a cautious leader marches only on the cities of a player it's a match for.
    //  The rest, like every leader before, march on whoever is nearest.
    new MarchCaution(
      id('march-caution'),
      new Effect((player: Player): number => between(boldness(player), 1, 0, 0))
    ),

    // The home guard: a cautious leader keeps half as many defenders again in its cities, and a bold one half as many,
    //  with the rest free to fight (civ-clone/web-renderer#2361).
    new HomeGuard(
      id('home-guard'),
      new Effect((player: Player): number =>
        between(boldness(player), 1.5, 1, 0.5)
      )
    ),

    // Expansion: expand sets the continent policy (`ai.cpp` 979, 1252) and, with civilize, the weight of Settlers in
    //  production (`city_production.cpp` 1748–1854).
    new Expansion(
      id('expansion/expand'),
      new Effect((player: Player): number =>
        between(settling(player), 1 / 3, 1, 5 / 3)
      )
    ),
    new Expansion(
      id('expansion/civilize'),
      new Effect((player: Player): number => 6 / (6 - civilize(player)))
    ),
    new OverseasSettlers(
      id('overseas-settlers'),
      new Effect((player: Player): number =>
        between(seafaring(player), 0, 0, 0.5)
      )
    ),
    // One given a place of its own on Seafaring sends them while there's still room at home, as home seldom fills up in a
    //  whole game (civ-clone/web-renderer#2361). The original leaders wait, as before.
    new OverseasRoom(
      id('overseas-room'),
      new Effect((player: Player): number =>
        between(
          ownPlace(player, SeafaringScale, personalityRegistry) ?? 0,
          0,
          0,
          100
        )
      )
    ),
    // It also researches what ships need before anything else, mostly: how sure it is goes by its place. Left to chance,
    //  one could still have no ships by turn 200. When the draw for it fails (about 3 times in 10 at 0.2, 1 in 16 at 1),
    //  the first advance on offer is taken, as no other has a grade. Nobody else's choice has any, so theirs stays as
    //  random as before.
    new AdvanceGrade(
      id('seafaring-advances'),
      new Criterion(
        (player: Player, AdvanceType: typeof Advance): boolean =>
          (ownPlace(player, SeafaringScale, personalityRegistry) ?? 0) > 0 &&
          forShips.includes(AdvanceType)
      ),
      new Effect((player: Player): number => seafaring(player) * 4)
    ),
    // And once home is full, a leader who stays ashore settles overseas from only a quarter of its cities
    //  (civ-clone/web-renderer#2361); everyone else's go from them all.
    new OverseasReach(
      id('overseas-reach'),
      new Effect((player: Player): number =>
        between(seafaring(player), 0.25, 1, 1)
      )
    ),

    // The sea (civ-clone/web-renderer#2361, Dom: read in more places, for more to customise): how long a leader spends
    //  on a ship to explore with, how many warships it keeps for its ports, and whether it heads for a transport while
    //  its land, once explored, still has room. Not the original's.
    new SeaAmbition(
      id('sea-ambition'),
      new Effect((player: Player): number =>
        between(seafaring(player), 0.5, 1, 1.5)
      )
    ),

    // Production weighs improvements up and units down for a civilized leader, and the other way for a militaristic
    //  one (`city_production.cpp` 756–760, 1119–1124, 1220–1284). A leader with a place of its own on building or its
    //  army goes by that instead: see `improving`, `founding` and `fighting`.
    new BuildWeight(
      id('build-weight'),
      new Effect((player: Player, item: object): number =>
        isImprovement(item)
          ? improving(player)
          : isMilitary(item, ruleRegistry)
          ? fighting(player)
          : foundsCities(item, ruleRegistry)
          ? founding(player)
          : 1
      )
    ),
    // A militaristic leader keeps twice the attackers while it has a weaker rival in reach, a civilized one half as
    //  many while it has none. One with a place of its own keeps the army that says, half to twice as many, rival or
    //  none.
    new ArmySize(
      id('army-size'),
      new Effect((player: Player, rival: Player | null): number => {
        const own = ownPlace(player, ArmyScale, personalityRegistry);

        if (own !== null) {
          return between(own, 0.5, 1, 2);
        }

        return rival === null
          ? between(peaceable(player), 1, 1, 0.5)
          : between(peaceable(player), 2, 1, 1);
      })
    ),

    // attack: an aggressive leader inclines to war, a friendly one to peace (`diplomacy.cpp` 409, 2282, 5540).
    new AttackConfidence(
      id('attack-confidence'),
      new Effect((player: Player): number =>
        between(boldness(player), 0.9, 1, 1.25)
      )
    ),

    // Pollution: a civilized or friendly leader cleans it up more readily. A player with a place of their own on
    //  `StewardshipScale` goes by that alone, between the two together at their least (0.75 × 0.75) and their most
    //  (1.5 × 1.25).
    new PollutionConcern(
      id('pollution-concern/civilize'),
      new Effect((player: Player): number => {
        const own = stewardship(player);

        return own === null
          ? between(civilize(player), 0.75, 1, 1.5)
          : between(own, 0.5625, 1, 1.875);
      })
    ),
    new PollutionConcern(
      id('pollution-concern/attack'),
      new Effect((player: Player): number =>
        stewardship(player) === null
          ? between(attack(player), 1.25, 1, 0.75)
          : 1
      )
    ),
  ];
};

export default getRules;
