import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { StaggerContainer, FadeIn } from "../components/ui/Motion";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import { getDocumentsApi, uploadDocumentApi } from "../services/documentService";
import { getApplicationApi } from "../services/applicationService";
import { 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  ArrowRight,
  ImageIcon,
  FileCheck
} from "lucide-react";

const docTypes = [
  { key: "photo", label: "Passport-size Photo" },
  { key: "idProof", label: "Identity Proof" },
  { key: "addressProof", label: "Address Proof" },
  { key: "birthCertificate", label: "Birth Certificate" },
];

function DocumentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [type, setType] = useState("photo");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const apiBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const uploadsBaseUrl = apiBaseUrl.replace(/\/api\/?$/, "");
  const resolveDocumentUrl = (fileUrl) => (/^https?:\/\//i.test(fileUrl) ? fileUrl : `${uploadsBaseUrl}${fileUrl}`);
  const isPdfFile = (fileUrl) => /\.pdf($|[?#])/i.test(fileUrl);

  const loadDocs = async () => {
    try {
      const { data } = await getDocumentsApi(id);
      setDocs(data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const loadPage = async () => {
      try {
        const { data } = await getApplicationApi(id);
        const status = data?.data?.application?.status;

        if (status !== "Pending") {
          navigate(`/application/${id}/confirmation`, { replace: true });
          return;
        }

        await loadDocs();
      } catch (e) {
        setError(e?.response?.data?.message || "Unable to load documents.");
      }
    };

    loadPage();
  }, [id, navigate]);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    
    const validTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!validTypes.includes(selectedFile.type)) {
      setError("Only JPG, PNG, or PDF files are supported.");
      setFile(null);
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File size should be under 5MB.");
      setFile(null);
      return;
    }

    setError("");
    setFile(selectedFile);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file.");
      return;
    }
    
    if (docs.some(d => d.type === type)) {
      setError(`You have already uploaded a ${docTypes.find(d => d.key === type)?.label}. It cannot be replaced.`);
      return;
    }

    const confirmed = window.confirm(
      "SECURITY WARNING:\nPlease verify and assure the document is correct. Once updated to the server, it becomes permanent and CANNOT be replaced. If you upload the wrong file, you will need to create a completely new application.\n\nDo you want to proceed?"
    );
    if (!confirmed) return;

    try {
      setStatus("uploading");
      setError("");
      const form = new FormData();
      form.append("file", file);
      form.append("applicationId", id);
      form.append("type", type);
      
      await uploadDocumentApi(form);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setStatus("uploaded");
      await loadDocs();
    } catch (e) {
      setError(e?.response?.data?.message || "Upload failed.");
    } finally {
      setStatus("idle");
    }
  };

  const hasRequired = ["photo", "idProof", "addressProof"].every((requiredType) =>
    docs.some((d) => d.type === requiredType)
  );

  return (
    <StaggerContainer className="mx-auto max-w-5xl space-y-6">
      
      <FadeIn>
        <div className="mb-4">
          <h1 className="text-2xl font-extrabold text-text-primary">Document Upload</h1>
          <p className="mt-1 text-sm text-text-secondary">Upload clear, legible files to avoid processing delays.</p>
        </div>
      </FadeIn>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Main Upload Section */}
        <div className="space-y-6">
          <FadeIn>
            <GlassCard hover={false} className="p-6">
              <h2 className="text-lg font-bold text-primary-700 mb-5">Upload New File</h2>
              
              <div className="space-y-5">
                <div>
                  <label className="label mb-2" htmlFor="type">Document Type</label>
                  <select 
                    id="type" 
                    className="input appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2224%22%20height%3D%2224%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M6%209L12%2015L18%209%22%20stroke%3D%22%23475569%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem] bg-[right_1rem_center] bg-no-repeat" 
                    value={type} 
                    onChange={(e) => setType(e.target.value)}
                  >
                    {docTypes.map((d) => (
                      <option key={d.key} value={d.key} className="bg-surface text-text-primary">{d.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label mb-2">File (JPG, PNG, PDF - Max 5MB)</label>
                  
                  {/* Drag and Drop Area */}
                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 ${
                      dragActive 
                        ? "border-primary-400 bg-primary-50" 
                        : "border-border bg-surface-subtle hover:border-primary-300 hover:bg-surface-muted"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                    
                    <div className="mb-3 rounded-full bg-primary-50 p-3 text-primary-600">
                      <UploadCloud size={28} />
                    </div>
                    
                    <p className="text-sm font-semibold text-text-primary">
                      {file ? file.name : "Click or drag file to this area"}
                    </p>
                    <p className="mt-1 text-xs text-text-secondary">
                      {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB • Ready to upload` : "Support for a single image or PDF."}
                    </p>
                  </div>
                </div>

                {error && (
                  <motion.div initial={{opacity:0}} animate={{opacity:1}} className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    <AlertCircle size={16} />
                    {error}
                  </motion.div>
                )}

                <div className="pt-2">
                  <Button
                    onClick={handleUpload}
                    disabled={status === "uploading" || !file}
                    className="w-full justify-center gap-2"
                  >
                    {status === "uploading" ? "Uploading..." : "Upload Document"}
                    {status !== "uploading" && <UploadCloud size={16} />}
                  </Button>
                </div>
              </div>
            </GlassCard>
          </FadeIn>

          {/* Uploaded Files – simplified list */}
          <FadeIn>
            <GlassCard hover={false} className="p-6">
              <h2 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
                <FileCheck size={18} className="text-primary-600" />
                Uploaded Files
              </h2>
              
              {docs.length > 0 ? (
                <div className="divide-y divide-border">
                  {docs.map((doc) => (
                    <div key={doc._id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-subtle">
                          {isPdfFile(doc.fileUrl) ? (
                            <FileText size={16} className="text-primary-600" />
                          ) : (
                            <ImageIcon size={16} className="text-primary-600" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-text-primary">
                            {docTypes.find(d => d.key === doc.type)?.label || doc.type}
                          </p>
                          <p className="text-xs text-text-muted">
                            {new Date(doc.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <a
                        href={resolveDocumentUrl(doc.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-primary-600 hover:underline"
                      >
                        View
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
                  No documents uploaded yet.
                </div>
              )}
            </GlassCard>
          </FadeIn>
        </div>

        {/* Sidebar Status / Checklist */}
        <div className="space-y-6">
          <FadeIn>
            <GlassCard hover={false} className="p-6 sticky top-20">
              <h2 className="text-lg font-bold text-text-primary mb-4">Required Checklist</h2>
              <ul className="space-y-3">
                {docTypes.map((d, index) => {
                  const exists = docs.some((x) => x.type === d.key);
                  return (
                    <motion.li 
                      key={d.key} 
                      initial={{opacity:0, x:12}}
                      animate={{opacity:1, x:0}}
                      transition={{delay: index*0.08}}
                      className="flex items-center gap-3"
                    >
                      <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-300 ${exists ? "border-emerald-500 bg-emerald-50 text-emerald-500" : "border-border text-transparent bg-surface"}`}>
                        {exists && <CheckCircle2 size={14} strokeWidth={3} />}
                      </div>
                      <div className="flex-1">
                        <span className={`text-sm font-medium transition-colors ${exists ? "text-text-primary" : "text-text-secondary"}`}>{d.label}</span>
                        {["photo", "idProof", "addressProof"].includes(d.key) && (
                           <span className="ml-2 text-[9px] uppercase tracking-wider text-red-400 font-bold">*Required</span>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ul>

              <div className="mt-8 pt-6 border-t border-border">
                <Link
                  to={hasRequired ? `/application/${id}/appointment` : "#"}
                  onClick={(e) => {
                    if (!hasRequired) {
                      e.preventDefault();
                      setError("Please upload at least the required documents to unlock the next step.");
                    }
                  }}
                  className="block"
                >
                  <Button
                    variant={hasRequired ? "primary" : "secondary"}
                    className="w-full justify-center gap-2"
                  >
                    Continue
                    <ArrowRight size={16} />
                  </Button>
                </Link>
                {!hasRequired && (
                   <p className="mt-3 text-center text-[10px] uppercase tracking-wider text-text-muted">
                     Complete required items to continue
                   </p>
                )}
              </div>
            </GlassCard>
          </FadeIn>
        </div>
      </div>
    </StaggerContainer>
  );
}

export default DocumentsPage;
