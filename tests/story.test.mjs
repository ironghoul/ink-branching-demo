import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scenarios, createSession } from "../web/session.mjs";

const compiledStory = JSON.parse(readFileSync(new URL("../web/story.json", import.meta.url), "utf8"));
const expectedOutcomes = ["low_battery_and_lost_connection", "low_battery", "lost_connection", "not_identified"];

function drain(story) {
  let text = "";
  while (story.canContinue) text += story.Continue();
  return text;
}

function choose(story, text) {
  const choice = story.currentChoices.find(choice => choice.text === text);
  assert.ok(choice, `Expected choice: ${text}`);
  story.ChooseChoiceIndex(choice.index);
  return drain(story);
}

for (const [index, scenario] of scenarios.entries()) {
  for (const order of [["Check the battery", "Check the connection"], ["Check the connection", "Check the battery"]]) {
    test(`${scenario.name}: ${order.join(" -> ")}`, () => {
      const story = createSession(compiledStory, scenario);
      assert.equal(story.variablesState["battery_checked"], false);
      assert.equal(story.variablesState["connection_checked"], false);
      drain(story);
      assert.deepEqual(story.currentChoices.map(choice => choice.text), ["Check the battery", "Check the connection"]);
      const firstText = choose(story, order[0]);
      assert.deepEqual(story.currentChoices.map(choice => choice.text), [order[1]]);
      assert.equal(story.variablesState["battery_checked"], order[0] === "Check the battery");
      assert.equal(story.variablesState["connection_checked"], order[0] === "Check the connection");
      const secondText = choose(story, order[1]);
      const readings = firstText + secondText;
      assert.ok(readings.includes(`battery ${scenario.batteryPercent}%.`));
      assert.ok(readings.includes(`connection ${scenario.connectionOk ? "active" : "inactive"}.`));
      assert.deepEqual(story.currentChoices.map(choice => choice.text), ["Show diagnosis"]);
      assert.equal(story.variablesState["outcome"], "");
      const ending = choose(story, "Show diagnosis");
      assert.equal(story.variablesState["outcome"], expectedOutcomes[index]);
      assert.equal(ending.split("Investigation complete.").length - 1, 1);
      assert.equal(story.currentChoices.length, 0);
    });
  }
}

test("a fresh session resets progress and uses the selected inputs", () => {
  const previous = createSession(compiledStory, scenarios[0]);
  drain(previous);
  choose(previous, "Check the battery");
  choose(previous, "Check the connection");
  choose(previous, "Show diagnosis");
  for (const scenario of scenarios) {
    const fresh = createSession(compiledStory, scenario);
    assert.equal(fresh.variablesState["battery_checked"], false);
    assert.equal(fresh.variablesState["connection_checked"], false);
    assert.equal(fresh.variablesState["outcome"], "");
    assert.equal(fresh.variablesState["battery_percent"], scenario.batteryPercent);
    assert.equal(fresh.variablesState["connection_ok"], scenario.connectionOk);
    drain(fresh);
    assert.equal(fresh.currentChoices.length, 2);
  }
});
