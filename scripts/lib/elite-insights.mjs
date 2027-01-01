/*
 * Reads what the replay needs from the source of Elite Insights (MIT License, https://github.com/baaron4/GW2-Elite-Insights-Parser):
 * arenas, bosses, what players can summon, buffs, the size of ground effects, and how to detect skills without an animation.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { blockAfter, findCalls, findClosing, splitArguments, stripComments } from "./csharp.mjs";

const PARSER_FOLDER = "GW2EI.Library/GW2EI.Services/GW2EIEvtcParser";
const LATEST_BUILD = Number.MAX_SAFE_INTEGER;

function readSources(folder) {
  return readdirSync(folder, { recursive: true })
    .filter((path) => path.endsWith(".cs"))
    .map((path) => ({ path: path.replaceAll("\\", "/"), text: stripComments(readFileSync(join(folder, path), "utf8")) }));
}

/** Leaves out the part that is always the same. In src/data/index.ts iconUrl adds it again. */
export function shortenUrl(url) {
  return url
    ?.replace(/^https:\/\/render\.guildwars2\.com\/file\/(.+)\.png$/, "r/$1")
    .replace(/^https:\/\/wiki\.guildwars2\.com\/images\//, "w/")
    .replace(/^https:\/\/i\.imgur\.com\//, "i/");
}

class Constants {
  numbers = new Map();
  images = new Map();
  guids = new Map();
  colors = new Map();

  constructor(sources) {
    const text = (suffix) => sources.filter((source) => source.path.endsWith(suffix)).map((source) => source.text).join("\n");

    this.addNumbers(text("IDs/SkillIDs.cs"), "");
    const species = text("IDs/SpeciesIDs.cs");
    this.addNumbers(species, "SpeciesIDs.");
    this.addNumbers(blockAfter(species, species.indexOf("enum TargetID")), "TargetID.");
    this.addNumbers(blockAfter(species, species.indexOf("enum MinionID")), "MinionID.");
    this.addNumbers(text("ParserHelpers/GW2Builds.cs"), "GW2Builds.");
    this.numbers.set("GW2Builds.StartOfLife", 0).set("GW2Builds.EndOfLife", LATEST_BUILD);

    for (const match of text("Images.cs").concat(text("ParserIcons.cs")).matchAll(/const string (\w+) = "([^"]+)"/g)) {
      this.images.set(match[1], match[2]);
    }
    for (const match of text("GUIDs/EffectGUIDs.cs").matchAll(/Guid (\w+) = new\("([0-9A-F]{32})"\)/g)) this.guids.set(match[1], match[2]);
    for (const match of text("EIData/Colors.cs").matchAll(/Color (\w+) = new\((\d+), (\d+), (\d+)/g)) {
      this.colors.set(match[1], "#" + match.slice(2, 5).map((value) => Number(value).toString(16).padStart(2, "0")).join(""));
    }
  }

  addNumbers(text, prefix) {
    for (const match of text.matchAll(/\b(\w+) = (-?[\w.]+)/g)) {
      const value = /^-?\d/.test(match[2]) ? Number.parseInt(match[2]) : (this.numbers.get(match[2]) ?? this.numbers.get(prefix + match[2]));
      if (Number.isFinite(value)) this.numbers.set(prefix + match[1], value);
    }
  }

  number(text) {
    if (text === undefined) return undefined;
    const plain = text.trim().replace(/^\((?:int|long|uint|ulong)\)/, "").replace(/[fFuUlLdD]+$/, (suffix) => (/^-?[\d.]/.test(text) ? "" : suffix));
    return /^-?[\d.]+$/.test(plain) ? Number(plain) : this.numbers.get(plain);
  }

  image(text) {
    return shortenUrl(this.images.get(text?.split(".").at(-1)));
  }

  guid(text) {
    return this.guids.get(/EffectGUIDs\.(\w+)/.exec(text ?? "")?.[1]);
  }

  color(text) {
    return this.colors.get(/Colors\.(\w+)/.exec(text ?? "")?.[1]);
  }
}

function readBuffs(sources, constants) {
  const buffs = {};
  for (const { text } of sources) {
    for (const { args, chain } of findCalls(text, /new Buff/)) {
      const [name, id] = args;
      const buffId = constants.number(id);
      const classIndex = args.findIndex((arg) => arg.startsWith("BuffClassification."));
      if (buffId === undefined || classIndex < 0 || !name.startsWith('"')) continue;
      const builds = chain.find((call) => call.name === "WithBuilds");
      const isOld = builds?.args[1] !== undefined && constants.number(builds.args[1]) !== LATEST_BUILD;
      if (isOld && buffId in buffs) continue;
      buffs[buffId] = {
        name: name.slice(1, -1),
        icon: constants.image(args[classIndex + 1]),
        class: args[classIndex].split(".")[1],
        stacking: args.some((arg) => arg.startsWith("BuffStackType.Stacking")) || undefined,
      };
    }
  }
  return buffs;
}

/** Names and icons of skills that the API does not know or that need a better one */
function readSkillOverrides(sources, constants) {
  const { text } = sources.find((source) => source.path.endsWith("SkillItemOverrides.cs"));
  const readTable = (name) => {
    const body = blockAfter(text, text.indexOf(name));
    return [...body.matchAll(/\{\s*(\w+)\s*,\s*("[^"]*"|[\w.]+)\s*\}/g)].map((match) => [constants.number(match[1]), match[2]]);
  };
  const overrides = {};
  for (const [id, name] of readTable("OverridenSkillNames")) if (id !== undefined) overrides[id] = { name: name.slice(1, -1) };
  for (const [id, image] of readTable("OverridenSkillIcons")) {
    const icon = constants.image(image);
    if (id !== undefined && icon) overrides[id] = { ...overrides[id], icon };
  }
  return overrides;
}

const SPEC_CHECKERS = {
  UsingSrcSpecChecker: "spec",
  UsingDstSpecChecker: "spec",
  UsingToSpecChecker: "spec",
  UsingSrcBaseSpecChecker: "profession",
  UsingDstBaseSpecChecker: "profession",
  UsingToBaseSpecChecker: "profession",
  UsingSrcNotSpecChecker: "notSpec",
  UsingDstNotSpecChecker: "notSpec",
  UsingToNotSpecChecker: "notSpec",
};
const FINDERS = {
  BuffGainCastFinder: "buffGain",
  BuffLossCastFinder: "buffLoss",
  BuffGiveCastFinder: "buffGive",
  DamageCastFinder: "damage",
  EffectCastFinder: "effect",
  EffectCastFinderByDst: "effectOnSelf",
  MissileCastFinder: "missile",
  MinionCommandCastFinder: "minionCommand",
  MinionCastCastFinder: "minionCast",
};

/** Conditions on other events at the same time. Returns undefined if it is something else. */
function readCondition(text, constants) {
  const conditions = [];
  const body = text.slice(text.indexOf("=>") + 2);
  for (const part of body.split("&&")) {
    const hit = /^\s*(!?)combatData\.HasRelatedHit\((\w+), evt\.(?:Src|Dst|To|From), evt\.Time\)\s*$/.exec(part);
    const effect = /^\s*(!?)combatData\.HasRelatedEffect(?:Dst)?\((EffectGUIDs\.\w+), evt\.(?:Src|Dst|To|From), evt\.Time\)\s*$/.exec(part);
    const species = /^\s*evt\.(?:Src|Dst|To|From)\.IsSpecies\((MinionID\.\w+)\)\s*$/.exec(part);
    if (species && constants.number(species[1])) conditions.push({ species: constants.number(species[1]) });
    else if (hit && constants.number(hit[2]) !== undefined) conditions.push({ [hit[1] ? "noHit" : "hit"]: constants.number(hit[2]) });
    else if (effect && constants.guid(effect[2])) conditions.push({ [effect[1] ? "noEffect" : "effect"]: constants.guid(effect[2]) });
    else return undefined;
  }
  return Object.assign({}, ...conditions);
}

function readInstantCasts(sources, constants) {
  const rules = [];
  for (const { path, text } of sources.filter((source) => source.path.startsWith("EIData/ProfHelpers"))) {
    for (const { name, args, chain } of findCalls(text, /new \w*CastFinder\w*/)) {
      const kind = FINDERS[name.replace("new ", "")];
      const skill = constants.number(args[0]);
      const isGuid = kind === "effect" || kind === "effectOnSelf";
      const key = isGuid ? constants.guid(args[1]) : constants.number(args[1]);
      if (!kind || skill === undefined || key === undefined) continue;

      const rule = { kind, skill, key };
      let isSupported = true;
      for (const call of chain) {
        const spec = /Spec\.(\w+)/.exec(call.args[0] ?? "")?.[1];
        if (call.name in SPEC_CHECKERS && spec) rule[SPEC_CHECKERS[call.name]] = spec;
        else if (call.name === "WithMinions") rule.minions = true;
        else if (call.name === "UsingICD") rule.cooldown = constants.number(call.args[0]);
        else if (call.name === "UsingDurationChecker") rule.duration = constants.number(call.args[0]);
        else if (call.name === "UsingTimeOffset") rule.offset = constants.number(call.args[0]);
        else if (call.name === "UsingOrigin") isSupported &&= call.args[0].endsWith("Skill");
        else if (call.name === "WithBuilds") isSupported &&= call.args.length < 2 || constants.number(call.args[1]) === LATEST_BUILD;
        /* the rule is only for old logs without effects or missiles */
        else if (/^UsingDisableWith/.test(call.name)) isSupported = false;
        else if (call.name === "UsingSecondaryEffectSameSrcChecker" && constants.guid(call.args[0])) {
          (rule.with ??= []).push(constants.guid(call.args[0]));
        } else if (call.name === "UsingChecker") {
          const condition = readCondition(call.args.join(","), constants);
          if (condition) Object.assign(rule, condition);
          else isSupported = false;
        } else if (!["WithTarget", "UsingBeforeWeaponSwap", "UsingAfterWeaponSwap", "UsingNotAccurate"].includes(call.name)) isSupported = false;
      }
      if (isSupported) rules.push(rule);
      else rules.skipped = [...(rules.skipped ?? []), `${path.split("/").at(-1)}: ${args[0]}`];
    }
  }
  return rules;
}

/* Written with a helper function in Elite Insights, so they are listed here. */
const DEIMOS_OILS = Object.fromEntries([200, 300, 400, 500, 600, 700, 800, 900, 1000].map((radius) => [`DeimosRapidDecay${radius}Radius`, radius]));

/** The value that a variable got last before the end of the text, and the text before that. Unknown if it depends on a condition. */
function findValue(name, before) {
  const match = [...before.matchAll(new RegExp(`(?<=[\\w>)\\]?] |[;{}]\\s*)${name} = ([^;]+);`, "g"))].at(-1);
  if (!match) return undefined;
  const isInClosedBlock = findClosing(`{${before.slice(match.index + match[0].length)}`, 0) <= before.length - match.index - match[0].length;
  return isInClosedBlock ? { value: "unknown", before: "" } : { value: match[1], before: before.slice(0, match.index) };
}

/** Follows variables back to what they were set to, because connectors and angles are often kept in one. */
function resolve(expression, before) {
  const name = /^(?:new AngleConnector\()?([a-z]\w*)\)?$/.exec(expression?.trim() ?? "")?.[1];
  const found = name && findValue(name, before);
  return found ? resolve(found.value, found.before) : expression;
}

/** Puts the values of variables into a calculation. */
function expand(expression, before) {
  return expression
    .replace(/\((?:u?int|u?long|float|double)\)/g, "")
    .replace(/(?<![\w.])[A-Za-z]\w*(?!\w|\s*[.(])/g, (name) => {
      const found = findValue(name, before);
      return found ? `(${expand(found.value, found.before)})` : name;
    });
}

/** A number or a simple calculation. An effect that is scaled counts as one of the scale 1. */
function calculate(expression, before) {
  const plain = expand(expression ?? "", before).replace(/\b\w+\.Scale\b/g, "1").replace(/(\d)[fFuUlLdD]+\b/g, "$1");
  return /\d/.test(plain) && /^[\d.\s+*/()-]+$/.test(plain) ? Function(`return ${plain}`)() : undefined;
}

/** Null if it depends on something that is not known here, like whether the players succeeded */
function readColor(expression, constants, before) {
  const text = resolve(expression, before);
  const choice = /^(\w+) \? (.+) : (.+)$/.exec(text ?? "");
  if (!choice) return constants.color(text);
  const condition = resolve(choice[1], before);
  return /^(?:true|false)$/.test(condition) ? readColor(choice[condition === "true" ? 2 : 3], constants, before) : null;
}

function readShape({ name, args, chain }, constants, before) {
  const kind = name.replace("new ", "").replace("Decoration", "");
  const sizes = { Circle: 1, Doughnut: 2, Pie: 2, Rectangle: 2 }[kind];
  if (!sizes) return undefined;
  /* the sizes are followed by the lifespan, circles can also have a hole */
  const values = [];
  for (const arg of args) {
    const value = calculate(arg, before);
    if (value === undefined) break;
    values.push(value);
  }
  /* a size of 0 is only set later, depending on something else */
  if (values.length < sizes || !values[sizes - 1] || (kind !== "Doughnut" && !values[0])) return undefined;
  const [lifespan, color, opacity] = args.slice(values.length);
  /* a warning before an effect that only comes with the hit */
  const earlier = /^\(\w+\.Time - ([^,]+), (?:Math\.Min\()?\w+\.Time\b/.exec(resolve(lifespan, before) ?? "");
  const lead = earlier ? calculate(earlier[1], before) : undefined;
  const knownColor = readColor(color, constants, before);
  if ((earlier && !lead) || knownColor === null) return undefined;
  const connector = resolve(args.at(-1), before);
  const placement = readPlacement(connector, chain, before);
  const isTurned = chain.some((call) => call.name === "UsingRotationConnector");
  if (isTurned && placement.turn === undefined && placement.heading === undefined && (kind === "Pie" || kind === "Rectangle")) return undefined;
  return {
    shape: kind.toLowerCase(),
    size: values.slice(0, 2),
    color: knownColor ?? "#fa7800",
    opacity: calculate(opacity, before) || 0.2,
    outline: chain.some((call) => call.name === "UsingFilled" && call.args[0] === "false") || undefined,
    grows: chain.some((call) => call.name === "UsingGrowingEnd") || undefined,
    before: lead,
    onAgent: /AgentConnector/.test(connector) || undefined,
    scaled: /\.Scale\b/.test(expand(args[0], before)) || undefined,
    ...placement,
  };
}

/** How the shape is turned and moved relative to the effect. The text before it has its variables. */
function readPlacement(connector, chain, before) {
  const angle = resolve(chain.find((call) => call.name === "UsingRotationConnector")?.args[0], before);
  const turn = /Rotation\.Z\s*(?:([+-])\s*(\d+))?/.exec(angle ?? "");
  const fixed = calculate(/^new AngleConnector\((.+)\)$/.exec(angle ?? "")?.[1], before);
  const facing = /^(?:new AngleConnector\(facing\w*\.Value\)|facing\w*\.Value|new AgentFacingConnector\([\w.]+(?:, (-?\d+), [\w.]+AddToMaster)?\))$/.exec(angle ?? "");
  const [offset] = findCalls(connector, /WithOffset/);
  const place = resolve(offset?.args[0], before) ?? "";
  const along = /^(.+) \* Vector3\.Unit([XY])$/.exec(place);
  const parts = along ? (along[2] === "X" ? [along[1], "0"] : ["0", along[1]]) : splitArguments(place.replace(/^new(?: Vector3)?\(|\)$/g, "")).slice(0, 2);
  const [forward, down] = parts.map((value) => calculate(value, before));
  return {
    turn: turn ? Number(`${turn[1] ?? "+"}${turn[2] ?? 0}`) : facing?.[1] && Number(facing[1]),
    heading: facing ? "facing" : fixed,
    /* on its canvas y goes down, unless it is told to turn it */
    offset: Number.isFinite(forward) && Number.isFinite(down) ? [forward, down && (offset.args[2] === "true" ? down : -down)] : undefined,
  };
}

/** Leaves only the case of this effect, where the size or the color depends on it. */
function chooseCase(block, name) {
  const start = block.search(/switch \(\w+\.GUIDEvent\.GUID\)/);
  if (start < 0) return block;
  const cases = blockAfter(block, start);
  const body = new RegExp(`== EffectGUIDs\\.${name}:(?:\\s*case [^:]+:)*([^]*?)\\bbreak;`).exec(cases)?.[1] ?? "";
  return block.slice(0, start) + body + block.slice(block.indexOf("{", start) + cases.length + 2);
}

/** Of a function that draws something else if an argument is 0 */
function chooseBranch(body, values) {
  const match = /if \((\w+) == 0\)\s*(?=\{)/.exec(body);
  const value = match && values.get(match[1]);
  if (!/^\d+$/.test(value ?? "")) return body;
  const first = blockAfter(body, match.index);
  const rest = body.slice(body.indexOf("{", match.index) + first.length + 2);
  const second = /^\s*else\s*\{/.test(rest) ? blockAfter(rest, 0) : "";
  const after = second ? rest.slice(rest.indexOf("{") + second.length + 2) : rest;
  return body.slice(0, match.index) + (Number(value) === 0 ? first : second) + after;
}

/** The functions that draw areas, by name */
function readHelpers(text) {
  const helpers = new Map();
  for (const { name, args, end } of findCalls(text, /\bvoid Add\w+/)) {
    const body = blockAfter(text, end);
    if (/new (?:Circle|Doughnut|Pie|Rectangle)Decoration/.test(body)) helpers.set(name.replace("void ", ""), { names: args.map((arg) => /(\w+)(?: = .*)?$/.exec(arg)[1]), body });
  }
  return helpers;
}

/** Puts those functions in place of their calls, with the arguments as variables. */
function inlineHelpers(text, shared) {
  const helpers = new Map([...shared, ...readHelpers(text)]);
  let result = "";
  let last = 0;
  for (const { name, args, start, end } of findCalls(text, /(?<!void )\bAdd\w+/)) {
    const helper = helpers.get(name);
    if (!helper || start < last) continue;
    const variables = args.map((arg, index) => `var ${helper.names[index]} = ${arg};`).join(" ");
    result += text.slice(last, start) + `{ ${variables} ${chooseBranch(helper.body, new Map(args.map((arg, index) => [helper.names[index], arg])))} }`;
    last = end;
  }
  return result + text.slice(last);
}

/** What is drawn for an effect. The text around it has more variables. */
function readLook(block, constants, around) {
  const [lifespan] = findCalls(block, /\.Compute(?:Dynamic)?Lifespan\w*/);
  const duration = lifespan && calculate(lifespan.args[1], around + block.slice(0, lifespan.start));
  const shapes = [];
  for (const call of findCalls(block, /new \w+Decoration/)) {
    const shape = readShape(call, constants, around + block.slice(0, call.start));
    if (!shape) continue;
    const wrapper = block.slice(Math.max(0, call.start - 60), call.start);
    const isGrown = /AddWithGrowing\($/.test(wrapper.trimEnd());
    const variable = /var (\w+) = $/.exec(wrapper)?.[1];
    shape.grows ||= isGrown || (variable && block.includes(`AddWithGrowing(${variable}`)) || undefined;
    shapes.push(shape);
  }
  for (const { name, args, start } of findCalls(block, /Add(?:Circle|Doughnut|Rectangle)SkillDecoration/)) {
    const before = around + block.slice(0, start);
    const kind = /Add(\w+)Skill/.exec(name)[1].toLowerCase();
    const first = /Connector/.test(resolve(args[4], before)) ? 6 : 5;
    const size = args.slice(first, first + (kind === "circle" ? 1 : 2)).map((arg) => calculate(arg, before));
    if (size.every((value) => value > 0)) shapes.push({ shape: kind, size, icon: constants.image(args.at(-1)), outline: true });
  }
  return { duration: duration && Math.round(duration), shapes };
}

export function readEffects(sources, constants) {
  const effects = {};
  for (const [name, guid] of constants.guids) effects[guid] ??= { name };
  for (const [name, radius] of Object.entries(DEIMOS_OILS)) {
    if (constants.guids.has(name)) effects[constants.guids.get(name)].skill = { duration: 1500, shapes: [{ shape: "circle", size: [radius], color: "#000000", opacity: 0.55, style: "oil" }] };
  }

  /* of several bosses of one fractal */
  const shared = new Map(sources.filter(({ path }) => /^LogLogic\/Fractals\/(?:FractalLogic|Nightmare\/Nightmare)\.cs$/.test(path)).flatMap(({ text }) => [...readHelpers(text)]));
  for (const { path, text: source } of sources) {
    const isPlayerSkill = path.startsWith("EIData/ProfHelpers");
    if (!isPlayerSkill && !path.startsWith("LogLogic")) continue;
    const text = isPlayerSkill ? source : inlineHelpers(source, shared);
    const constantsOfClass = [...text.matchAll(/^ {4}[\w ]*\bconst \w+ \w+ = [^;]+;/gm)].join("\n");
    for (const query of findCalls(text, /TryGetEffectEvents\w+/)) {
      /* the variables of the method around it */
      const around = constantsOfClass + text.slice(text.lastIndexOf("\n    }", query.start) + 1, query.end);
      const names = [...query.args.map((arg) => resolve(arg, around)).join(",").matchAll(/EffectGUIDs\.(\w+)/g)].map((match) => match[1]).filter((name) => constants.guids.has(name));
      const isCondition = /^\s*\)/.test(text.slice(query.end, query.end + 20));
      if (!isCondition) continue;
      const encounter = path.split("/").at(-1).replace(".cs", "");
      for (const name of names) {
        const look = readLook(chooseCase(blockAfter(text, query.end), name), constants, around);
        const effect = effects[constants.guids.get(name)];
        if (look.shapes.length === 0 || name in DEIMOS_OILS) continue;
        /* bosses can use the same effect with different sizes */
        if (isPlayerSkill) effect.skill ??= look;
        else (effect.encounters ??= {})[encounter] ??= look;
      }
    }
  }
  return effects;
}

function readSpeciesList(text, method, constants) {
  const start = text.indexOf(`${method}()`);
  if (start < 0) return [];
  const names = blockAfter(text, start).matchAll(/TargetID\.\w+/g);
  return [...new Set([...names].map((match) => constants.number(match[0])))].filter((id) => id > 0);
}

function readEncounters(sources, constants) {
  const logData = sources.find((source) => source.path.endsWith("ParsedData/LogData.cs")).text;
  const encounters = {};
  /* some cases first check if it is another boss, the one without a condition comes last */
  for (const match of logData.matchAll(/((?:case TargetID\.\w+:\s*)+)((?:(?!case TargetID\.)[^])*)/g)) {
    const className = [...match[2].matchAll(/return new (\w+)\(/g)].at(-1)?.[1];
    const source = sources.find(({ text }) => new RegExp(`class ${className}\\b`).test(text));
    if (!source) continue;
    const { text, path } = source;

    const [map] = findCalls(text, /new CombatReplayMap/);
    /* usually named after the map, but some bosses choose between several pictures before it */
    const imagesIn = (part) => [...part.matchAll(/\bCombatReplay\w+/g)].map((name) => name[0]).filter((name) => constants.images.has(name));
    const image = map && (imagesIn(text.slice(map.end, map.end + 700))[0] ?? imagesIn(text.slice(0, map.start))[0]);
    const [size, rect] = (map?.args ?? []).map((arg) => splitArguments(arg.replace(/^\(|\)$/g, "")).map(Number));
    const bosses = readSpeciesList(text, "GetSuccessCheckIDs", constants);
    const encounter = {
      key: className,
      folder: path.split("/").slice(1, -1).filter((part) => part !== "Bosses").join("/"),
      bosses: bosses.length > 0 ? bosses : undefined,
      targets: readSpeciesList(text, "GetTargetsIDs", constants),
      trash: readSpeciesList(text, "GetTrashMobsIDs", constants),
      friendly: readSpeciesList(text, "GetFriendlyNPCIDs", constants),
      arena: image && rect?.length === 4 && rect.every(Number.isFinite) ? { image: shortenUrl(constants.images.get(image)), size, rect } : undefined,
    };
    for (const { 0: name } of match[1].matchAll(/TargetID\.\w+/g)) {
      const id = constants.number(name);
      if (id > 0) encounters[id] ??= encounter;
    }
  }
  return encounters;
}

/** Everything that players can summon. What is neither an illusion nor a spirit is a pet or another minion. */
function readMinions(constants) {
  const prefix = "MinionID.";
  const kindOf = (name) => (/^(?:Clone|Illusionary)|Afterimage$/.test(name) ? "illusion" : /Spirit/.test(name) ? "spirit" : "pet");
  return Object.fromEntries([...constants.numbers].filter(([name, id]) => name.startsWith(prefix) && id > 0).map(([name, id]) => [id, kindOf(name.slice(prefix.length))]));
}

function readSpeciesIcons(sources, constants) {
  const { text } = sources.find((source) => source.path.endsWith("Images/ParserIcons.cs"));
  const icons = {};
  for (const match of text.matchAll(/\{\s*((?:TargetID|MinionID)\.\w+)\s*,\s*(\w+)\s*\}/g)) {
    const id = constants.number(match[1]);
    const icon = constants.image(match[2]);
    if (id > 0 && icon) icons[id] = icon;
  }
  return icons;
}

export function readEliteInsights(repository) {
  const sources = readSources(join(repository, PARSER_FOLDER));
  const constants = new Constants(sources);
  return {
    buffs: readBuffs(sources, constants),
    skillOverrides: readSkillOverrides(sources, constants),
    instantCasts: readInstantCasts(sources, constants),
    effects: readEffects(sources, constants),
    encounters: readEncounters(sources, constants),
    minions: readMinions(constants),
    speciesIcons: readSpeciesIcons(sources, constants),
  };
}
