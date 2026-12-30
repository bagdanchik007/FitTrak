import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
export type Routes = {
  Übersicht: undefined;
  Profil: undefined;
  Fortschritt: undefined;
  Ziele: undefined;
  Körpergewicht: undefined;
  Tagebuch: undefined;
  Hinweise: undefined;
  Coach: undefined;
  Schritte: undefined;
  Ernährung: undefined;
  Training: undefined;
  Übungen: { id: string } | undefined;
  Pläne: undefined;
  Live: undefined;
  Protokoll:
    | { title: string; sets: { id: string; reps: string }[] }
    | undefined;
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();

export type GuestRoutes = {
  Willkommen: undefined;
  Zugang: { register: boolean };
};
