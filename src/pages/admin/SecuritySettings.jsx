import { useState } from 'react';
import { Lock, User, LifeBuoy, ShieldCheck, Save, AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { userService } from '../../services/userService';
import { formatApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SecuritySettings() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    current_password: '',
    password: '',
    password_confirmation: '',
    security_question: user?.security_question || '',
    security_answer: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await userService.updateProfile(formData);
      setMessage({ type: 'success', text: t('settings.updateSuccess') });
      // Reset sensitive fields
      setFormData(prev => ({ ...prev, current_password: '', password: '', password_confirmation: '', security_answer: '' }));
    } catch (err) {
      setMessage({ type: 'error', text: formatApiError(err, t('settings.updateFailed')) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-[fade-in_0.4s_ease-out]">
      <div className="ui-page-header">
        <div>
          <h1 className="ui-page-title">{t('settings.title')}</h1>
          <p className="ui-page-subtitle">{t('settings.subtitle')}</p>
        </div>
        <div className="p-2.5 bg-brand-50 rounded-2xl border border-brand-100">
           <ShieldCheck className="w-7 h-7 text-brand-600" />
        </div>
      </div>

      {message.text && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 border ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <p className="font-semibold text-sm">{message.text}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Info */}
        <div className="lg:col-span-2 space-y-6">
           <div className="glass-panel p-6 sm:p-8">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs flex items-center gap-2 mb-5">
                 <User className="w-4 h-4 text-brand-600" /> {t('settings.identityDetails')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                 <div>
                    <label htmlFor="sec-display-name" className="ui-label">{t('settings.displayName')}</label>
                    <input
                      id="sec-display-name"
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      className="ui-input-soft"
                    />
                 </div>
                 <div>
                    <label htmlFor="sec-username" className="ui-label">{t('settings.username')}</label>
                    <input
                      id="sec-username"
                      type="text"
                      value={formData.username}
                      readOnly
                      disabled
                      title={t('settings.usernameLocked')}
                      className="ui-input-soft"
                    />
                    <p className="text-xs text-slate-400 font-medium mt-1">{t('settings.usernameLocked')}</p>
                 </div>
              </div>
           </div>

           {/* Security Question */}
           <div className="glass-panel p-6 sm:p-8 border-l-4 border-l-amber-500">
              <h3 className="font-bold text-slate-800 uppercase tracking-wider text-xs flex items-center gap-2 mb-3">
                 <LifeBuoy className="w-4 h-4 text-amber-500" /> {t('settings.recoveryOption')}
              </h3>
              <p className="text-sm text-slate-500 font-medium mb-5">{t('settings.recoveryDesc')}</p>
              <div className="space-y-4">
                 <div>
                    <label htmlFor="sec-question" className="ui-label">{t('settings.securityQuestion')}</label>
                    <input
                      id="sec-question"
                      type="text"
                      placeholder={t('settings.securityQuestionPlaceholder')}
                      value={formData.security_question}
                      onChange={e => setFormData({...formData, security_question: e.target.value})}
                      className="ui-input-soft"
                    />
                 </div>
                 <div>
                    <label htmlFor="sec-answer" className="ui-label">{t('settings.secretAnswer')}</label>
                    <input
                      id="sec-answer"
                      type="password"
                      placeholder="••••••••"
                      value={formData.security_answer}
                      onChange={e => setFormData({...formData, security_answer: e.target.value})}
                      className="ui-input-soft"
                    />
                 </div>
              </div>
           </div>
        </div>

        {/* Password Update */}
        <div className="space-y-6 text-slate-100">
           <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-xl shadow-slate-200 border border-slate-800">
              <h3 className="font-bold text-white uppercase tracking-wider text-xs flex items-center gap-2 mb-6">
                 <Lock className="w-4 h-4 text-brand-400" /> {t('settings.changePassword')}
              </h3>
              <div className="space-y-4">
                 <div>
                    <label htmlFor="sec-current-password" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('settings.existingPassword')}</label>
                    <input
                      id="sec-current-password"
                      type="password"
                      value={formData.current_password}
                      onChange={e => setFormData({...formData, current_password: e.target.value})}
                      className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl font-medium text-white focus:bg-white/10 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/20 outline-none transition-all text-sm"
                    />
                 </div>
                 <div className="h-px bg-white/10 w-full"></div>
                 <div>
                    <label htmlFor="sec-new-password" className="block text-[11px] font-bold text-brand-400 uppercase tracking-wider mb-1.5">{t('settings.newPassword')}</label>
                    <input
                      id="sec-new-password"
                      type="password"
                      value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      className="w-full px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl font-medium text-white focus:bg-white/10 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/20 outline-none transition-all text-sm"
                    />
                 </div>
                 <div>
                    <label htmlFor="sec-confirm-password" className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">{t('settings.confirmPassword')}</label>
                    <input
                      id="sec-confirm-password"
                      type="password"
                      value={formData.password_confirmation}
                      onChange={e => setFormData({...formData, password_confirmation: e.target.value})}
                      className="w-full px-3.5 py-2.5 bg-white/5 border border-white/15 rounded-xl font-medium text-white focus:bg-white/10 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/20 outline-none transition-all text-sm"
                    />
                 </div>
              </div>
           </div>

           <button 
             type="submit"
             disabled={loading}
             className="ui-btn-primary w-full py-3.5"
           >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white"></div>
              ) : (
                <><Save className="w-4 h-4" /> {t('settings.saveChanges')}</>
              )}
           </button>
        </div>
      </form>
    </div>
  );
}
