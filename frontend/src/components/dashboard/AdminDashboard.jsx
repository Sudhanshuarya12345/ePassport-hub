import { useEffect, useState } from "react";
import { StaggerContainer, FadeIn } from "../ui/Motion";
import GlassCard from "../ui/GlassCard";
import Button from "../ui/Button";
import { Shield, Users, FileText, Ban, CheckCircle, Search, AlertTriangle } from "lucide-react";
import { getUsersApi, blockUserApi, unblockUserApi, changeUserRoleApi, getAuditLogsApi, deleteUserApi } from "../../services/adminService";
import { useAuth } from "../../context/AuthContext";

function AdminDashboard() {
  const { user } = useAuth();
  const [usersList, setUsersList] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

   const getRoleOptions = (currentRole) => {
      if (currentRole === "officer") return ["officer", "superadmin"];
      if (currentRole === "superadmin") return ["superadmin", "officer"];
      return ["user"];
   };

  // Modal
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [blockReason, setBlockReason] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [uRes, lRes] = await Promise.all([getUsersApi(), getAuditLogsApi()]);
      setUsersList(uRes.data.data || []);
      setLogs(lRes.data.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData() }, []);

  const handleBlock = async () => {
    try {
       await blockUserApi(selectedUser._id, blockReason || "Manual block by Super Admin");
       setShowBlockModal(false);
       setBlockReason("");
       loadData();
    } catch (error) {
       alert(error?.response?.data?.message || "Failed to block user.");
    }
  };

  const handleUnblock = async (id) => {
    try {
       await unblockUserApi(id);
       loadData();
    } catch (error) {
       alert(error?.response?.data?.message || "Failed to unblock user.");
    }
  };

  const handleRoleChange = async (id, newRole) => {
     try {
       if(!window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) return;
       await changeUserRoleApi(id, newRole);
       loadData();
     } catch (error) {
        alert(error?.response?.data?.message || "Failed to change role.");
     }
  };

  const handleDelete = async (id) => {
     try {
       if(!window.confirm(`Are you sure you want to permanently delete this user? This cannot be undone.`)) return;
       await deleteUserApi(id);
       loadData();
     } catch (error) {
        alert(error?.response?.data?.message || "Failed to delete user.");
     }
  };

  return (
    <StaggerContainer className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-text-primary flex items-center gap-2">
              <Shield className="text-purple-600" />
              Super Admin Console
            </h1>
            <p className="mt-1 text-sm text-text-secondary">System configuration, users, and audit logs.</p>
          </div>
        </div>
      </FadeIn>

      <div className="grid lg:grid-cols-3 gap-6">
         {/* Left Side: Users */}
         <FadeIn className="lg:col-span-2 space-y-6">
            <GlassCard hover={false} className="p-6">
               <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                 <Users size={18} className="text-primary-600" />
                 User Management
               </h2>
               
               <div className="overflow-x-auto">
                 <table className="w-full text-left text-sm">
                   <thead className="border-b border-border bg-surface-subtle">
                      <tr>
                         <th className="px-4 py-3 font-semibold text-text-secondary">User</th>
                         <th className="px-4 py-3 font-semibold text-text-secondary">Role</th>
                         <th className="px-4 py-3 font-semibold text-text-secondary">Status</th>
                         <th className="px-4 py-3 font-semibold text-text-secondary">Actions</th>
                      </tr>
                   </thead>
                   <tbody>
                      {usersList.map((u) => (
                         <tr key={u._id} className="border-b border-border last:border-0 hover:bg-surface-subtle/50 transition">
                            <td className="px-4 py-3">
                               <p className="font-semibold text-text-primary">{u.name}</p>
                               <p className="text-xs text-text-muted">{u.email}</p>
                            </td>
                            <td className="px-4 py-3">
                                              {(() => {
                                                 const roleOptions = getRoleOptions(u.role);
                                                 const isRoleLocked = u._id === user._id || u.role === "user";
                                                 return (
                               <select 
                                 className="text-xs bg-surface border border-border rounded-md px-2 py-1"
                                 value={u.role}
                                 onChange={(e) => handleRoleChange(u._id, e.target.value)}
                                                 disabled={isRoleLocked}
                                                 title={u.role === "user" ? "Normal users cannot be promoted." : ""}
                               >
                                                 {roleOptions.map((roleValue) => (
                                                    <option key={roleValue} value={roleValue}>
                                                       {roleValue === "superadmin" ? "Super Admin" : roleValue.charAt(0).toUpperCase() + roleValue.slice(1)}
                                                    </option>
                                                 ))}
                               </select>
                                                 );
                                              })()}
                            </td>
                            <td className="px-4 py-3">
                               {u.isBlocked ? (
                                  <span className="flex w-fit items-center gap-1 rounded-full bg-red-50 text-red-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                                     Blocked
                                  </span>
                               ) : (
                                  <span className="flex w-fit items-center gap-1 rounded-full bg-emerald-50 text-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                                     Active
                                  </span>
                               )}
                            </td>
                            <td className="px-4 py-3 flex gap-2">
                               {u.isBlocked ? (
                                  <button onClick={() => handleUnblock(u._id)} className="text-xs font-semibold text-emerald-600 hover:underline">Unblock</button>
                               ) : (
                                  <button onClick={() => {setSelectedUser(u); setShowBlockModal(true);}} disabled={u.role === 'superadmin'} className="text-xs font-semibold text-red-600 hover:underline">Block</button>
                               )}
                               <button onClick={() => handleDelete(u._id)} disabled={u.role === 'superadmin' || u._id === user._id} className="text-xs font-semibold text-text-muted hover:text-red-600 hover:underline">Delete</button>
                            </td>
                         </tr>
                      ))}
                      {usersList.length === 0 && !loading && (
                         <tr><td colSpan="4" className="text-center py-4 text-text-muted">No users found.</td></tr>
                      )}
                   </tbody>
                 </table>
               </div>
            </GlassCard>
         </FadeIn>

         {/* Right Side: Logs */}
         <FadeIn className="lg:col-span-1 space-y-6">
            <GlassCard hover={false} className="p-6">
               <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                 <FileText size={18} className="text-amber-600" />
                 Audit Trail
               </h2>
               <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                  {logs.map((log) => (
                    <div key={log._id} className="border-l-2 border-amber-200 pl-3 py-1">
                       <p className="text-xs font-semibold text-text-primary capitalize">{log.action.replace(/([A-Z])/g, ' $1').trim()}</p>
                       <p className="text-[10px] text-text-muted mt-0.5">{new Date(log.timestamp).toLocaleString()}</p>
                       <p className="text-[10px] text-text-secondary mt-1 max-w-full truncate" title={JSON.stringify(log.metadata)}>
                          By: {log.performedBy?.name || 'System'} | IP: {log.ipAddress || 'N/A'}
                       </p>
                    </div>
                  ))}
               </div>
            </GlassCard>
         </FadeIn>
      </div>

      {showBlockModal && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
            <div className="w-full max-w-sm bg-surface p-6 rounded-2xl shadow-elevated border border-border">
               <h3 className="text-lg font-bold text-red-600 flex items-center gap-2 mb-2"><AlertTriangle size={18}/> Block User</h3>
               <p className="text-sm text-text-secondary mb-4">Are you sure you want to block <strong>{selectedUser?.name}</strong>? They will not be able to log in or register new IDs.</p>
               <textarea
                 className="w-full border border-border rounded-lg p-3 text-sm focus:border-red-400 focus:ring-1 focus:ring-red-400 bg-surface-subtle"
                 placeholder="Reason for blocking..."
                 value={blockReason}
                 onChange={(e) => setBlockReason(e.target.value)}
                 rows={3}
               />
               <div className="flex gap-3 justify-end mt-5">
                 <Button variant="ghost" onClick={() => setShowBlockModal(false)}>Cancel</Button>
                 <Button onClick={handleBlock} className="bg-red-600 hover:bg-red-700 text-white border-0 shadow-sm">Block User</Button>
               </div>
            </div>
         </div>
      )}
    </StaggerContainer>
  );
}

export default AdminDashboard;
