import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Story } from "../web/vendor/ink.mjs";
import { scenarios, createSession } from "../web/session.mjs";
import { createMockDevice } from "../web/mock-device.mjs";

const compiledStory = JSON.parse(readFileSync(new URL("../web/story.json", import.meta.url), "utf8"));
const expectedOutcomes = ["low_battery_and_lost_connection", "low_battery", "lost_connection", "motor_blocked", "motor_driver_error", "not_identified"];
const orders = [["Check the battery", "Check the connection"], ["Check the connection", "Check the battery"]];

function drain(story) {
  let text = "";
  while (story.canContinue) text += story.Continue();
  return text;
}
function choices(story) { return story.currentChoices.map(choice => choice.text); }
function choose(story, text) {
  const choice = story.currentChoices.find(choice => choice.text === text);
  assert.ok(choice, `Expected choice: ${text}; received ${choices(story).join(", ")}`);
  story.ChooseChoiceIndex(choice.index);
  return drain(story);
}
function assertFresh(story) {
  assert.equal(story.allowExternalFunctionFallbacks, false);
  assert.equal(story.variablesState["battery_percent"], -1);
  assert.equal(story.variablesState["connection_ok"], false);
  assert.equal(story.variablesState["motor_log"], "");
  for (const flag of ["battery_checked", "connection_checked", "motor_checked"]) assert.equal(story.variablesState[flag], false);
  assert.equal(story.variablesState["outcome"], "");
}

test("the six published fixtures have the intended independent inputs", () => {
  assert.deepEqual(scenarios.map(({ batteryPercent, connectionOk, motorLog }) => [batteryPercent, connectionOk, motorLog]), [
    [10, false, "OK"], [10, true, "OK"], [80, false, "OK"], [80, true, "MOTOR_BLOCKED"], [80, true, "MOTOR_DRIVER_ERROR"], [80, true, "OK"],
  ]);
});

for (const [index, scenario] of scenarios.entries()) {
  for (const order of orders) {
    test(`${scenario.name}: ${order.join(" -> ")}`, () => {
      const device = createMockDevice(scenario);
      const story = createSession(compiledStory, scenario, device);
      assertFresh(story);
      assert.deepEqual(device.calls, { battery: 0, connection: 0, motor: 0 });
      drain(story);
      assert.deepEqual(choices(story), ["Check the battery", "Check the connection"]);
      assert.deepEqual(device.calls, { battery: 0, connection: 0, motor: 0 }, "rendering must not perform checks");
      choose(story, order[0]);
      const batteryFirst = order[0] === "Check the battery";
      assert.deepEqual(choices(story), [order[1]], "diagnosis and motor evidence remain blocked after one check");
      assert.equal(story.variablesState["battery_checked"], batteryFirst);
      assert.equal(story.variablesState["connection_checked"], !batteryFirst);
      assert.equal(story.variablesState["battery_percent"], batteryFirst ? scenario.batteryPercent : -1);
      assert.equal(story.variablesState["connection_ok"], batteryFirst ? false : scenario.connectionOk);
      assert.deepEqual(device.calls, { battery: Number(batteryFirst), connection: Number(!batteryFirst), motor: 0 });
      choose(story, order[1]);
      assert.equal(story.variablesState["battery_checked"], true);
      assert.equal(story.variablesState["connection_checked"], true);
      assert.equal(story.variablesState["battery_percent"], scenario.batteryPercent);
      assert.equal(story.variablesState["connection_ok"], scenario.connectionOk);
      assert.equal(story.variablesState["motor_checked"], false);
      assert.equal(story.variablesState["motor_log"], "");
      assert.equal(story.variablesState["outcome"], "");
      assert.deepEqual(device.calls, { battery: 1, connection: 1, motor: 0 });
      const motorNeeded = index >= 3;
      if (motorNeeded) {
        assert.deepEqual(choices(story), ["Read motor log"]);
        choose(story, "Read motor log");
        assert.equal(story.variablesState["motor_checked"], true);
        assert.equal(story.variablesState["motor_log"], scenario.motorLog);
      }
      assert.deepEqual(choices(story), ["Show diagnosis"], "completed checks cannot repeat");
      assert.equal(story.variablesState["outcome"], "", "diagnosis is made only when selected");
      const ending = choose(story, "Show diagnosis");
      assert.equal(story.variablesState["outcome"], expectedOutcomes[index]);
      assert.equal(ending.split("Investigation complete.").length - 1, 1);
      assert.deepEqual(choices(story), []);
      assert.equal(story.canContinue, false);
      assert.deepEqual(device.calls, { battery: 1, connection: 1, motor: Number(motorNeeded) });
      assert.equal(drain(story), "");
      assert.deepEqual(device.calls, { battery: 1, connection: 1, motor: Number(motorNeeded) }, "draining an ending cannot repeat a read");
    });
  }
}

