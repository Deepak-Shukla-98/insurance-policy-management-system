import { exec } from "node:child_process";

const CPU_THRESHOLD = 70;
const CHECK_INTERVAL = 5000;
const REQUIRED_CONSECUTIVE_BREACHES = 3;

let previousCpuUsage = process.cpuUsage();
let previousTimestamp = process.hrtime.bigint();
let consecutiveBreaches = 0;
let restartTriggered = false;

const restartApplication = () => {
  if (restartTriggered) {
    return;
  }

  restartTriggered = true;

  console.warn("CPU threshold exceeded. Restarting application through PM2.");

  exec("npx pm2 restart insurance-policy-api", (error, stdout, stderr) => {
    if (error) {
      restartTriggered = false;
      console.error("PM2 restart failed:", error.message);
      return;
    }

    console.log("PM2 restart initiated:", stdout);

    if (stderr) {
      console.error("PM2 restart warning:", stderr);
    }
  });
};

const checkCpuUsage = () => {
  const currentCpuUsage = process.cpuUsage();
  const currentTimestamp = process.hrtime.bigint();

  const elapsedMicroseconds =
    Number(currentTimestamp - previousTimestamp) / 1000;

  const cpuUsedMicroseconds =
    currentCpuUsage.user -
    previousCpuUsage.user +
    currentCpuUsage.system -
    previousCpuUsage.system;

  const cpuPercentage = (cpuUsedMicroseconds / elapsedMicroseconds) * 100;

  previousCpuUsage = currentCpuUsage;
  previousTimestamp = currentTimestamp;

  console.log(`Node.js process CPU usage: ${cpuPercentage.toFixed(2)}%`);

  if (cpuPercentage >= CPU_THRESHOLD) {
    consecutiveBreaches += 1;

    console.warn(
      `CPU threshold breached (${consecutiveBreaches}/${REQUIRED_CONSECUTIVE_BREACHES})`,
    );

    if (consecutiveBreaches >= REQUIRED_CONSECUTIVE_BREACHES) {
      restartApplication();
    }

    return;
  }

  consecutiveBreaches = 0;
};

const startCpuMonitor = () => {
  console.log("CPU monitor started");
  console.log(`CPU threshold: ${CPU_THRESHOLD}%`);

  setInterval(checkCpuUsage, CHECK_INTERVAL);
};

export default startCpuMonitor;
