/**
 * The type of an event, see https://www.deltaconnected.com/arcdps/evtc/README.txt
 * Only those that the replay uses.
 */
export const StateChange = {
  Combat: 0,
  EnterCombat: 1,
  ExitCombat: 2,
  ChangeUp: 3,
  ChangeDead: 4,
  ChangeDown: 5,
  Spawn: 6,
  Despawn: 7,
  HealthPercent: 8,
  SquadCombatStart: 9,
  WeaponSwap: 11,
  MaxHealth: 12,
  PointOfView: 13,
  GameBuild: 15,
  Reward: 17,
  BuffInitial: 18,
  Position: 19,
  Velocity: 20,
  Facing: 21,
  TeamChange: 22,
  AttackTarget: 23,
  Targetable: 24,
  MapId: 25,
  /** Which stack of a buff that stacks in duration runs from now on */
  StackActive: 27,
  /** The guild an agent represents, its id in the 16 bytes from the target on */
  Guild: 29,
  BuffInfo: 30,
  DefianceState: 34,
  DefiancePercent: 35,
  Marker: 37,
  BarrierPercent: 38,
  IdToGuid: 46,
  Effect2: 51,
  SquadMarker: 53,
  Glider: 55,
  MissileCreate: 57,
  MissileLaunch: 58,
  MissileRemove: 59,
  EffectGroundCreate: 60,
  EffectGroundRemove: 61,
  EffectAgentCreate: 62,
  EffectAgentRemove: 63,
  AnimationStart: 67,
  AnimationStop: 68,
  BuffApply: 69,
  BuffChange: 70,
  BuffRemoveSingle: 71,
  BuffRemoveAll: 72,
  Stealth: 76,
  /** Since build 20261115 */
  GadgetAnimation: 77,
  Teleport: 85,
} as const;

/** What happened to a hit, the same numbers for strikes and buff damage since May 2026. */
export const Result = {
  Normal: 0,
  Critical: 1,
  Glancing: 2,
  Block: 3,
  Evade: 4,
  Interrupt: 5,
  Absorb: 6,
  Blind: 7,
  KillingBlow: 8,
  Downed: 9,
  DefianceDamage: 10,
  SkillCast: 11,
  CrowdControl: 12,
  Invert: 13,
  BuffTick: 14,
} as const;

/** How a cast ended */
export const AnimationEnd = {
  Minimum: 3,
  Cancel: 4,
  Reset: 5,
  NoData: 6,
} as const;

/** arcdps moved some events to state changes of their own in these builds. */
export const ArcBuild = {
  WeaponSwapHasOldSet: 20240627,
  AnimationsAsStateChange: 20260430,
  BuffsAsStateChange: 20260501,
} as const;

/** The content behind a GUID */
export const ContentType = {
  Effect: 0,
  Marker: 1,
  Skill: 2,
} as const;
