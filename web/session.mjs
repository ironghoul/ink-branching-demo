import { Story } from "./vendor/ink.mjs";
import { createMockDevice } from "./mock-device.mjs";

export const scenarios = [
  { name: "Case A", batteryPercent: 10, connectionOk: false, motorLog: "OK" },
  { name: "Case B", batteryPercent: 10, connectionOk: true, motorLog: "OK" },
  { name: "Case C", batteryPercent: 80, connectionOk: false, motorLog: "OK" },
  { name: "Case D", batteryPercent: 80, connectionOk: true, motorLog: "MOTOR_BLOCKED" },
  { name: "Case E", batteryPercent: 80, connectionOk: true, motorLog: "MOTOR_DRIVER_ERROR" },
  { name: "Case F", batteryPercent: 80, connectionOk: true, motorLog: "OK" },
];

export function createSession(compiledStory, scenario, device = createMockDevice(scenario)) {
  const story = new Story(compiledStory);
  story.allowExternalFunctionFallbacks = false;
  story.BindExternalFunction("read_battery", device.readBattery);
  story.BindExternalFunction("read_connection", device.readConnection);
  story.BindExternalFunction("read_motor_log", device.readMotorLog);
  story.ValidateExternalBindings();
  return story;
}
