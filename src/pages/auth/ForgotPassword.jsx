import { useState } from "react";
import { Link } from "react-router-dom";
import {
  KeyRound,
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { userService } from "../../services/userService";
import { formatApiError } from "../../services/api";

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1: Username, 2: Security Q, 3: Success
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    security_answer: "",
    new_password: "",
    new_password_confirmation: "",
  });

  const loadSecurityQuestion = async () => {
    if (!formData.username.trim()) {
      setError("Identification required.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await userService.getSecurityQuestion(
        formData.username.trim(),
      );
      setSecurityQuestion(
        response.security_question ||
          "No security question is configured for this account.",
      );
      setStep(2);
    } catch (err) {
      setError(
        formatApiError(
          err,
          "Account not found. Check your username and retry.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await userService.forgotPassword({
        username: formData.username,
        security_answer: formData.security_answer,
        new_password: formData.new_password,
        new_password_confirmation: formData.new_password_confirmation,
      });
      setStep(3);
    } catch (err) {
      setError(
        formatApiError(
          err,
          "Validation failed. Check your security answer.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const resetAnotherAccount = () => {
    setStep(1);
    setSecurityQuestion("");
    setError("");
    setFormData({
      username: "",
      security_answer: "",
      new_password: "",
      new_password_confirmation: "",
    });
  };

  return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center relative overflow-hidden font-sans selection:bg-brand-200 px-6 py-10">
      {/* Immersive Background */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-25%] right-[-15%] w-[65vw] h-[65vw] rounded-full bg-brand-500/15 filter blur-[120px]"></div>
        <div className="absolute bottom-[-20%] left-[-15%] w-[60vw] h-[60vw] rounded-full bg-amber-500/10 filter blur-[130px]"></div>
      </div>

      <div className="z-10 w-full max-w-[440px] animate-[slide-up_0.5s_ease-out]">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-xs font-bold text-brand-700 hover:text-brand-800 uppercase tracking-wider mb-6 hover:-translate-x-1 transition-transform"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>

        <div className="glass-panel p-6 sm:p-8 border border-white/80 shadow-2xl shadow-brand-950/10">
          <div className="text-center mb-8">
            <div className="mx-auto w-14 h-14 bg-brand-50 border border-brand-100 rounded-2xl flex items-center justify-center mb-4">
              <ShieldCheck className="w-7 h-7 text-brand-600" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Access Recovery
            </h2>
            <p className="text-slate-500 font-medium text-sm mt-1">
              Verify identity to reset passcode
            </p>
          </div>

          <div
            className="flex items-center gap-2 mb-7"
            aria-label="Password recovery progress"
          >
            {["Username", "Verify answer", "Complete"].map((label, index) => {
              const itemStep = index + 1;
              const active = step >= itemStep;
              return (
                <div
                  key={label}
                  className="flex items-center gap-2 flex-1 min-w-0"
                >
                  <div
                    className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-black ${active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400"}`}
                  >
                    {itemStep}
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide truncate ${active ? "text-brand-700" : "text-slate-400"}`}
                  >
                    {label}
                  </span>
                  {itemStep < 3 && (
                    <div
                      className={`h-px flex-1 ${step > itemStep ? "bg-brand-300" : "bg-slate-200"}`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2.5 text-red-700 text-sm font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-5">
              <div>
                <label htmlFor="forgot-username" className="ui-label">
                  Identification ID
                </label>
                <input
                  id="forgot-username"
                  type="text"
                  placeholder="Enter your username"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  className="ui-input py-3"
                />
              </div>
              <button
                type="button"
                onClick={loadSecurityQuestion}
                disabled={loading}
                className="ui-btn-primary w-full py-3.5"
              >
                {loading ? "Loading question..." : "Show Security Question"}
              </button>
            </div>
          ) : step === 2 ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand-600 hover:text-brand-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Change username
              </button>
              <div className="rounded-2xl bg-brand-50 border border-brand-100 p-4">
                <p className="text-[10px] font-bold text-brand-600 uppercase tracking-widest mb-1.5">
                  Your Security Question
                </p>
                <p className="text-sm font-bold text-slate-800">
                  {securityQuestion}
                </p>
              </div>
              <div>
                <label htmlFor="forgot-answer" className="ui-label">
                  Security Answer
                </label>
                <input
                  id="forgot-answer"
                  type="text"
                  placeholder="Type your answer"
                  value={formData.security_answer}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      security_answer: e.target.value,
                    })
                  }
                  className="ui-input py-3"
                />
              </div>
              <div className="h-px bg-slate-100 w-full"></div>
              <div>
                <label htmlFor="forgot-password" className="ui-label text-brand-600">
                  New Secure Passcode
                </label>
                <input
                  id="forgot-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={formData.new_password}
                  onChange={(e) =>
                    setFormData({ ...formData, new_password: e.target.value })
                  }
                  className="ui-input py-3"
                />
              </div>
              <div>
                <label htmlFor="forgot-confirm" className="ui-label">
                  Retype Passcode
                </label>
                <input
                  id="forgot-confirm"
                  type="password"
                  placeholder="Must match exactly"
                  value={formData.new_password_confirmation}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      new_password_confirmation: e.target.value,
                    })
                  }
                  className="ui-input py-3"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="ui-btn-primary w-full py-3.5"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white/30 border-t-white"></div>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" /> Reset Passcode
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="text-center py-4 space-y-5">
              <div className="mx-auto w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-800">
                Passcode Reset Complete
              </h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Your identity has been re-authorized. You can now login with
                your new password. Your previous password and active sessions
                have been revoked.
              </p>
              <Link
                to="/login"
                className="ui-btn-primary w-full py-3.5"
              >
                Sign in with new password
              </Link>
              <button
                type="button"
                onClick={resetAnotherAccount}
                className="w-full text-sm font-bold text-brand-600 hover:text-brand-800 cursor-pointer"
              >
                Reset another account
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
