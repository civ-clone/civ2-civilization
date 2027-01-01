"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Scales_1 = require("@civ-clone/base-leader-personality/Scales");
const playerPlace_1 = require("@civ-clone/base-leader-personality/lib/playerPlace");
const LeaderScale_1 = require("@civ-clone/core-civilization/LeaderScale");
const TraitRegistry_1 = require("@civ-clone/core-civilization/TraitRegistry");
const ArmySize_1 = require("@civ-clone/base-leader-personality/Rules/Player/ArmySize");
const AttackConfidence_1 = require("@civ-clone/base-leader-personality/Rules/Player/AttackConfidence");
const BuildWeight_1 = require("@civ-clone/base-leader-personality/Rules/Player/BuildWeight");
const CityImprovement_1 = require("@civ-clone/core-city-improvement/CityImprovement");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Expansion_1 = require("@civ-clone/base-leader-personality/Rules/Player/Expansion");
const FoundsCities_1 = require("@civ-clone/base-unit-trait-founds-cities/FoundsCities");
const HomeGuard_1 = require("@civ-clone/base-leader-personality/Rules/Player/HomeGuard");
const LandCare_1 = require("@civ-clone/base-leader-personality/Rules/Player/LandCare");
const Library_1 = require("@civ-clone/base-city-improvement-library/Library");
const MarchCaution_1 = require("@civ-clone/base-leader-personality/Rules/Player/MarchCaution");
const MilitaryUnhappinessTolerance_1 = require("@civ-clone/base-leader-personality/Rules/Player/MilitaryUnhappinessTolerance");
const NonCombatant_1 = require("@civ-clone/base-unit-trait-non-combatant/NonCombatant");
const OverseasReach_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasReach");
const OverseasRoom_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasRoom");
const OverseasSettlers_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers");
const AdvanceGrade_1 = require("@civ-clone/base-leader-personality/Rules/Player/AdvanceGrade");
const Alphabet_1 = require("@civ-clone/base-science-advance-alphabet/Alphabet");
const MapMaking_1 = require("@civ-clone/base-science-advance-mapmaking/MapMaking");
const Navigation_1 = require("@civ-clone/base-science-advance-navigation/Navigation");
const Pottery_1 = require("@civ-clone/base-science-advance-pottery/Pottery");
const Seafaring_1 = require("@civ-clone/base-science-advance-seafaring/Seafaring");
const PollutionConcern_1 = require("@civ-clone/base-leader-personality/Rules/Player/PollutionConcern");
const SeaAmbition_1 = require("@civ-clone/base-leader-personality/Rules/Player/SeaAmbition");
const ScienceBias_1 = require("@civ-clone/base-leader-personality/Rules/Player/ScienceBias");
const Terraforms_1 = require("@civ-clone/base-unit-trait-terraforms/Terraforms");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const ResearchLab_1 = require("@civ-clone/base-city-improvement-researchlab/ResearchLab");
const University_1 = require("@civ-clone/base-city-improvement-university/University");
const WarStrain_1 = require("@civ-clone/base-leader-personality/Rules/Player/WarStrain");
const Wonder_1 = require("@civ-clone/core-wonder/Wonder");
const traits_1 = require("@civ-clone/core-unit/traits");
const byPlace_1 = require("@civ-clone/base-leader-personality/lib/byPlace");
// What each leader's three attitudes (@LEADERS' attack, expand and civilize, each −1, 0 or 1, as `registerTraits` gives
//  them) make a computer player do, as base-leader-personality's rules, so the AI that reads those plays Civ2's leaders
//  by their attitudes with no change of its own. Which attitude drives what follows where the original's AI reads it
//  (OpenCiv2, richardpenman/civ2@e39fe7b); the amounts are the ones Civ1's personality uses for the same traits, as
//  the AI is tuned to them. The original's full negotiation personality is civ2-diplomacy's, which reads the traits
//  itself.
// What a city builds for science.
const forScience = [Library_1.Library, University_1.University, ResearchLab_1.ResearchLab];
const isImprovement = (item) => Object.prototype.isPrototypeOf.call(CityImprovement_1.default, item) &&
    !Object.prototype.isPrototypeOf.call(Wonder_1.default, item);
