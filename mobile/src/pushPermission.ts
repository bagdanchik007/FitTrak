type Notifications = Pick<
  typeof import("expo-notifications"),
  | "setNotificationChannelAsync"
  | "AndroidImportance"
  | "getPermissionsAsync"
  | "requestPermissionsAsync"
  | "getExpoPushTokenAsync"
>;
export async function pushToken(
  projectId: string | undefined,
  physical: boolean,
  android: boolean,
  load: () => Promise<Notifications>,
) {
  if (!projectId || !physical)
    throw Error(
      "Push benötigt ein echtes Gerät und einen eingerichteten EAS-Build.",
    );
  const notifications = await load();
  if (android)
    await notifications.setNotificationChannelAsync("fitness", {
      name: "FitTrack",
      importance: notifications.AndroidImportance.DEFAULT,
    });
  const permission = await notifications.getPermissionsAsync();
  if (
    !permission.granted &&
    (!permission.canAskAgain ||
      !(await notifications.requestPermissionsAsync()).granted)
  )
    throw Error(
      "Benachrichtigungen bitte in den Systemeinstellungen erlauben.",
    );
  return (await notifications.getExpoPushTokenAsync({ projectId })).data;
}