test("fresh sessions reset progress and isolate mock calls across restarts and fixture changes", () => {
  const oldDevice = createMockDevice(scenarios[3]);
  const previous = createSession(compiledStory, scenarios[3], oldDevice);
  drain(previous);
  choose(previous, "Check the battery");
  choose(previous, "Check the connection");
  choose(previous, "Read motor log");
  choose(previous, "Show diagnosis");
  for (const scenario of [scenarios[3], ...scenarios]) {
    const device = createMockDevice(scenario);
    const fresh = createSession(compiledStory, scenario, device);
    assertFresh(fresh);
    drain(fresh);
    assert.deepEqual(choices(fresh), ["Check the battery", "Check the connection"]);
    assert.deepEqual(device.calls, { battery: 0, connection: 0, motor: 0 });
    choose(fresh, "Check the battery");
    assert.equal(fresh.variablesState["battery_percent"], scenario.batteryPercent);
    assert.equal(fresh.variablesState["connection_checked"], false);
    assert.deepEqual(device.calls, { battery: 1, connection: 0, motor: 0 });
    assert.deepEqual(oldDevice.calls, { battery: 1, connection: 1, motor: 1 });
    assert.equal(previous.variablesState["outcome"], "motor_blocked");
  }
});

test("the default createSession mock handles selected checks with fallbacks disabled", () => {
  const story = createSession(compiledStory, scenarios[1]);
  assertFresh(story);
  drain(story);
  choose(story, "Check the battery");
  choose(story, "Check the connection");
  choose(story, "Show diagnosis");
  assert.equal(story.variablesState["outcome"], "low_battery");
});

for (const batteryPercent of [19, 20, 21]) {
  test(`low-battery threshold boundary: ${batteryPercent}%`, () => {
    const scenario = { batteryPercent, connectionOk: true, motorLog: "OK" };
    const device = createMockDevice(scenario);
    const story = createSession(compiledStory, scenario, device);
    drain(story);
    choose(story, "Check the battery");
    choose(story, "Check the connection");
    assert.deepEqual(choices(story), [batteryPercent < 20 ? "Show diagnosis" : "Read motor log"]);
    if (batteryPercent >= 20) choose(story, "Read motor log");
    choose(story, "Show diagnosis");
    assert.equal(story.variablesState["outcome"], batteryPercent < 20 ? "low_battery" : "not_identified");
    assert.equal(device.calls.motor, Number(batteryPercent >= 20));
  });
}

test("explicit preview fallbacks supply case D without host bindings", () => {
  const story = new Story(compiledStory);
  story.allowExternalFunctionFallbacks = true;
  drain(story);
  choose(story, "Check the battery");
  choose(story, "Check the connection");
  assert.equal(story.variablesState["battery_percent"], 80);
  assert.equal(story.variablesState["connection_ok"], true);
  assert.deepEqual(choices(story), ["Read motor log"]);
  choose(story, "Read motor log");
  assert.equal(story.variablesState["motor_log"], "MOTOR_BLOCKED");
  choose(story, "Show diagnosis");
  assert.equal(story.variablesState["outcome"], "motor_blocked");
});

test("missing host bindings fail when preview fallbacks are disabled", () => {
  const story = new Story(compiledStory);
  story.allowExternalFunctionFallbacks = false;
  assert.throws(() => story.ValidateExternalBindings(), /external|bound|binding/i);
});

test("mock readings are fixed at creation and calls are counted individually", () => {
  const inputs = { batteryPercent: 51, connectionOk: true, motorLog: "OK" };
  const device = createMockDevice(inputs);
  inputs.batteryPercent = 1;
  inputs.connectionOk = false;
  inputs.motorLog = "MOTOR_BLOCKED";
  assert.deepEqual(device.calls, { battery: 0, connection: 0, motor: 0 });
  assert.equal(device.readBattery(), 51);
  assert.equal(device.readConnection(), true);
  assert.equal(device.readMotorLog(), "OK");
  assert.deepEqual(device.calls, { battery: 1, connection: 1, motor: 1 });
});

test("mock device rejects invalid reading types and percentages", () => {
  const valid = { batteryPercent: 80, connectionOk: true, motorLog: "OK" };
  for (const batteryPercent of [-1, 101, 2.5, NaN, Infinity, "80", null]) {
    assert.throws(() => createMockDevice({ ...valid, batteryPercent }), `invalid battery: ${batteryPercent}`);
  }
  for (const connectionOk of [0, 1, "true", null, undefined]) {
    assert.throws(() => createMockDevice({ ...valid, connectionOk }), `invalid connection: ${connectionOk}`);
  }
  for (const motorLog of [1, true, null, undefined]) {
    assert.throws(() => createMockDevice({ ...valid, motorLog }), `invalid log: ${motorLog}`);
  }
  for (const batteryPercent of [0, 100]) assert.doesNotThrow(() => createMockDevice({ ...valid, batteryPercent }));
});

test("a host read failure surfaces rather than falling back to preview data", () => {
  const device = createMockDevice(scenarios[3]);
  device.readBattery = () => { throw new Error("mock sensor unavailable"); };
  const story = createSession(compiledStory, scenarios[3], device);
  drain(story);
  assert.throws(() => choose(story, "Check the battery"), /mock sensor unavailable/);
  assert.equal(story.variablesState["battery_checked"], false);
  assert.equal(story.variablesState["battery_percent"], -1);
});
