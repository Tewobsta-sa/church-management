import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  User,
  Mail,
  Shield,
  Layers,
  X,
  Save,
  Calculator,
  Loader2,
  KeyRound,
  HelpCircle,
} from "lucide-react";
import { teacherService } from "../../services/teacherService";
import { useAuth } from "../../context/AuthContext";
import { useFeedback } from "../../context/FeedbackContext";

export default function TeachersManagement() {
  const { hasRole } = useAuth();
  const { notify, confirmAction } = useFeedback();
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    password_confirmation: "",
    security_question: "What was the name of your first school?",
    security_answer: "",
    program_type_ids: [2], // Default to Young track (ID: 2)
  });

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const data = await teacherService.getTeachers(search, page);
      setTeachers(data.data || []);
      setTotalPages(data.last_page || 1);
    } catch (err) {
      console.error("Failed to fetch teachers", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTeachers();
  };

  const openModal = (teacher = null) => {
    if (teacher) {
      setSelectedTeacher(teacher);
      setFormData({
        name: teacher.name,
        username: teacher.username,
        email: teacher.email || "",
        password: "",
        password_confirmation: "",
        security_question:
          teacher.security_question ||
          "What was the name of your first school?",
        security_answer: "",
        program_type_ids: teacher.program_types?.map((pt) => pt.id) || [2],
      });
    } else {
      setSelectedTeacher(null);
      setFormData({
        name: "",
        username: "",
        email: "",
        password: "",
        password_confirmation: "",
        security_question: "What was the name of your first school?",
        security_answer: "",
        program_type_ids: [2],
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedTeacher) {
        // For updates, we only send password if provided
        const payload = { ...formData };
        if (!payload.password) {
          delete payload.password;
          delete payload.password_confirmation;
        }
        await teacherService.updateTeacher(selectedTeacher.id, payload);
      } else {
        await teacherService.createTeacher(formData);
      }
      setModalOpen(false);
      fetchTeachers();
    } catch (err) {
      notify(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Operation failed",
        "error",
      );
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmAction({
      title: "Delete Teacher",
      message:
        "Are you sure you want to delete this teacher? This will also remove them from all their assigned schedules.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await teacherService.deleteTeacher(id);
      fetchTeachers();
    } catch (err) {
      notify(err.response?.data?.message || "Error deleting teacher", "error");
    }
  };

  const canEdit = hasRole("tmhrt_kfl") || hasRole("super_admin");

  return (
    <div className="space-y-6 animate-[fade-in_0.5s_ease-out]">
      <div className="ui-page-header">
        <div>
          <h1 className="ui-page-title">
            Teaching Roster
          </h1>
          <p className="ui-page-subtitle">
            Manage academic staff for the Young Program Track
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => openModal()}
            className="ui-btn-primary"
          >
            <Plus className="w-4 h-4" />
            Register Teacher
          </button>
        )}
      </div>

      <div className="glass-panel p-3 flex flex-col md:flex-row gap-3 items-center">
        <form onSubmit={handleSearch} className="relative flex-1 group w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-500 transition-colors pointer-events-none" />
          <input
            type="text"
            aria-label="Search teachers"
            placeholder="Search by name or username..."
            className="ui-input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <button
          type="button"
          onClick={fetchTeachers}
          aria-label="Refresh"
          className="ui-btn-icon border border-slate-200 bg-white hover:text-brand-500 hover:border-brand-200 shadow-sm"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {teachers.length === 0 && !loading ? (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <User className="w-10 h-10 text-slate-200" />
            </div>
            <h3 className="text-slate-400 font-bold uppercase tracking-widest text-sm">
              No teachers found
            </h3>
          </div>
        ) : (
          teachers.map((teacher) => (
            <div
              key={teacher.id}
              className="group glass-panel p-6 bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 border border-slate-100 relative overflow-hidden flex flex-col justify-between h-full"
            >
              <div className="absolute top-0 right-0 p-4 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <div className="flex gap-1.5">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openModal(teacher)}
                      className="ui-btn-icon bg-brand-50 text-brand-600 hover:bg-brand-600 hover:text-white shadow-sm"
                      aria-label={`Edit ${teacher.name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleDelete(teacher.id)}
                      className="ui-btn-icon bg-red-50 text-red-600 hover:bg-red-600 hover:text-white shadow-sm"
                      aria-label={`Delete ${teacher.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 bg-linear-to-br from-brand-50 to-brand-100 rounded-2xl flex items-center justify-center text-brand-600 font-black text-xl shadow-inner border border-brand-200/50">
                  {teacher.name.charAt(0).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                  <h3 className="font-extrabold text-slate-800 text-lg truncate group-hover:text-brand-600 transition-colors">
                    {teacher.name}
                  </h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    @{teacher.username}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
                    Program Tracks
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {teacher.program_types?.map((pt) => (
                      <span
                        key={pt.id}
                        className="px-2.5 py-1 bg-brand-50 text-brand-700 rounded-lg text-[10px] font-black uppercase tracking-tight border border-brand-100"
                      >
                        {pt.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-8">
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i + 1)}
              className={`w-10 h-10 rounded-xl font-black transition-all cursor-pointer ${page === i + 1 ? "bg-brand-600 text-white shadow-lg shadow-brand-500/30" : "bg-white text-slate-400 hover:bg-slate-50 border border-slate-200"}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="ui-modal-backdrop">
          <div className="ui-modal-panel max-w-2xl overflow-y-auto custom-scrollbar">
            <div className="ui-modal-header sticky top-0 z-10">
              <h2 className="ui-modal-title">
                {selectedTeacher ? "Update Teacher" : "Register Teacher"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="ui-modal-close"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 space-y-6">
                <div>
                  <label className="ui-label ml-1">
                    Full Name
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-500 pointer-events-none" />
                    <input
                      required
                      className="ui-input pl-10 font-bold"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="e.g. Deacon Solomon"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="ui-label ml-1">
                      Username
                    </label>
                    <input
                      required
                      className="ui-input-soft font-bold"
                      value={formData.username}
                      onChange={(e) =>
                        setFormData({ ...formData, username: e.target.value })
                      }
                      placeholder="username"
                      disabled={selectedTeacher}
                    />
                  </div>
                  <div>
                    <label className="ui-label ml-1">
                      Email <span className="normal-case font-medium">(optional)</span>
                    </label>
                    <input
                      type="email"
                      className="ui-input-soft font-bold"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="teacher@example.com"
                    />
                    <p className="mt-1 ml-1 text-[11px] text-slate-400">
                      If provided, the teacher receives their login details by email.
                    </p>
                  </div>
                  <div>
                    <label className="ui-label ml-1">
                      Password {selectedTeacher && "(Optional)"}
                    </label>
                    <div className="relative group">
                      <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-500 pointer-events-none" />
                      <input
                        required={!selectedTeacher}
                        type="password"
                        className="ui-input pl-10 font-bold"
                        value={formData.password}
                        onChange={(e) =>
                          setFormData({ ...formData, password: e.target.value })
                        }
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </div>

                {!selectedTeacher && (
                  <div>
                    <label className="ui-label ml-1">
                      Confirm Password
                    </label>
                    <input
                      required
                      type="password"
                      className="ui-input-soft font-bold"
                      value={formData.password_confirmation}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          password_confirmation: e.target.value,
                        })
                      }
                      placeholder="••••••••"
                    />
                  </div>
                )}
              </div>

              <div className="bg-brand-50/30 p-6 rounded-3xl border border-brand-100 space-y-6">
                <h3 className="text-xs font-black text-brand-700 uppercase tracking-widest flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Account Security
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="ui-label ml-1">
                      Security Question
                    </label>
                    <div className="relative group">
                      <HelpCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-500 pointer-events-none" />
                      <select
                        className="ui-input pl-10 font-bold"
                        value={formData.security_question}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            security_question: e.target.value,
                          })
                        }
                      >
                        <option>What was the name of your first school?</option>
                        <option>What is your mother's maiden name?</option>
                        <option>What was the name of your first pet?</option>
                        <option>What city were you born in?</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="ui-label ml-1">
                      Security Answer
                    </label>
                    <input
                      required
                      className="ui-input-soft font-bold"
                      value={formData.security_answer}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          security_answer: e.target.value,
                        })
                      }
                      placeholder="Your answer"
                    />
                  </div>
                </div>
              </div>

              <div className="ui-modal-footer -mx-6 -mb-6 mt-2">
                <button
                  type="submit"
                  className="ui-btn-primary flex-1 uppercase tracking-widest"
                >
                  <Save className="w-4 h-4" />
                  {selectedTeacher ? "Update Teacher" : "Register Teacher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
