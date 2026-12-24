import { useState, useEffect } from "react";
import { X, Lock, Shield, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { useFeedback } from "../../context/FeedbackContext";
import { userService } from "../../services/userService";

export default function ProfileModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const { notify } = useFeedback();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("general");

  const [generalData, setGeneralData] = useState({ name: "" });

  const [passwordData, setPasswordData] = useState({
    current_password: "",
    password: "",
    password_confirmation: ""
  });

  const [securityData, setSecurityData] = useState({
    security_question: "",
    security_answer: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setGeneralData({ name: user.name || "" });
      setPasswordData({ current_password: "", password: "", password_confirmation: "" });
      setSecurityData({ security_question: user.security_question || "", security_answer: "" });
      setActiveTab("general");
    }
  }, [user, isOpen]);

  const handleUpdate = async (data, { reload = false } = {}) => {
    setIsSubmitting(true);
    try {
      const response = await userService.updateProfile(data);
      notify(response.message || "Profile updated successfully!", "success");
      onClose();
      if (reload) window.location.reload();
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || "Operation failed";
      notify(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ui-modal-backdrop">
      <div className="ui-modal-panel max-w-lg">
        <div className="ui-modal-header">
          <h2 className="ui-modal-title flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-brand-600" /> {t("profile.title")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="ui-modal-close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-100 shrink-0">
           <button type="button" onClick={() => setActiveTab("general")} className={`flex-1 py-3 text-sm font-bold flex justify-center items-center gap-2 transition-colors cursor-pointer ${activeTab === 'general' ? 'text-brand-600 border-b-2 border-brand-600' : 'text-slate-500 hover:bg-slate-50'}`}>
              <Settings className="h-4 w-4" /> {t("profile.info")}
           </button>
           <button type="button" onClick={() => setActiveTab("password")} className={`flex-1 py-3 text-sm font-bold flex justify-center items-center gap-2 transition-colors cursor-pointer ${activeTab === 'password' ? 'text-brand-600 border-b-2 border-brand-600' : 'text-slate-500 hover:bg-slate-50'}`}>
              <Lock className="h-4 w-4" /> {t("profile.password")}
           </button>
           <button type="button" onClick={() => setActiveTab("security")} className={`flex-1 py-3 text-sm font-bold flex justify-center items-center gap-2 transition-colors cursor-pointer ${activeTab === 'security' ? 'text-brand-600 border-b-2 border-brand-600' : 'text-slate-500 hover:bg-slate-50'}`}>
              <Shield className="h-4 w-4" /> {t("profile.security")}
           </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar">
           {activeTab === 'general' && (
             <form onSubmit={(e) => { e.preventDefault(); handleUpdate({ name: generalData.name }, { reload: true }); }} className="space-y-4">
                <div>
                  <label className="ui-label">{t("profile.fullName")}</label>
                  <input required placeholder={t("profile.fullNamePlaceholder")} type="text" value={generalData.name} onChange={(e) => setGeneralData({ name: e.target.value })} className="ui-input-soft" />
                </div>
                <div>
                  <label className="ui-label">{t("profile.username")}</label>
                  <input type="text" value={user?.username || ""} readOnly disabled title={t("profile.usernameLocked")} className="ui-input-soft" />
                  <p className="text-xs text-slate-400 mt-1">{t("profile.usernameLocked")}</p>
                </div>
                <button type="submit" disabled={isSubmitting} className="ui-btn-primary w-full py-3 mt-2">
                  {isSubmitting ? t("profile.updating") : t("profile.saveInfo")}
                </button>
             </form>
           )}

           {activeTab === 'password' && (
             <form onSubmit={(e) => { e.preventDefault(); handleUpdate(passwordData); }} className="space-y-4">
                <div>
                  <label className="ui-label">{t("profile.currentPassword")}</label>
                  <input required type="password" value={passwordData.current_password} onChange={(e) => setPasswordData({...passwordData, current_password: e.target.value})} className="ui-input-soft" />
                </div>
                <div>
                  <label className="ui-label">{t("profile.newPassword")}</label>
                  <input required type="password" minLength={8} value={passwordData.password} onChange={(e) => setPasswordData({...passwordData, password: e.target.value})} className="ui-input-soft" />
                </div>
                <div>
                  <label className="ui-label">{t("profile.confirmNewPassword")}</label>
                  <input required type="password" value={passwordData.password_confirmation} onChange={(e) => setPasswordData({...passwordData, password_confirmation: e.target.value})} className="ui-input-soft" />
                </div>
                <button type="submit" disabled={isSubmitting} className="ui-btn-primary w-full py-3 mt-2">
                  {isSubmitting ? t("profile.updating") : t("profile.updatePassword")}
                </button>
             </form>
           )}

           {activeTab === 'security' && (
             <form onSubmit={(e) => { e.preventDefault(); handleUpdate(securityData); }} className="space-y-4">
                <div>
                  <label className="ui-label">{t("profile.securityQuestion")}</label>
                  <input required type="text" placeholder={t("profile.securityQuestionPlaceholder")} value={securityData.security_question} onChange={(e) => setSecurityData({...securityData, security_question: e.target.value})} className="ui-input-soft" />
                </div>
                <div>
                  <label className="ui-label">{t("profile.securityAnswer")}</label>
                  <input required type="text" placeholder={t("profile.securityAnswerPlaceholder")} value={securityData.security_answer} onChange={(e) => setSecurityData({...securityData, security_answer: e.target.value})} className="ui-input-soft" />
                  <p className="text-xs text-slate-400 mt-1">{t("profile.securityAnswerHint")}</p>
                </div>
                <button type="submit" disabled={isSubmitting} className="ui-btn-primary w-full py-3 mt-2">
                  {isSubmitting ? t("profile.updating") : t("profile.updateSecurity")}
                </button>
             </form>
           )}
        </div>
      </div>
    </div>
  );
}
