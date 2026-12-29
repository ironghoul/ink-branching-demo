import { Story } from "./vendor/ink.mjs";

export const scenarios = [
  { name: "Case A", batteryPercent: 10, connectionOk: false },
  { name: "Case B", batteryPercent: 10, connectionOk: true },
  { name: "Case C", batteryPercent: 80, connectionOk: false },
  { name: "Case D", batteryPercent: 80, connectionOk: true },
];

export function createSession(compiledStory, scenario) {
  const story = new Story(compiledStory);
  story.variablesState["battery_percent"] = scenario.batteryPercent;
  story.variablesState["connection_ok"] = scenario.connectionOk;
  return story;
}
