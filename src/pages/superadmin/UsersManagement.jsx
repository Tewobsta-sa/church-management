import { useState, useEffect } from "react";
import { adminService } from "../../services/adminService";
import { formatApiError } from "../../services/api";
import { Plus, Trash2, Users, Search, Shield, Settings, Activity, KeyRound } from "lucide-react";
import UserModal from "./UserModal";
import SystemLogsViewer from "./SystemLogsViewer";
import { useAuth } from "../../context/AuthContext";
import { useFeedback } from "../../context/FeedbackContext";

export default function UsersManagement() {
  const { hasRole, user: currentUser } = useAuth();
  const { notify, confirmAction } = useFeedback();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState("users");

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalMode, setModalMode] = useState("create");

  const isSuperAdmin = hasRole("super_admin");

  const fetchUsers = async () => {
    try {
      const data = await adminService.getUsers(currentPage, search);
      setUsers(data.data || []);
      setTotalPages(data.last_page || 1);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStats = async () => {
    if (!isSuperAdmin) return;
    try {
      const statsData = await adminService.getStats();
      setStats(statsData?.stats || null);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, [currentPage, search]);

  const openModal = (user = null, mode = "create") => {
    setSelectedUser(user);
    setModalMode(mode);
    setModalOpen(true);
  };

  const handleSave = async (formData, id = null) => {
    try {
      if (id) {
        await adminService.updateUser(id, formData);
      } else {
        await adminService.registerUser(formData);
      }
      fetchUsers();
      if(isSuperAdmin) fetchStats();
      setModalOpen(false);
    } catch (err) {
      notify(formatApiError(err), "error");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmAction({
      title: "Delete User",
      message: "Are you sure you want to delete this user?",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await adminService.deleteUser(id);
      fetchUsers();
      if(isSuperAdmin) fetchStats();
    } catch (err) {
      notify(formatApiError(err), "error");
    }
  };

  const getUserRole = (user) => {
    if (user?.roles?.length > 0) return user.roles[0].name;
    if (user?.role) return user.role;
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="ui-page-header">
        <div>
          <h1 className="ui-page-title">System & Users</h1>
          <p className="ui-page-subtitle">Manage global access and user accounts</p>
        </div>
        <button
          type="button"
          onClick={() => openModal(null, "create")}
          className="ui-btn-primary"
        >
          <Plus className="w-4 h-4" />
          Register User
        </button>
      </div>

      {/* Stats Cards (Super Admin Only) */}
      {isSuperAdmin && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard title="Total Accounts" value={stats.total_users || 0} icon={Users} color="brand" />
          <StatCard title="Super Admins" value={stats.super_admin_count || 0} icon={Shield} color="indigo" />
          <StatCard title="Office Admins" value={stats.other_admin_count || 0} icon={Settings} color="purple" />
        </div>
      )}

      <div className="glass-panel p-3">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            aria-label="Search users by name or username"
            placeholder="Search by name or username..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="ui-input pl-10"
          />
        </div>
      </div>

      <div className="ui-tabs">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`ui-tab ${activeTab === 'users' ? 'ui-tab-active' : 'ui-tab-inactive'}`}
        >
          User Accounts
        </button>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`ui-tab ${activeTab === 'logs' ? 'ui-tab-active' : 'ui-tab-inactive'}`}
          >
            System Activity Logs
          </button>
        )}
      </div>

      {activeTab === 'users' ? (
        <div className="glass-panel overflow-hidden">
          <div className="overflow-x-auto">
          <table className="ui-table w-full text-left">
            <thead>
              <tr className="ui-table-head">
                <th className="px-6 py-4">User Details</th>
                <th className="px-6 py-4">System Privileges</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-800 flex items-center gap-2 text-sm">
                       {user.name} 
                       {getUserRole(user) === 'super_admin' && <Shield className="w-4 h-4 text-amber-500" />}
                    </p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">@{user.username}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-3 py-1 rounded-full text-[10px] uppercase font-black tracking-widest border
                        ${getUserRole(user) === 'super_admin' ? 'bg-amber-50 text-amber-700 border-amber-200' : 
                          getUserRole(user)?.includes('admin') ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 
                          'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {getUserRole(user)?.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex gap-1.5 justify-end opacity-100 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
                      {isSuperAdmin && (
                         <>
                           <button type="button" onClick={() => openModal(user, "edit")} className="ui-btn-icon hover:text-amber-600 hover:bg-amber-50" title="Edit Admin" aria-label={`Edit ${user.name}`}>
                              <Settings className="w-4 h-4" />
                           </button>
                           {(user.id === currentUser?.id || getUserRole(user) !== 'super_admin') && (
                             <button type="button" onClick={() => openModal(user, "edit")} className="ui-btn-icon hover:text-emerald-600 hover:bg-emerald-50" title="Reset Password" aria-label={`Reset password for ${user.name}`}>
                                <KeyRound className="w-4 h-4" />
                             </button>
                           )}
                           {user.id !== currentUser?.id && getUserRole(user) !== 'super_admin' && (
                             <button type="button" onClick={() => handleDelete(user.id)} className="ui-btn-icon hover:text-red-600 hover:bg-red-50" title="Delete User" aria-label={`Delete ${user.name}`}>
                                <Trash2 className="w-4 h-4" />
                             </button>
                           )}
                         </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                 <tr>
                   <td colSpan="3" className="text-center py-12 px-6">
                     <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                       <Users className="w-6 h-6" />
                     </div>
                     <p className="text-sm font-bold text-slate-700">No user accounts found</p>
                     <p className="text-xs text-slate-500 mt-1">Adjust your search or register a new user.</p>
                   </td>
                 </tr>
              )}
            </tbody>
          </table>
          </div>

          {totalPages > 1 && (
            <div className="bg-slate-50/70 px-6 py-4 border-t border-slate-200/60 flex justify-between items-center text-sm font-medium text-slate-500">
              <span>Viewing page <span className="text-brand-600 font-bold">{currentPage}</span> of {totalPages}</span>
              <div className="flex gap-2">
                 <button type="button" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="ui-page-btn">Previous</button>
                 <button type="button" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="ui-page-btn">Next</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <SystemLogsViewer />
      )}

      <UserModal isOpen={modalOpen} onClose={() => setModalOpen(false)} user={selectedUser} mode={modalMode} onSave={handleSave} />
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  const colors = {
    brand: "bg-brand-50 text-brand-700 border-brand-200",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
    purple: "bg-purple-50 text-purple-700 border-purple-200",
    green: "bg-green-50 text-green-700 border-green-200",
  };

  return (
    <div className={`p-5 rounded-2xl glass-panel ${colors[color]} border shadow-sm flex items-center justify-between`}>
      <div>
        <p className="text-xs uppercase font-bold tracking-widest opacity-80 mb-1">{title}</p>
        <p className="text-3xl font-black">{value}</p>
      </div>
      <Icon className="w-10 h-10 opacity-30" />
    </div>
  );
}
