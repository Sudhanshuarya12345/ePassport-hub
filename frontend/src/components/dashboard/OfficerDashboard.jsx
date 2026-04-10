import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StaggerContainer, FadeIn } from "../ui/Motion";
import GlassCard from "../ui/GlassCard";
import Button from "../ui/Button";
import StatusBadge from "../StatusBadge";
import { FileText, BadgeCheck, Zap, Download } from "lucide-react";
import { getGlobalApplicationsApi, changeApplicationStatusApi, generateOfficerTokenApi } from "../../services/adminService";
import { exportPdfApi } from "../../services/exportService";
import { downloadBlob } from "../../utils/downloadBlob";

function OfficerDashboard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tokenInfo, setTokenInfo] = useState(null);

  // Status Modal
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [newStatus, setNewStatus] = useState("Under Review");
  const [reason, setReason] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await getGlobalApplicationsApi();
      setApplications(res.data.data || []);
    } catch (error) {
       console.error("Failed to load apps", error);
    } finally {
       setLoading(false);
    }
  };

  useEffect(() => { loadData() }, []);

  const handleGenerateToken = async () => {
    try {
      const res = await generateOfficerTokenApi();
      setTokenInfo(res.data);
    } catch (error) {
       alert(error?.response?.data?.message || "Failed to generate token.");
    }
  };

  const handleChangeStatus = async () => {
    try {
       await changeApplicationStatusApi(selectedApp._id, { status: newStatus, reason });
       setShowStatusModal(false);
       setSelectedApp(null);
       setReason("");
       loadData();
    } catch (error) {
       alert(error?.response?.data?.message || "Failed to update status.");
    }
  };

  const handleDownload = async (id) => {
    try {
      const { data } = await exportPdfApi(id);
      downloadBlob(data, `passflow-${id}.pdf`);
    } catch {
      // Silently handle
    }
  };

  return (
    <StaggerContainer className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-text-primary flex items-center gap-2">
              <BadgeCheck className="text-blue-600" />
              Officer Dashboard
            </h1>
            <p className="mt-1 text-sm text-text-secondary">Process and review citizen passport applications.</p>
          </div>
          <Button onClick={handleGenerateToken} className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-sm border-0">
             <Zap size={16}/> Generate Officer ID
          </Button>
        </div>
      </FadeIn>

      {tokenInfo && (
         <FadeIn>
           <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 mb-4 flex flex-col sm:flex-row justify-between items-center">
             <div>
               <p className="text-sm text-blue-800 font-semibold mb-1">New Officer ID Generated</p>
               <p className="text-2xl font-mono text-blue-600 tracking-wider bg-white px-3 py-1 rounded inline-block shadow-sm">
                 {tokenInfo.token}
               </p>
               <p className="text-xs text-blue-700 mt-2">Expires in 7 days. You have {tokenInfo.remainingToday} tokens remaining today.</p>
             </div>
             <Button variant="outline" onClick={() => setTokenInfo(null)} className="mt-3 sm:mt-0 text-xs">Dismiss</Button>
           </div>
         </FadeIn>
      )}

      <FadeIn>
        <GlassCard hover={false} className="p-6">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
             <FileText size={18} className="text-primary-600" />
             Application Queue
          </h2>
          <div className="overflow-x-auto text-sm">
             <table className="w-full text-left">
                <thead className="bg-surface-subtle border-y border-border text-text-secondary">
                   <tr>
                      <th className="px-4 py-3 font-semibold">ID & Applicant</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Submitted</th>
                      <th className="px-4 py-3 font-semibold">Actions</th>
                   </tr>
                </thead>
                <tbody>
                   {applications.map(app => (
                      <tr key={app._id} className="border-b border-border last:border-0 hover:bg-surface-subtle/30 transition">
                         <td className="px-4 py-3">
                            <p className="font-mono text-xs font-bold text-primary-600 block mb-0.5">{app.applicationNumber}</p>
                            <p className="text-xs text-text-secondary">{app.userId?.name} ({app.userId?.email})</p>
                         </td>
                         <td className="px-4 py-3"><StatusBadge status={app.status}/></td>
                         <td className="px-4 py-3 text-xs text-text-secondary">{new Date(app.submittedAt || app.createdAt).toLocaleDateString()}</td>
                         <td className="px-4 py-3 flex gap-2">
                             <Button variant="secondary" onClick={() => { setSelectedApp(app); setShowStatusModal(true); setNewStatus(app.status); }} className="text-xs py-1.5 px-3">Update Status</Button>
                             <button onClick={() => handleDownload(app._id)} className="p-1.5 rounded-lg border border-border text-text-muted hover:text-text-primary hover:bg-surface-subtle transition">
                                <Download size={14} />
                             </button>
                         </td>
                      </tr>
                   ))}
                   {applications.length === 0 && !loading && (
                      <tr><td colSpan="4" className="text-center py-6 text-text-muted">No applications in queue.</td></tr>
                   )}
                </tbody>
             </table>
          </div>
        </GlassCard>
      </FadeIn>

      {/* Status Modal */}
      {showStatusModal && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
            <div className="w-full max-w-sm bg-surface p-6 rounded-2xl shadow-elevated border border-border">
               <h3 className="text-lg font-bold mb-4">Update Application</h3>
               <p className="text-xs font-mono mb-4 bg-surface-subtle inline-block px-2 py-1 rounded">{selectedApp?.applicationNumber}</p>
               
               <div className="space-y-4">
                 <div>
                   <label className="text-xs font-semibold text-text-secondary block mb-1">New Status</label>
                   <select 
                     className="w-full text-sm border border-border rounded-lg p-2.5 bg-surface"
                     value={newStatus} onChange={(e) => setNewStatus(e.target.value)}
                   >
                     <option value="Under Review">Under Review</option>
                     <option value="Approved">Approved</option>
                     <option value="documentissue">Document Issue (Hold)</option>
                     <option value="Rejected">Rejected</option>
                   </select>
                 </div>
                 
                 {(newStatus === "Rejected" || newStatus === "documentissue") && (
                   <div>
                      <label className="text-xs font-semibold text-text-secondary block mb-1">Reason / Note <span className="text-red-400">*</span></label>
                      <textarea
                        className="w-full text-sm border border-border rounded-lg p-2.5 bg-surface focus:ring-1 focus:ring-primary-500 hover:border-primary-300 transition"
                        rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
                        placeholder="Required for rejections or issues..."
                      />
                   </div>
                 )}
               </div>

               <div className="flex gap-3 justify-end mt-6">
                 <Button variant="ghost" onClick={() => setShowStatusModal(false)}>Cancel</Button>
                 <Button onClick={handleChangeStatus} disabled={(newStatus === "Rejected" || newStatus === "documentissue") && !reason.trim()}>Save Changes</Button>
               </div>
            </div>
         </div>
      )}
    </StaggerContainer>
  );
}

export default OfficerDashboard;
