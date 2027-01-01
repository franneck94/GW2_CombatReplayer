import { expect, it } from "vitest";
// @ts-expect-error the scripts are plain JavaScript
import { readEffects } from "../scripts/lib/elite-insights.mjs";

const constants = {
  guids: new Map([["Small", "S"], ["Big", "B"]]),
  color: (text?: string) => ({ "Colors.Red": "#ff0000", "Colors.Green": "#00ff00" })[text ?? ""],
  image: () => "icon",
};

/** What is read for the effect from a boss with this code, in the layout of Elite Insights */
function read(body: string, helper = "", effect = "S") {
  const text = `class Boss\n{\n    private const uint Inner = 40;\n${helper}\n    void Compute()\n    {\n${body}\n    }\n}`;
  return readEffects([{ path: "LogLogic/Boss.cs", text }], constants)[effect].encounters?.Boss;
}
const query = (body: string, guid = "EffectGUIDs.Small") => `if (TryGetEffectEventsByGUID(${guid}, out var effects))\n{\nforeach (var effect in effects)\n{\n${body}\n}\n}`;
const circle = (size: string, lifespan = "lifespan", color = "Colors.Red", connector = "new PositionConnector(effect.Position)") => `decorations.Add(new CircleDecoration(${size}, ${lifespan}, ${color}, 0.2, ${connector}));`;

it("follows a connector and a calculated size that are kept in variables", () => {
  expect(read(query(`uint radius = Inner + 2 * 30;\nvar connector = new AgentConnector(target);\n${circle("radius", "lifespan", "Colors.Red", "connector")}`))?.shapes).toMatchObject([{ size: [100], onAgent: true, color: "#ff0000" }]);
});

it("marks a size that depends on the scale of the effect", () => {
  expect(read(query(`uint radius = (uint)(effect.Scale * 160);\n${circle("radius")}`))?.shapes).toMatchObject([{ size: [160], scaled: true }]);
});

it("reads functions that draw, with the arguments of their call", () => {
  const helper = `    void AddRing(Effects effects, uint radius, bool isGood)\n    {\n${"foreach (var effect in effects) {"}\nColor color = isGood ? Colors.Green : Colors.Red;\n${circle("radius", "(effect.Time - 250, effect.Time)", "color")}\n}\n    }`;
  expect(read(query("AddRing(effects, 180, true);"), helper)?.shapes).toMatchObject([{ size: [180], color: "#00ff00", before: 250 }]);
});

it("takes the case of each effect, and nothing if the size depends on something else", () => {
  const sizes = (on: string, names: string[]) => query(`uint radius = 0;\nswitch (${on})\n{\n${names.map((name, index) => `case ${name}:\nradius = ${(index + 1) * 100};\nbreak;`).join("\n")}\n}\n${circle("radius")}`, "[EffectGUIDs.Small, EffectGUIDs.Big]");
  const byEffect = sizes("effect.GUIDEvent.GUID", ["var a when a == EffectGUIDs.Small", "var b when b == EffectGUIDs.Big"]);
  expect([read(byEffect)?.shapes[0].size, read(byEffect, "", "B")?.shapes[0].size]).toEqual([[100], [200]]);
  expect(read(sizes("cast.SkillID", ["One", "Two"]))).toBeUndefined();
});

it("turns the y axis of an offset, and knows what points where its maker looks", () => {
  const line = (offset: string, angle: string) => query(`var connector = new PositionConnector(effect.Position).WithOffset(${offset}, true);\ndecorations.Add(new RectangleDecoration(80, 360, lifespan, Colors.Red, 0.2, connector).UsingRotationConnector(new AngleConnector(${angle})));`);
  expect(read(line("new(0f, 360 / 2f, 0f)", "effect.Rotation.Z + 90"))?.shapes).toMatchObject([{ offset: [0, -180], turn: 90 }]);
  expect(read(line("new(40, 0, 0)", "facing.Value"))?.shapes).toMatchObject([{ offset: [40, 0], heading: "facing" }]);
});
