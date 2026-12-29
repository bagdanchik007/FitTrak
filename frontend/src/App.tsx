import { LanguageProvider } from "./components/Language";
import { Progress } from "./pages/Progress";
import { Daily } from "./pages/Daily";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Goals } from "./pages/Goals";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Notifications } from "./pages/Notifications";
import { BodyWeight } from "./pages/BodyWeight";
import { Coach } from "./pages/Coach";
import { Activity } from "./pages/Activity";
import { Templates } from "./pages/Templates";
import { Exercises } from "./pages/Exercises";
import { Journal } from "./pages/Journal";
import { LiveSession } from "./pages/LiveSession";
import { Preferences } from "./pages/Preferences";
import { Streaks } from "./pages/Streaks";
import { Register } from "./pages/Register";
import { Workouts } from "./pages/Workouts";
import { Calculators } from "./pages/Calculators";

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="progress" element={<Progress />} />
            <Route path="steps" element={<Daily steps />} />
            <Route path="nutrition" element={<Daily />} />
            <Route path="workouts" element={<Workouts />} />
            <Route path="calculators" element={<Calculators />} />
            <Route path="goals" element={<Goals />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="streaks" element={<Streaks />} />
            <Route path="live" element={<LiveSession />} />
            <Route path="journal" element={<Journal />} />
            <Route path="body-weight" element={<BodyWeight />} />
            <Route path="exercises" element={<Exercises />} />
            <Route path="preferences" element={<Preferences />} />
            <Route path="coach" element={<Coach />} />
            <Route path="templates" element={<Templates />} />
            <Route path="activity" element={<Activity />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}
