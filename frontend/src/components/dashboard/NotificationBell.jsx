import { useState, useEffect, useRef } from "react";
import { Bell, Check, CheckCircle2, Clock, Info, AlertTriangle, Settings } from "lucide-react";
import { getNotificationsApi, getUnreadNotificationsCountApi, markNotificationAsReadApi, markAllNotificationsAsReadApi } from "../../services/adminService";
import { motion, AnimatePresence } from "framer-motion";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropRef = useRef(null);

  const fetchUnread = async () => {
    try {
      const res = await getUnreadNotificationsCountApi();
      setUnreadCount(res.data.count || 0);
    } catch {}
  };

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await getNotificationsApi();
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.data?.filter(n => !n.isRead)?.length || 0);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnread();
    
    // Poll every 30 seconds
    const interval = setInterval(fetchUnread, 30 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (open) {
      fetchNotifications();
    }
  }, [open]);

  // Click outside listener
  useEffect(() => {
    const handleClick = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const markRead = async (e, id) => {
    e.stopPropagation();
    try {
       await markNotificationAsReadApi(id);
       setNotifications(n => n.map(x => x._id === id ? {...x, isRead: true} : x));
       setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const markAllRead = async (e) => {
    e.stopPropagation();
    try {
       await markAllNotificationsAsReadApi();
       setNotifications(n => n.map(x => ({...x, isRead: true})));
       setUnreadCount(0);
    } catch {}
  };

  const getIcon = (type) => {
     if (type.includes("rejected") || type.includes("blocked")) return <AlertTriangle size={16} className="text-red-500" />;
     if (type.includes("approved")) return <CheckCircle2 size={16} className="text-emerald-500" />;
     if (type.includes("issue")) return <Info size={16} className="text-orange-500" />;
     return <Bell size={16} className="text-blue-500" />;
  };

  return (
    <div className="relative" ref={dropRef}>
       <button 
         onClick={() => setOpen(!open)}
         className="relative flex items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-surface-subtle transition-colors"
       >
         <Bell size={20} />
         {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-surface"></span>
         )}
       </button>

       <AnimatePresence>
          {open && (
             <motion.div 
               initial={{ opacity: 0, y: 10, scale: 0.95 }}
               animate={{ opacity: 1, y: 0, scale: 1 }}
               exit={{ opacity: 0, y: 10, scale: 0.95 }}
               transition={{ duration: 0.15 }}
               className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-surface border border-border shadow-elevated origin-top-right z-50 overflow-hidden"
             >
                <div className="flex items-center justify-between border-b border-border p-4 bg-surface-subtle">
                   <h3 className="font-bold text-text-primary flex items-center gap-2">
                     Notifications 
                     {unreadCount > 0 && <span className="bg-primary-100 text-primary-700 text-[10px] px-2 py-0.5 rounded-full">{unreadCount} New</span>}
                   </h3>
                   {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs font-semibold text-primary-600 hover:underline flex items-center gap-1">
                         <Check size={12}/> Mark all read
                      </button>
                   )}
                </div>

                <div className="max-h-[350px] overflow-y-auto">
                   {loading && notifications.length === 0 ? (
                      <div className="p-8 text-center text-sm text-text-muted">Loading...</div>
                   ) : notifications.length === 0 ? (
                      <div className="p-8 text-center flex flex-col items-center">
                         <div className="bg-surface-subtle p-3 rounded-full mb-3"><Bell size={24} className="text-text-muted/40" /></div>
                         <p className="text-sm font-semibold text-text-primary">All caught up!</p>
                         <p className="text-xs text-text-secondary mt-1">Check back later for updates.</p>
                      </div>
                   ) : (
                      <div className="divide-y divide-border">
                         {notifications.map((n) => (
                            <div key={n._id} className={`p-4 flex gap-3 transition-colors ${n.isRead ? 'opacity-70 bg-surface hover:bg-surface-subtle/50' : 'bg-primary-50/30 hover:bg-primary-50/50'}`}>
                               <div className="mt-0.5 bg-surface rounded-full p-1.5 shadow-sm border border-border">
                                  {getIcon(n.type)}
                               </div>
                               <div className="flex-1">
                                  <p className={`text-sm ${n.isRead ? 'font-medium text-text-secondary' : 'font-bold text-text-primary'}`}>{n.title}</p>
                                  <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">{n.message}</p>
                                  <p className="text-[10px] text-text-muted mt-1.5 flex items-center gap-1">
                                    <Clock size={10} /> {new Date(n.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                  </p>
                               </div>
                               {!n.isRead && (
                                  <button onClick={(e) => markRead(e, n._id)} className="self-start text-[10px] font-semibold text-primary-600 hover:text-primary-700 bg-surface border border-primary-200 px-2 py-1 rounded">Read</button>
                               )}
                            </div>
                         ))}
                      </div>
                   )}
                </div>
             </motion.div>
          )}
       </AnimatePresence>
    </div>
  );
}
