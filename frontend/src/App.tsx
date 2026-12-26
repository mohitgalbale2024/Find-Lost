import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/common/ProtectedRoute";
import { PageLoader } from "@/components/ui/spinner";

// Route-level code-splitting keeps the initial bundle small.
const Landing = lazy(() => import("@/pages/Landing"));
const HowItWorks = lazy(() => import("@/pages/HowItWorks"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const BrowseItems = lazy(() =>
  import("@/pages/BrowseItems").then((m) => ({ default: m.BrowseItems }))
);
const ItemDetails = lazy(() => import("@/pages/ItemDetails"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const Dashboard = lazy(() => import("@/pages/Dashboard"));
const ReportItem = lazy(() => import("@/pages/ReportItem").then((m) => ({ default: m.ReportItem })));
const MyReports = lazy(() => import("@/pages/MyReports"));
const Matches = lazy(() => import("@/pages/Matches"));
const MatchDetails = lazy(() => import("@/pages/MatchDetails"));
const Claims = lazy(() => import("@/pages/Claims"));
const Notifications = lazy(() => import("@/pages/Notifications"));
const Profile = lazy(() => import("@/pages/Profile"));

const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("@/pages/admin/AdminUsers"));
const AdminItems = lazy(() => import("@/pages/admin/AdminItems"));
const AdminClaims = lazy(() => import("@/pages/admin/AdminClaims"));

/** Resolves the edit route param into the shared report form in edit mode. */
function EditReport() {
  const { id } = useParams();
  return <ReportItem type="lost" editId={id} />;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public site */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/lost" element={<BrowseItems type="lost" />} />
          <Route path="/found" element={<BrowseItems type="found" />} />
          <Route path="/items/:id" element={<ItemDetails />} />

          {/* Auth pages (redirect when already signed in) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Route>

        {/* Authenticated app */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/report/lost" element={<ReportItem type="lost" />} />
            <Route path="/report/found" element={<ReportItem type="found" />} />
            <Route path="/report/edit/:id" element={<EditReport />} />
            <Route path="/my-reports" element={<MyReports />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/matches/:id" element={<MatchDetails />} />
            <Route path="/claims" element={<Claims />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />

            {/* Admin (role-guarded) */}
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/reports" element={<AdminItems />} />
              <Route path="/admin/claims" element={<AdminClaims />} />
            </Route>
          </Route>
        </Route>

        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
