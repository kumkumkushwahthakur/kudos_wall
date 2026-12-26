
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import KudosWall from "./pages/KudosWall";
import Leaderboard from "./pages/Leaderboard";
import Student from "./pages/Student";
import Profile from "./pages/Profile";
import UserProfile from "./pages/UserProfile";
import Notifications from "./pages/Notifications";

import Reports from "./pages/Reports";
import ManageCampuses from "./pages/ManageCampuses";
import ManageRoles from "./pages/ManageRoles";
import Digests from "./pages/Digests";

import Login from "./pages/Login";
import Signup from "./utils/Signup";

import "./pages/leaderboard.css";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          element={
            <ProtectedRoute
              allowedRoles={["member", "campus_admin", "org_admin"]}
            />
          }
        >
          <Route element={<Layout />}>
            <Route
              path="/"
              element={<Navigate to="/home" replace />}
            />

            <Route path="/home" element={<Home />} />
            <Route path="/kudos" element={<KudosWall />} />
            <Route path="/leaderboard" element={<Leaderboard />} />

            <Route path="/people" element={<Student />} />
            <Route path="/people/:userId" element={<UserProfile />} />

            <Route path="/profile" element={<Profile />} />
            <Route path="/notifications" element={<Notifications />} />

            <Route
              element={
                <ProtectedRoute
                  allowedRoles={["campus_admin", "org_admin"]}
                />
              }
            >
              <Route path="/reports" element={<Reports />} />
              <Route path="/digests" element={<Digests />} />
            </Route>

            <Route
              element={
                <ProtectedRoute allowedRoles={["org_admin"]} />
              }
            >
              <Route
                path="/manage-campuses"
                element={<ManageCampuses />}
              />

              <Route
                path="/manage-roles"
                element={<ManageRoles />}
              />
            </Route>
          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to="/home" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
