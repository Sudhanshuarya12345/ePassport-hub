import { useAuth } from "../context/AuthContext";
import UserDashboard from "../components/dashboard/UserDashboard";
import AdminDashboard from "../components/dashboard/AdminDashboard";
import OfficerDashboard from "../components/dashboard/OfficerDashboard";

function DashboardPage() {
  const { user } = useAuth();
  
  if (user?.role === "superadmin") {
     return <AdminDashboard />;
  }
  if (user?.role === "officer") {
     return <OfficerDashboard />;
  }

  return <UserDashboard />;
}

export default DashboardPage;
