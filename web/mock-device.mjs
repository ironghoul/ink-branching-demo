export function createMockDevice(scenario) {
  if (!Number.isInteger(scenario.batteryPercent) || scenario.batteryPercent < 0 || scenario.batteryPercent > 100) {
    throw new Error("Battery percentage must be an integer from 0 to 100.");
  }
  if (typeof scenario.connectionOk !== "boolean" || typeof scenario.motorLog !== "string") {
    throw new Error("A scenario needs a boolean connection result and a motor-log string.");
  }
  const { batteryPercent, connectionOk, motorLog } = scenario;
  const calls = { battery: 0, connection: 0, motor: 0 };

  return {
    calls,
    readBattery() {
      calls.battery += 1;
      return batteryPercent;
    },
    readConnection() {
      calls.connection += 1;
      return connectionOk;
    },
    readMotorLog() {
      calls.motor += 1;
      return motorLog;
    },
  };
}
