import { Platform } from "react-native";
import * as Store from "expo-secure-store";
import * as Tasks from "expo-task-manager";
import * as Background from "expo-background-task";
import { Pedometer } from "expo-sensors";
import type { Client } from "./client";
import { session } from "./session";

const key = "activity.owner",
  task = "fittrack.steps";
type Config = { owner: string; stride: number; sensor: boolean };
type Sample = {
  day: string;
  steps: number;
  observed_at: string;
  stride_cm: number;
  source: string;
  distance_m?: number;
  active_kcal?: number;
};
const count = "HKQuantityTypeIdentifierStepCount",
  distance = "HKQuantityTypeIdentifierDistanceWalkingRunning";
const local = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export async function active(): Promise<Config | null> {
  return JSON.parse((await Store.getItemAsync(key)) ?? "null");
}
let subscription: ReturnType<typeof Pedometer.watchStepCount> | undefined;
function watch(c: Config) {
  if (subscription || Platform.OS !== "android") return;
  let day = local(new Date()),
    last = 0;
  const stored = Store.getItem("walk." + c.owner);
  let total = stored?.startsWith(day) ? Number(stored.slice(11)) : 0;
  subscription = Pedometer.watchStepCount(({ steps }) => {
    const next = local(new Date());
    if (day !== next) {
      total = 0;
      day = next;
    }
    total += Math.max(0, steps - last);
    last = steps;
    Store.setItem("walk." + c.owner, day + " " + total);
  });
}
export async function disconnect() {
  const c = await active();
  subscription?.remove();
  subscription = undefined;
  await Store.deleteItemAsync(key);
  if (c)
    for (const prefix of ["walk.", "queue."])
      await Store.deleteItemAsync(prefix + c.owner);
  if (await Tasks.isTaskRegisteredAsync(task))
    await Background.unregisterTaskAsync(task);
}
export async function connect(api: Client, stride: number, sensor: boolean) {
  const { id } = await api.api<{ id: string }>("/users/me");
  if (sensor) {
    if (
      !(await Pedometer.isAvailableAsync()) ||
      !(await Pedometer.requestPermissionsAsync()).granted
    )
      throw Error("Bewegungszugriff fehlt.");
  } else if (Platform.OS === "ios") {
    const kit = await import("@kingstinct/react-native-healthkit");
    if (!kit.isHealthDataAvailable()) throw Error("HealthKit nicht verfügbar.");
    await kit.requestAuthorization({
      toRead: [count, distance, "HKQuantityTypeIdentifierActiveEnergyBurned"],
    });
  } else {
    const hc = await import("react-native-health-connect");
    if (!(await hc.initialize()))
      throw Error("Health Connect fehlt oder benötigt ein Update.");
    const granted = await hc.requestPermission([
      { accessType: "read", recordType: "Steps" },
      { accessType: "read", recordType: "Distance" },
      { accessType: "read", recordType: "ActiveCaloriesBurned" },
    ]);
    if (!granted.some((p) => p.recordType === "Steps"))
      throw Error("Bitte Schrittzugriff erlauben.");
    await hc
      .requestPermission([
        { accessType: "read", recordType: "BackgroundAccessPermission" },
      ])
      .catch(() => undefined);
  }
  const config = { owner: id, stride, sensor };
  await Store.setItemAsync(key, JSON.stringify(config));
  if (sensor) watch(config);
  if (!(await Tasks.isTaskRegisteredAsync(task)))
    await Background.registerTaskAsync(task, { minimumInterval: 60 }).catch(
      () => undefined,
    );
}
async function read(c: Config, startDate: Date, endDate: Date) {
  if (c.sensor) {
    if (Platform.OS === "ios")
      return await Pedometer.getStepCountAsync(startDate, endDate);
    watch(c);
    const value = Store.getItem("walk." + c.owner);
    return value?.startsWith(local(startDate))
      ? { steps: Number(value.slice(11)) }
      : null;
  }
  if (Platform.OS === "ios") {
    const kit = await import("@kingstinct/react-native-healthkit");
    const filter = { date: { startDate, endDate } };
    const n = await kit.queryStatisticsForQuantity(count, ["cumulativeSum"], {
      filter,
      unit: "count",
    });
    if (!n.sumQuantity) return null;
    const m = await kit
      .queryStatisticsForQuantity(distance, ["cumulativeSum"], {
        filter,
        unit: "m",
      })
      .catch(() => null);
    return {
      active_kcal: (
        await kit
          .queryStatisticsForQuantity(
            "HKQuantityTypeIdentifierActiveEnergyBurned",
            ["cumulativeSum"],
            { filter, unit: "kcal" },
          )
          .catch(() => null)
      )?.sumQuantity?.quantity,
      steps: Math.round(n.sumQuantity.quantity),
      distance_m: m?.sumQuantity?.quantity,
    };
  }
  const hc = await import("react-native-health-connect");
  if (!(await hc.initialize())) throw Error("Health Connect nicht verfügbar.");
  const timeRangeFilter = {
    operator: "between" as const,
    startTime: startDate.toISOString(),
    endTime: endDate.toISOString(),
  };
  const n = await hc.aggregateRecord({ recordType: "Steps", timeRangeFilter });
  if (n.COUNT_TOTAL == null || (!n.COUNT_TOTAL && !n.dataOrigins?.length))
    return null;
  const m = await hc
    .aggregateRecord({ recordType: "Distance", timeRangeFilter })
    .catch(() => null);
  return {
    steps: n.COUNT_TOTAL,
    active_kcal: (
      await hc
        .aggregateRecord({
          recordType: "ActiveCaloriesBurned",
          timeRangeFilter,
        })
        .catch(() => null)
    )?.ACTIVE_CALORIES_TOTAL?.inKilocalories,
    distance_m: m?.DISTANCE?.inMeters || undefined,
  };
}
let running = false;
export async function synchronize(api: Client, days = 2) {
  if (Platform.OS === "web" || running) return;
  running = true;
  try {
    const c = await active();
    if (!c) return;
    const queue = "queue." + c.owner;
    const batch: Record<string, Sample> = JSON.parse(
      (await Store.getItemAsync(queue)) ?? "{}",
    );
    const now = new Date();
    for (
      let i = 0;
      i < (c.sensor && Platform.OS === "android" ? 1 : days);
      i++
    ) {
      const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - i,
      );
      const end = i
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1)
        : now;
      const result = await read(c, start, end);
      if (result)
        batch[local(start)] = {
          day: local(start),
          ...result,
          stride_cm: c.stride,
          observed_at: now.toISOString(),
          source: c.sensor
            ? "pedometer"
            : Platform.OS === "ios"
              ? "healthkit"
              : "health_connect",
        };
    }
    if ((await active())?.owner !== c.owner) return;
    const samples = Object.values(batch)
      .sort((a, b) => b.day.localeCompare(a.day))
      .slice(0, 30);
    if (!samples.length)
      return "Keine Messwerte. Bitte Daten und Berechtigungen prüfen.";
    await Store.setItemAsync(
      queue,
      JSON.stringify(Object.fromEntries(samples.map((x) => [x.day, x]))),
    );
    const user = await api.api<{ id: string }>("/users/me");
    if (user.id !== c.owner || (await active())?.owner !== c.owner) return;
    let updated = 0;
    for (let i = 0; i < samples.length; i += 31) {
      updated += (
        await api.api<{ updated: number }>(
          "/daily/sync/steps",
          "POST",
          samples.slice(i, i + 31),
        )
      ).updated;
    }
    await Store.deleteItemAsync(queue);
    return (
      updated + " Tageswerte aktualisiert. Manuelle Einträge bleiben erhalten."
    );
  } finally {
    running = false;
  }
}
if (Platform.OS !== "web")
  Tasks.defineTask(task, async () => {
    try {
      const api = session(() => {});
      await api.restore();
      await synchronize(api);
      return Background.BackgroundTaskResult.Success;
    } catch {
      return Background.BackgroundTaskResult.Failed;
    }
  });
