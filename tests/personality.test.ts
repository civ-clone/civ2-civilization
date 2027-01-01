import LandCare from '@civ-clone/base-leader-personality/Rules/Player/LandCare';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { Library } from '@civ-clone/base-city-improvement-library/Library';
import {
  ArmyScale,
  BoldnessScale,
  BuildingScale,
  LearningScale,
  SeafaringScale,
  StewardshipScale,
  WarWearinessScale,
} from '@civ-clone/base-leader-personality/Scales';
import * as Leaders from '../Leaders';
import { product, sum } from '@civ-clone/base-leader-personality/lib/combine';
import AttackConfidence from '@civ-clone/base-leader-personality/Rules/Player/AttackConfidence';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Expansion from '@civ-clone/base-leader-personality/Rules/Player/Expansion';
import { Game } from '@civ-clone/core-game';
import Leader from '@civ-clone/core-civilization/Leader';
import MilitaryUnhappinessTolerance from '@civ-clone/base-leader-personality/Rules/Player/MilitaryUnhappinessTolerance';
import OverseasReach from '@civ-clone/base-leader-personality/Rules/Player/OverseasReach';
import AdvanceGrade from '@civ-clone/base-leader-personality/Rules/Player/AdvanceGrade';
import { Navigation } from '@civ-clone/base-science-advance-navigation/Navigation';
import { Pottery } from '@civ-clone/base-science-advance-pottery/Pottery';
import { Seafaring } from '@civ-clone/base-science-advance-seafaring/Seafaring';
import { MapMaking } from '@civ-clone/base-science-advance-mapmaking/MapMaking';
import { Alphabet } from '@civ-clone/base-science-advance-alphabet/Alphabet';
import Advance from '@civ-clone/core-science/Advance';
import OverseasRoom from '@civ-clone/base-leader-personality/Rules/Player/OverseasRoom';
import OverseasSettlers from '@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers';
import Player from '@civ-clone/core-player/Player';
import PollutionConcern from '@civ-clone/base-leader-personality/Rules/Player/PollutionConcern';
import HomeGuard from '@civ-clone/base-leader-personality/Rules/Player/HomeGuard';
import MarchCaution from '@civ-clone/base-leader-personality/Rules/Player/MarchCaution';
import SeaAmbition from '@civ-clone/base-leader-personality/Rules/Player/SeaAmbition';
import ScienceBias from '@civ-clone/base-leader-personality/Rules/Player/ScienceBias';
import WantedAdvances from '@civ-clone/base-leader-personality/Rules/Player/WantedAdvances';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Terraforms from '@civ-clone/base-unit-trait-terraforms/Terraforms';
import NonCombatant from '@civ-clone/base-unit-trait-non-combatant/NonCombatant';
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import UnitTraits from '@civ-clone/core-unit/Rules/UnitTraits';
import { expect } from 'chai';
import {
  AggressionScale,
  DevelopmentScale,
  MilitarismScale,
} from '@civ-clone/core-civilization/LeaderScale';
import { personalities } from '@civ-clone/base-leader-personality/Personality';
import ArmySize from '@civ-clone/base-leader-personality/Rules/Player/ArmySize';
import BuildWeight from '@civ-clone/base-leader-personality/Rules/Player/BuildWeight';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import Wonder from '@civ-clone/core-wonder/Wonder';
import getRulesByTrait from './lib/personalityByTrait';
import register from '../registerRules';
import registerTraits from '../registerTraits';