// A unit built to fight: not a worker (`Terraforms`) and not a unit of diplomacy or trade (`NonCombatant`), as the
//  game's rules declare them.
const isMilitary = (item, ruleRegistry) => Object.prototype.isPrototypeOf.call(Unit_1.default, item) &&
    !(0, traits_1.hasTrait)(item, Terraforms_1.default, ruleRegistry) &&
    !(0, traits_1.hasTrait)(item, NonCombatant_1.default, ruleRegistry);
// A unit that can found a city.
const foundsCities = (item, ruleRegistry) => Object.prototype.isPrototypeOf.call(Unit_1.default, item) &&
    (0, traits_1.hasTrait)(item, FoundsCities_1.default, ruleRegistry);
// The advances that lead to ships: the Trireme, what comes before it, and ships that can leave the coast.
const forShips = [
    Alphabet_1.Alphabet,
    MapMaking_1.MapMaking,
    Pottery_1.Pottery,
    Seafaring_1.Seafaring,
    Navigation_1.Navigation,
];
const getRules = (ruleRegistry, traitRegistry = TraitRegistry_1.instance, personalityRegistry) => {
    const place = (0, byPlace_1.placeReader)(traitRegistry, undefined, personalityRegistry), 
    // Each of @LEADERS' attitudes read here, from where the leader stands on its scale: −1, 0 or 1 for the original's
    //  leaders, and anywhere between for a leader who stands between two of them (civ-clone/web-renderer#2361).
    //  civilize is the militarism scale turned round, 1 for a Civilized leader; `0 -` so that the middle is 0, not −0.
    attack = (player) => place(player, LeaderScale_1.AggressionScale), civilize = (player) => 0 - place(player, LeaderScale_1.MilitarismScale), 
    // Each behaviour goes by a scale of its own, which follows one of those three until a player is given a place on
    //  it (base-leader-personality's `Scales`): the original's leaders, and a player moved only on the three, get
    //  the same numbers as before, to the last bit.
    learning = (player) => place(player, Scales_1.LearningScale), 
    // How much improvements weigh in what its cities build. Units go by the army's scale instead, so that the two can be
    //  set apart (civ-clone/web-renderer#2361): both follow militarism until they are. A place of its own leans further,
    //  as nothing else then does for it.
    improving = (player) => {
        const own = (0, playerPlace_1.ownPlace)(player, Scales_1.BuildingScale, personalityRegistry);
        return own === null
            ? (place(player, Scales_1.BuildingScale) + 3) / 3
            : (0, byPlace_1.default)(own, 0.5, 1, 2);
    }, 
    // Settlers count for as much more or less as improvements do, for a leader with a place of its own: otherwise a
    //  builder's come after its improvements, and it ends with fewer cities to build them in (civ-clone/web-renderer#2361).
    founding = (player) => (0, playerPlace_1.ownPlace)(player, Scales_1.BuildingScale, personalityRegistry) === null
        ? 1
        : improving(player), 
    // War weariness runs the other way from what its rule asks, how much a leader tolerates; `0 -` as below.
    tolerance = (player) => 0 - place(player, Scales_1.WarWearinessScale), settling = (player) => place(player, Scales_1.SettlingScale), seafaring = (player) => place(player, Scales_1.SeafaringScale), boldness = (player) => place(player, Scales_1.BoldnessScale), 
    // The army's scale runs the other way from civilize; `0 -` so that the middle is 0, not −0.
    peaceable = (player) => 0 - place(player, Scales_1.ArmyScale), 
    // How much units that fight weigh in what its cities build: as far again, too, for a place of its own.
    fighting = (player) => {
        const own = (0, playerPlace_1.ownPlace)(player, Scales_1.ArmyScale, personalityRegistry);
        return own === null
            ? (3 - peaceable(player)) / 3
            : (0, byPlace_1.default)(own, 0.5, 1, 2);
    }, 
    // Pollution goes by two scales at once, which one place can't stand for exactly: a player's own, or `null`.
    stewardship = (player) => (0, playerPlace_1.ownPlace)(player, Scales_1.StewardshipScale, personalityRegistry), id = (name) => `civ2-civilization:player/personality/${name}`;
    return [
        // Science: the AI's rate is civilize + (10 − luxuries) / 2 (`civ.cpp` 3283–3333). A player with a place of their own
        //  on the scale leans twice as far, two tenths at its ends (civ-clone/web-renderer#2361): one is too little to tell.
        new ScienceBias_1.default(id('science-bias'), new Effect_1.default((player) => {
            const own = (0, playerPlace_1.ownPlace)(player, Scales_1.LearningScale, personalityRegistry);
            return own === null ? learning(player) : own * 2;
        })),
        // War weariness under the Republic and Democracy weighs (attack + aggressive units) × (7 − civilize) in its
        //  government score (`city.cpp` 4525–4553).
        new MilitaryUnhappinessTolerance_1.default(id('military-unhappiness-tolerance'), new Effect_1.default((player) => tolerance(player))),
        // Learning also shows in what cities build first: what makes science counts for twice as much to a scholarly leader,
        //  and half as much to one who cares little for it (civ-clone/web-renderer#2361).
        new BuildWeight_1.default(id('build-weight/learning'), new Effect_1.default((player, item) => forScience.includes(item) ? (0, byPlace_1.default)(learning(player), 0.5, 1, 2) : 1)),
        // But not at the cost of its cities: a scholarly leader's Settlers count for as much more, so that a Library doesn't
        //  come before the next city (civ-clone/web-renderer#2361).
        new BuildWeight_1.default(id('build-weight/scholars-settle'), new Effect_1.default((player, item) => foundsCities(item, ruleRegistry)
            ? (0, byPlace_1.default)(learning(player), 1, 1, 2)
            : 1)),
        // War weariness (civ-clone/web-renderer#2361): a leader placed above the middle of its scale has fewer attackers out
        //  at once, at its end one for each eight cities. Only one given a place of its own: the original's weary leaders
        //  are its Militaristic ones, who mind no more than which government suits them.
        new WarStrain_1.default(id('war-strain'), new Effect_1.default((player) => {
            var _a;
            return (0, byPlace_1.default)((_a = (0, playerPlace_1.ownPlace)(player, Scales_1.WarWearinessScale, personalityRegistry)) !== null && _a !== void 0 ? _a : 0, 0, 0, 8);
        })),
        // The land (civ-clone/web-renderer#2361): a leader who looks after it keeps twice as many workers improving it, and a
        //  careless one half as many, as under Civ1's rules. Each is a founder the leader does without, so the AI holds back
        //  while there are cities to found (simple-ai-client's `workersWanted`).
        new LandCare_1.default(id('land-care'), new Effect_1.default((player) => (0, byPlace_1.default)(place(player, Scales_1.StewardshipScale), 0.5, 1, 2))),
        // Marching (civ-clone/web-renderer#2361): a cautious leader marches only on the cities of a player it's a match for.
        //  The rest, like every leader before, march on whoever is nearest.
        new MarchCaution_1.default(id('march-caution'), new Effect_1.default((player) => (0, byPlace_1.default)(boldness(player), 1, 0, 0))),
        // The home guard: a cautious leader keeps half as many defenders again in its cities, and a bold one half as many,
        //  with the rest free to fight (civ-clone/web-renderer#2361).
        new HomeGuard_1.default(id('home-guard'), new Effect_1.default((player) => (0, byPlace_1.default)(boldness(player), 1.5, 1, 0.5))),
        // Expansion: expand sets the continent policy (`ai.cpp` 979, 1252) and, with civilize, the weight of Settlers in
        //  production (`city_production.cpp` 1748–1854).
        new Expansion_1.default(id('expansion/expand'), new Effect_1.default((player) => (0, byPlace_1.default)(settling(player), 1 / 3, 1, 5 / 3))),
        new Expansion_1.default(id('expansion/civilize'), new Effect_1.default((player) => 6 / (6 - civilize(player)))),
        new OverseasSettlers_1.default(id('overseas-settlers'), new Effect_1.default((player) => (0, byPlace_1.default)(seafaring(player), 0, 0, 0.5))),
        // One given a place of its own on Seafaring sends them while there's still room at home, as home seldom fills up in a
        //  whole game (civ-clone/web-renderer#2361). The original leaders wait, as before.
        new OverseasRoom_1.default(id('overseas-room'), new Effect_1.default((player) => {
            var _a;
            return (0, byPlace_1.default)((_a = (0, playerPlace_1.ownPlace)(player, Scales_1.SeafaringScale, personalityRegistry)) !== null && _a !== void 0 ? _a : 0, 0, 0, 100);
        })),
        // It also researches what ships need before anything else, mostly: how sure it is goes by its place. Left to chance,
        //  one could still have no ships by turn 200. When the draw for it fails (about 3 times in 10 at 0.2, 1 in 16 at 1),
        //  the first advance on offer is taken, as no other has a grade. Nobody else's choice has any, so theirs stays as
        //  random as before.
        new AdvanceGrade_1.default(id('seafaring-advances'), new Criterion_1.default((player, AdvanceType) => {
            var _a;
            return ((_a = (0, playerPlace_1.ownPlace)(player, Scales_1.SeafaringScale, personalityRegistry)) !== null && _a !== void 0 ? _a : 0) > 0 &&
                forShips.includes(AdvanceType);
        }), new Effect_1.default((player) => seafaring(player) * 4)),
        // And once home is full, a leader who stays ashore settles overseas from only a quarter of its cities
        //  (civ-clone/web-renderer#2361); everyone else's go from them all.
        new OverseasReach_1.default(id('overseas-reach'), new Effect_1.default((player) => (0, byPlace_1.default)(seafaring(player), 0.25, 1, 1))),
        // The sea (civ-clone/web-renderer#2361, Dom: read in more places, for more to customise): how long a leader spends
        //  on a ship to explore with, how many warships it keeps for its ports, and whether it heads for a transport while
        //  its land, once explored, still has room. Not the original's.
        new SeaAmbition_1.default(id('sea-ambition'), new Effect_1.default((player) => (0, byPlace_1.default)(seafaring(player), 0.5, 1, 1.5))),
        // Production weighs improvements up and units down for a civilized leader, and the other way for a militaristic
        //  one (`city_production.cpp` 756–760, 1119–1124, 1220–1284). A leader with a place of its own on building or its
        //  army goes by that instead: see `improving`, `founding` and `fighting`.
        new BuildWeight_1.default(id('build-weight'), new Effect_1.default((player, item) => isImprovement(item)
            ? improving(player)
            : isMilitary(item, ruleRegistry)
                ? fighting(player)
                : foundsCities(item, ruleRegistry)
                    ? founding(player)
                    : 1)),
        // A militaristic leader keeps twice the attackers while it has a weaker rival in reach, a civilized one half as
        //  many while it has none. One with a place of its own keeps the army that says, half to twice as many, rival or
        //  none.
        new ArmySize_1.default(id('army-size'), new Effect_1.default((player, rival) => {
            const own = (0, playerPlace_1.ownPlace)(player, Scales_1.ArmyScale, personalityRegistry);
            if (own !== null) {
                return (0, byPlace_1.default)(own, 0.5, 1, 2);
            }
            return rival === null
                ? (0, byPlace_1.default)(peaceable(player), 1, 1, 0.5)
                : (0, byPlace_1.default)(peaceable(player), 2, 1, 1);
        })),
        // attack: an aggressive leader inclines to war, a friendly one to peace (`diplomacy.cpp` 409, 2282, 5540).
        new AttackConfidence_1.default(id('attack-confidence'), new Effect_1.default((player) => (0, byPlace_1.default)(boldness(player), 0.9, 1, 1.25))),
        // Pollution: a civilized or friendly leader cleans it up more readily. A player with a place of their own on
        //  `StewardshipScale` goes by that alone, between the two together at their least (0.75 × 0.75) and their most
        //  (1.5 × 1.25).
        new PollutionConcern_1.default(id('pollution-concern/civilize'), new Effect_1.default((player) => {
            const own = stewardship(player);
            return own === null
                ? (0, byPlace_1.default)(civilize(player), 0.75, 1, 1.5)
                : (0, byPlace_1.default)(own, 0.5625, 1, 1.875);
        })),
        new PollutionConcern_1.default(id('pollution-concern/attack'), new Effect_1.default((player) => stewardship(player) === null
            ? (0, byPlace_1.default)(attack(player), 1.25, 1, 0.75)
            : 1)),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=personality.js.map