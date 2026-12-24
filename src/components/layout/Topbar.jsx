import { Menu, UserCircle, Globe, Calendar } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import ProfileModal from "./ProfileModal";
import { formatEthiopianDate } from "../../utils/ethiopianDate";

const ROUTE_TITLE_KEYS = {
  "/dashboard": "nav.Dashboard",
  "/users": "nav.Admin",
  "/admin/logs": "nav.Logs",
  "/students": "nav.Students",
  "/promotions": "nav.Promotions",
  "/teachers": "nav.Teachers",
  "/sections": "nav.Sections",
  "/courses": "nav.Courses",
  "/assignments": "nav.Schedules",
  "/attendance": "nav.Attendance",
  "/attendance/scanner": "nav.MobileScanner",
  "/attendance/mobile-viewer": "nav.AttendanceViewer",
  "/grades": "nav.Grading",
  "/results": "nav.Results",
  "/mezmur": "nav.Mezmur Ministry",
  "/reports": "nav.Reports",
  "/security": "nav.Security",
};

export default function Topbar({ onMenuClick }) {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const pageTitleKey = ROUTE_TITLE_KEYS[pathname] || "nav.Dashboard";

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'am' : 'en';
    i18n.changeLanguage(newLang);
  };

  const today = new Date();
  const ethDateStr = formatEthiopianDate(today, i18n.language);
  const gregDateStr = today.toLocaleDateString(i18n.language === 'am' ? 'am-ET' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <>
    <header className="sticky top-4 z-40 mx-4 lg:mx-8 mb-6">
      <div className="glass-panel px-6 py-4 flex justify-between items-center animate-[slide-up_0.4s_ease-out]">
        
        {/* Left side: Mobile menu & Context Title */}
        <div className="flex items-center gap-4">
          <div className="lg:hidden">
            <button
              onClick={onMenuClick}
              className="p-2.5 rounded-xl text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
              aria-label="Open navigation"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
          <div className="hidden lg:block">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {t(pageTitleKey)}
            </p>
            <h2 className="text-lg font-bold tracking-tight text-slate-800">
              {t('app.welcomeBack', { name: user?.name?.split(' ')[0] || t('nav.Admin') })}
            </h2>
          </div>
        </div>

        {/* Right side: Actions & User Info */}
        <div className="flex items-center gap-3 sm:gap-5">
          {/* Ethiopian Calendar Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-amber-50/80 border border-amber-200/80 rounded-xl text-amber-900 shadow-xs">
            <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-bold text-amber-900">{ethDateStr}</p>
              <p className="text-[10px] text-amber-600 font-medium">{gregDateStr}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={t('nav.Language')}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-xl transition-colors border border-brand-200 cursor-pointer"
          >
            <Globe className="h-4 w-4" />
            {i18n.language === 'en' ? 'አማርኛ' : 'English'}
          </button>
          
          <div className="h-8 w-px bg-slate-200 hidden sm:block"></div>
          
          <button
             type="button"
             onClick={() => setIsProfileModalOpen(true)}
             aria-label={t('profile.title')}
             className="flex items-center gap-3 cursor-pointer hover:bg-surface-50 p-1.5 rounded-xl transition-colors text-left"
          >
            <div className="hidden md:block text-right">
              <p className="text-sm font-semibold text-slate-800">
                {user?.name || "Welcome"}
              </p>
              <p className="text-xs text-brand-600 font-medium capitalize">
                {user?.roles?.map((r) => r.name.replace(/_/g, ' ')).join(", ") || ""}
              </p>
            </div>
            
            <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-tr from-brand-100 to-brand-300 flex items-center justify-center border border-brand-200">
              <UserCircle className="h-6 w-6 text-brand-600" />
            </div>
          </button>
        </div>
      </div>
    </header>
    <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
    </>
  );
}