describe('personality', (): void => {
  const game = new Game();

  registerTraits(game.traits);
  register(game);

  const playerFor = (LeaderType: typeof Leader): Player => {
    const player = new Player(game.rules),
      civilization = new Civilization();

    player.setCivilization(civilization);
    civilization.setLeader(new LeaderType(game.traits));

    return player;
  };

  // Row 14, Genghis Khan: attack 1, expand 1, civilize -1. Row 2, Hammurabi: -1, -1, 1. Row 21, Sitting Bull: 0, 0, 0.
  const genghis = playerFor(Leaders.GenghisKhan),
    hammurabi = playerFor(Leaders.Hammurabi),
    sittingBull = playerFor(Leaders.SittingBull);

  it("leans science and war weariness by the leader's civilize", (): void => {
    expect(
      [genghis, hammurabi, sittingBull].map((player) =>
        sum(game.rules, ScienceBias, player)
      )
    ).eql([-1, 1, 0]);
    expect(
      [genghis, hammurabi, sittingBull].map((player) =>
        sum(game.rules, MilitaryUnhappinessTolerance, player)
      )
    ).eql([-1, 1, 0]);
  });

  it("is keener to attack by the leader's attack, and to expand by its expand", (): void => {
    expect(
      [genghis, hammurabi, sittingBull].map((player) =>
        product(game.rules, AttackConfidence, player, sittingBull)
      )
    ).eql([1.25, 0.9, 1]);
    expect(product(game.rules, Expansion, genghis)).closeTo(
      (5 / 3) * (6 / 7),
      1e-9
    );
    expect(product(game.rules, Expansion, hammurabi)).closeTo(
      (1 / 3) * (6 / 5),
      1e-9
    );
    expect(product(game.rules, Expansion, sittingBull)).equal(1);
    expect(sum(game.rules, OverseasSettlers, genghis)).equal(0.5);
    expect(sum(game.rules, OverseasSettlers, hammurabi)).equal(0);
    // What each makes of the sea: ships to explore with, warships, and how soon it looks overseas.
    // Genghis is Aggressive and Hammurabi Friendly.
    expect(
      [genghis, sittingBull, hammurabi].map((player) => [
        product(game.rules, HomeGuard, player),
        sum(game.rules, MarchCaution, player, sittingBull),
      ])
    ).eql([
      [0.5, 0],
      [1, 0],
      [1.5, 1],
    ]);
    expect(product(game.rules, SeaAmbition, genghis)).equal(1.5);
    expect(product(game.rules, SeaAmbition, hammurabi)).equal(0.5);
    expect(product(game.rules, OverseasReach, hammurabi)).equal(0.25);
    expect(product(game.rules, OverseasReach, genghis)).equal(1);
    expect(product(game.rules, SeaAmbition, sittingBull)).equal(1);
  });

  it('minds pollution more for a civilized or friendly leader', (): void => {
    expect(product(game.rules, PollutionConcern, hammurabi)).equal(1.5 * 1.25);
    expect(product(game.rules, PollutionConcern, genghis)).equal(0.75 * 0.75);
  });

  it('wants no advance list, so science never stops', (): void => {
    expect(game.rules.process(WantedAdvances, genghis)).eql([]);
  });

  // The rules read where a leader stands on each scale (civ-clone/web-renderer#2361). Every one of @LEADERS' leaders
  //  stands on whole steps, and must get the very number the rules written for each trait gave.
  describe('by place against by trait', (): void => {
    const before = new Game();

    registerTraits(before.traits);
    before.rules.register(...getRulesByTrait(before.rules, before.traits));

    const leaderless = new Player(game.rules);

    leaderless.setCivilization(new Civilization());

    class Temple extends CityImprovement {}
    class Pyramids extends Wonder {}
    class Legion extends Unit {}

    const readings = (rules: RuleRegistry, player: Player): number[] => [
        sum(rules, ScienceBias, player),
        sum(rules, MilitaryUnhappinessTolerance, player),
        product(rules, Expansion, player),
        sum(rules, OverseasSettlers, player),
        sum(rules, OverseasRoom, player),
        product(rules, AttackConfidence, player, genghis),
        product(rules, ArmySize, player, null),
        product(rules, ArmySize, player, hammurabi),
        product(rules, PollutionConcern, player),
        ...[Temple, Pyramids, Legion].map((item) =>
          product(rules, BuildWeight, player, item)
        ),
      ],
      // The traits are the same classes in both games, so one leader made from either game's registry reads alike.
      players: [string, Player][] = [
        ...(Object.values(Leaders) as (typeof Leader)[]).map(
          (LeaderType): [string, Player] => [
            LeaderType.name,
            playerFor(LeaderType),
          ]
        ),
        ['a player with no civilization', new Player(game.rules)],
        ['a player with no leader', leaderless],
      ];

    players.forEach(([name, player]) =>
      it(`plays ${name} exactly as the rules for each trait did`, (): void => {
        const now = readings(game.rules, player),
          then = readings(before.rules, player);

        expect(now.length).equal(then.length);
        now.forEach((value, index) => {
          expect(value).equal(then[index]);
          expect(Object.is(value, -0)).false;
        });
      })
    );

    it('plays a player with places of their own by them, whoever leads them, and keeps them out of other games', (): void => {
      // Sitting Bull's tribe, standing where Genghis Khan does: attack 1, expand 1, civilize -1.
      const player = playerFor(Leaders.SittingBull),
        personality = game.extension(personalities).forPlayer(player);

      personality.setPlace(AggressionScale, 1);
      personality.setPlace(DevelopmentScale, 1);
      personality.setPlace(MilitarismScale, 1);

      expect(readings(game.rules, player)).eql(readings(game.rules, genghis));
      expect(readings(before.rules, player)).eql(
        readings(before.rules, sittingBull)
      );

      personality.setPlace(DevelopmentScale, 0.4);

      expect(product(game.rules, Expansion, player)).closeTo(
        (1 + 0.4 * (2 / 3)) * (6 / 7),
        1e-9
      );

      game.extension(personalities).unregister(personality);

      expect(readings(game.rules, player)).eql(
        readings(game.rules, sittingBull)
      );
    });

    it('sends founders overseas with room left at home only for a place of its own on seafaring', (): void => {
      // Genghis Khan expands, so it follows Development until it's set apart.
      const player = playerFor(Leaders.GenghisKhan),
        personality = game.extension(personalities).forPlayer(player),
        room = (): number => sum(game.rules, OverseasRoom, player);

      personality.setPlace(DevelopmentScale, 1);
      expect(room()).equal(0);

      personality.setPlace(SeafaringScale, 0.4);
      expect(room()).closeTo(40, 1e-9);

      personality.setPlace(SeafaringScale, -1);
      expect(room()).equal(0);
    });

    it('researches what ships need first only for a place of its own on seafaring', (): void => {
      class Bronze extends Advance {}

      const player = playerFor(Leaders.GenghisKhan),
        personality = game.extension(personalities).forPlayer(player),
        grades = (): number[][] =>
          [Alphabet, MapMaking, Pottery, Seafaring, Navigation, Bronze].map(
            (AdvanceType) =>
              game.rules.process(AdvanceGrade, player, AdvanceType)
          );

      // No grade at all, so its choice is as random as anyone's.
      personality.setPlace(DevelopmentScale, 1);
      expect(grades()).eql([[], [], [], [], [], []]);

      personality.setPlace(SeafaringScale, 0.5);
      expect(grades()).eql([[2], [2], [2], [2], [2], []]);

      personality.setPlace(SeafaringScale, 0);
      expect(grades()).eql([[], [], [], [], [], []]);

      personality.setPlace(SeafaringScale, -1);
      expect(grades()).eql([[], [], [], [], [], []]);
    });

    it('weighs improvements and Settlers by the building scale, and units by the army one', (): void => {
      class Settlers extends Unit {}
      class Caravan extends Unit {}

      // They work the land too, so they're no military unit.
      const worksAndFounds = new UnitTraits(
        new Criterion(
          (UnitType: typeof Unit): boolean => (UnitType as unknown) === Settlers
        ),
        new Effect(() => [new FoundsCities(), new Terraforms()])
      );

      // Not for fighting, so neither place weighs it.
      const trades = new UnitTraits(
        new Criterion(
          (UnitType: typeof Unit): boolean => (UnitType as unknown) === Caravan
        ),
        new Effect(() => [new NonCombatant()])
      );

      game.rules.register(worksAndFounds, trades);

      const player = playerFor(Leaders.GenghisKhan),
        personality = game.extension(personalities).forPlayer(player),
        weights = (): number[] =>
          [Temple, Legion, Settlers, Caravan].map((item) =>
            product(game.rules, BuildWeight, player, item)
          );

      // Militaristic, so each follows that until it's set apart.
      expect(weights()).eql([2 / 3, 4 / 3, 1, 1]);

      personality.setPlace(BuildingScale, 1);
      expect(weights()).eql([2, 4 / 3, 2, 1]);

      personality.setPlace(BuildingScale, -1);
      expect(weights()).eql([0.5, 4 / 3, 0.5, 1]);

      personality.setPlace(ArmyScale, -1);
      expect(weights()).eql([0.5, 0.5, 0.5, 1]);

      personality.setPlace(ArmyScale, 1);
      expect(weights()).eql([0.5, 2, 0.5, 1]);

      // Between the steps, too.
      personality.setPlace(BuildingScale, 0.5);
      personality.setPlace(ArmyScale, -0.5);
      expect(weights()).eql([1.5, 0.75, 1.5, 1]);

      personality.setPlace(BuildingScale, 0);
      personality.setPlace(ArmyScale, 0);
      expect(weights()).eql([1, 1, 1, 1]);

      game.extension(personalities).unregister(personality);
      game.rules.unregister(worksAndFounds, trades);
    });

    it('moves one behaviour alone by a place on its own scale', (): void => {
      const player = playerFor(Leaders.GenghisKhan),
        personality = game.extension(personalities).forPlayer(player);

      // Scholarly, and as Genghis Khan in everything else.
      personality.setPlace(LearningScale, 1);

      // A place of its own leans twice as far as the leader's.
      expect(sum(game.rules, ScienceBias, player)).equal(2);
      expect(sum(game.rules, MilitaryUnhappinessTolerance, player)).equal(
        sum(game.rules, MilitaryUnhappinessTolerance, genghis)
      );
      expect(product(game.rules, Expansion, player)).equal(
        product(game.rules, Expansion, genghis)
      );

      personality.setPlace(ArmyScale, -1);
      personality.setPlace(BoldnessScale, -1);

      // The army it says, whether there's a weaker rival or none.
      expect(product(game.rules, ArmySize, player, null)).equal(0.5);
      expect(product(game.rules, ArmySize, player, genghis)).equal(0.5);
      expect(product(game.rules, AttackConfidence, player, genghis)).equal(0.9);

      personality.setPlace(ArmyScale, 1);

      expect(product(game.rules, ArmySize, player, null)).equal(2);
      expect(product(game.rules, ArmySize, player, genghis)).equal(2);

      [
        [-0.5, 0.75],
        [0, 1],
        [0.5, 1.5],
      ].forEach(([place, size]) => {
        personality.setPlace(ArmyScale, place);
        expect(product(game.rules, ArmySize, player, null)).equal(size);
        expect(product(game.rules, ArmySize, player, genghis)).equal(size);
      });

      personality.setPlace(ArmyScale, 1);

      // Pollution goes by a place of its own alone, once a player has one.
      expect(product(game.rules, PollutionConcern, player)).equal(
        product(game.rules, PollutionConcern, genghis)
      );

      personality.setPlace(StewardshipScale, 1);

      expect(product(game.rules, PollutionConcern, player)).equal(1.875);

      // The land, attackers in the field and what's built for science (civ-clone/web-renderer#2361), at each end.
      expect(sum(game.rules, WarStrain, player)).equal(0);

      (
        [
          [-1, 0.5, 0, 0.5],
          [0, 1, 0, 1],
          [1, 2, 8, 2],
        ] as [number, number, number, number][]
      ).forEach(([place, care, strain, science]) => {
        [
          StewardshipScale,
          WarWearinessScale,
          LearningScale,
          BuildingScale,
        ].forEach((ScaleType) =>
          personality.setPlace(
            ScaleType,
            ScaleType === BuildingScale ? 0 : place
          )
        );

        expect(product(game.rules, LandCare, player)).equal(care);
        expect(sum(game.rules, WarStrain, player)).equal(strain);
        expect(product(game.rules, BuildWeight, player, Library)).equal(
          science
        );
      });

      game.extension(personalities).unregister(personality);
    });
  });

  // How much each of the original leaders wants Settlers, and how many work its land against what the rule set asks.
  it('has the original’s Civilized leaders want Settlers more, and its Civilized or Friendly ones look after their land', (): void => {
    class Founder extends Unit {}

    const founds = new UnitTraits(
      new Criterion(
        (UnitType: typeof Unit): boolean => (UnitType as unknown) === Founder
      ),
      // As Settlers do: working the land too, they're no military unit.
      new Effect(() => [new FoundsCities(), new Terraforms()])
    );

    game.rules.register(founds);

    try {
      expect(
        (Object.values(Leaders) as (typeof Leader)[])
          .map((LeaderType): [string, number, number] => {
            const player = playerFor(LeaderType);

            return [
              LeaderType.name,
              product(game.rules, BuildWeight, player, Founder),
              product(game.rules, LandCare, player),
            ];
          })
          .filter(([, settlers, care]) => settlers !== 1 || care !== 1)
      ).to.have.deep.members([
        ['Hammurabi', 2, 2],
        ['AbrahamLincoln', 2, 2],
        ['JuliusCaesar', 2, 1.5],
        ['RamessesII', 2, 1.5],
        ['MoctezumaII', 2, 1.5],
        ['MaoZedong', 2, 1.5],
        ['FrederickTheGreat', 2, 1],
        ['NapoleonI', 2, 1],
        ['MahatmaGandhi', 1, 1.5],
        ['Brennus', 1, 1.5],
        ['AlexanderTheGreat', 1, 0.75],
        ['Shaka', 1, 0.75],
        ['RagnarLodbrok', 1, 0.75],
        ['HannibalBarca', 1, 0.75],
        ['CatherineTheGreat', 1, 0.5],
        ['GenghisKhan', 1, 0.5],
        ['TokugawaIeyasu', 1, 0.5],
      ]);
    } finally {
      game.rules.unregister(founds);
    }
  });

  it('has a scholarly leader want Settlers as much more as it does Libraries (civ-clone/web-renderer#2361)', (): void => {
    const player = playerFor(Leaders.SittingBull),
      personality = game.extension(personalities).forPlayer(player);

    class Founder extends Unit {}
    class Fighter extends Unit {}

    const founds = new UnitTraits(
      new Criterion(
        (UnitType: typeof Unit): boolean => (UnitType as unknown) === Founder
      ),
      new Effect(() => [new FoundsCities()])
    );

    game.rules.register(founds);

    try {
      (
        [
          [-1, 0.5, 1],
          [0, 1, 1],
          [1, 2, 2],
        ] as [number, number, number][]
      ).forEach(([place, science, settlers]) => {
        personality.setPlace(LearningScale, place);

        expect(product(game.rules, BuildWeight, player, Library)).equal(
          science
        );
        expect(product(game.rules, BuildWeight, player, Founder)).equal(
          settlers
        );
        expect(product(game.rules, BuildWeight, player, Fighter)).equal(1);
      });
    } finally {
      game.rules.unregister(founds);
      game.extension(personalities).unregister(personality);
    }
  });
});
