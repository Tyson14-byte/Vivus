"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Inbox,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MessageSquareQuote,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { topicLabel } from "@/lib/contact-shared";
import { formatHindiDateTime } from "@/lib/case/format";

type Phase = "loading" | "login" | "ready";
type MsgStatus = "new" | "read" | "resolved";
type MsgFilter = "all" | MsgStatus;
type TstStatus = "draft" | "approved";

interface MessageItem {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  status: MsgStatus;
  createdAt: number;
  updatedAt: number;
}

interface Summary {
  new: number;
  read: number;
  resolved: number;
  total: number;
}

interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  quote: string;
  consentConfirmed: boolean;
  verified: boolean;
  status: TstStatus;
  createdAt: number;
  publishedAt: number | null;
}

interface ApiResult {
  ok?: boolean;
  error?: string;
  code?: string;
  [key: string]: unknown;
}

const MSG_STATUS_LABELS: Record<MsgStatus, string> = {
  new: "नया",
  read: "पढ़ा हुआ",
  resolved: "निपटाया",
};

const FILTERS: Array<{ value: MsgFilter; label: string }> = [
  { value: "all", label: "सभी" },
  { value: "new", label: "नए" },
  { value: "read", label: "पढ़े" },
  { value: "resolved", label: "निपटाए" },
];

const EMPTY_SUMMARY: Summary = { new: 0, read: 0, resolved: 0, total: 0 };

const EMPTY_TST = {
  name: "",
  role: "",
  quote: "",
  consentConfirmed: false,
  verified: false,
  status: "draft" as TstStatus,
};

export function AdminApp() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [userEmail, setUserEmail] = useState("");
  // CSRF token lives only in memory; the session itself is an HttpOnly cookie.
  const [csrf, setCsrf] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginTotp, setLoginTotp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [msgFilter, setMsgFilter] = useState<MsgFilter>("all");
  const [msgLoading, setMsgLoading] = useState(false);
  const [msgError, setMsgError] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [deleteMsgId, setDeleteMsgId] = useState("");

  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [tstError, setTstError] = useState("");
  const [tstForm, setTstForm] = useState(EMPTY_TST);
  const [tstFormMsg, setTstFormMsg] = useState("");
  const [tstFormOk, setTstFormOk] = useState(false);
  const [tstBusy, setTstBusy] = useState(false);
  const [tstDeleteId, setTstDeleteId] = useState("");
  const [tstActionError, setTstActionError] = useState("");
  const [notice, setNotice] = useState("");

  const resetToLogin = useCallback(() => {
    setPhase("login");
    setCsrf("");
    setUserEmail("");
    setMessages([]);
    setTestimonials([]);
    setSummary(EMPTY_SUMMARY);
    setNotice("");
  }, []);

  // ---- Session check on mount ----
  useEffect(() => {
    let alive = true;
    fetch("/api/admin/session", {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as ApiResult | null;
        if (!alive) return;
        if (res.ok && data?.ok && data.authenticated === true && data.csrfToken) {
          const user = data.user as { email?: string } | undefined;
          setCsrf(String(data.csrfToken));
          setUserEmail(String(user?.email ?? ""));
          setPhase("ready");
        } else {
          setPhase("login");
        }
      })
      .catch(() => {
        if (alive) setPhase("login");
      });
    return () => {
      alive = false;
    };
  }, []);

  const loadMessages = useCallback(
    async (filter: MsgFilter) => {
      setMsgLoading(true);
      setMsgError("");
      try {
        const query = filter === "all" ? "" : `?status=${filter}`;
        const res = await fetch(`/api/admin/messages${query}`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const data = (await res.json().catch(() => null)) as ApiResult | null;
        if (res.status === 401) {
          resetToLogin();
          return;
        }
        if (!res.ok || !data?.ok) {
          setMsgError(String(data?.error ?? "संदेश लोड नहीं हो सके। फिर कोशिश कीजिए।"));
          return;
        }
        setMessages((data.messages as MessageItem[]) ?? []);
        setSummary({ ...EMPTY_SUMMARY, ...((data.summary as Partial<Summary>) ?? {}) });
      } catch {
        setMsgError("इंटरनेट या सर्वर से संपर्क नहीं हुआ। फिर कोशिश कीजिए।");
      } finally {
        setMsgLoading(false);
      }
    },
    [resetToLogin],
  );

  const loadTestimonials = useCallback(async () => {
    setTstError("");
    try {
      const res = await fetch("/api/admin/testimonials", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as ApiResult | null;
      if (res.status === 401) {
        resetToLogin();
        return;
      }
      if (!res.ok || !data?.ok) {
        setTstError(String(data?.error ?? "प्रतिक्रियाएँ लोड नहीं हो सकीं।"));
        return;
      }
      setTestimonials((data.testimonials as TestimonialItem[]) ?? []);
    } catch {
      setTstError("इंटरनेट या सर्वर से संपर्क नहीं हुआ।");
    }
  }, [resetToLogin]);

  useEffect(() => {
    if (phase !== "ready") return;
    void loadMessages(msgFilter);
  }, [phase, msgFilter, loadMessages]);

  useEffect(() => {
    if (phase !== "ready") return;
    void loadTestimonials();
  }, [phase, loadTestimonials]);

  // ---- Login / logout ----
  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loginBusy) return;
    setLoginError("");
    setLoginBusy(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
          totp: loginTotp.replace(/\s+/g, ""),
        }),
      });
      const data = (await res.json().catch(() => null)) as ApiResult | null;
      if (!res.ok || !data?.ok) {
        setLoginError(
          String(data?.error ?? "लॉगिन नहीं हो सका। ईमेल, पासवर्ड और कोड जाँचिए।"),
        );
        return;
      }
      const user = data.user as { email?: string } | undefined;
      setCsrf(String(data.csrfToken ?? ""));
      setUserEmail(String(user?.email ?? ""));
      setLoginPassword("");
      setLoginTotp("");
      setPhase("ready");
    } catch {
      setLoginError("सर्वर से संपर्क नहीं हुआ। थोड़ी देर बाद कोशिश कीजिए।");
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { "x-vivus-csrf": csrf, Accept: "application/json" },
      });
    } catch {
      // Even if the request fails, the local view is cleared below.
    }
    resetToLogin();
  }

  async function mutate(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body?: unknown,
  ): Promise<{ ok: boolean; data: ApiResult | null; status: number }> {
    try {
      const res = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          "x-vivus-csrf": csrf,
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = (await res.json().catch(() => null)) as ApiResult | null;
      if (res.status === 401) {
        resetToLogin();
        return { ok: false, data, status: 401 };
      }
      return { ok: res.ok && Boolean(data?.ok), data, status: res.status };
    } catch {
      return { ok: false, data: null, status: 0 };
    }
  }

  // ---- Messages ----
  async function setMessageStatus(id: string, status: MsgStatus) {
    setBusyKey(id);
    setNotice("");
    const { ok, data, status: code } = await mutate(
      `/api/admin/messages/${encodeURIComponent(id)}`,
      "PATCH",
      { status },
    );
    setBusyKey("");
    if (code === 401) return;
    if (!ok) {
      setNotice(String(data?.error ?? "स्थिति नहीं बदल सकी। फिर कोशिश कीजिए।"));
      return;
    }
    setNotice(`संदेश ${MSG_STATUS_LABELS[status]} के रूप में चिह्नित हुआ।`);
    await loadMessages(msgFilter);
  }

  async function deleteMessage(id: string) {
    setBusyKey(id);
    setNotice("");
    const { ok, data, status: code } = await mutate(
      `/api/admin/messages/${encodeURIComponent(id)}`,
      "DELETE",
    );
    setBusyKey("");
    if (code === 401) return;
    if (!ok) {
      setNotice(String(data?.error ?? "संदेश हटाया नहीं जा सका।"));
      return;
    }
    setDeleteMsgId("");
    setNotice("संदेश हटा दिया गया।");
    await loadMessages(msgFilter);
  }

  // ---- Testimonials ----
  async function handleTestimonialSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tstBusy) return;
    setTstFormMsg("");
    setTstFormOk(false);

    const name = tstForm.name.trim();
    const quote = tstForm.quote.trim();
    if (name.length < 2) {
      setTstFormMsg("प्रतिक्रिया देने वाले का नाम लिखिए।");
      return;
    }
    if (quote.length < 10) {
      setTstFormMsg("प्रतिक्रिया कम से कम 10 अक्षरों की लिखिए।");
      return;
    }
    if (!tstForm.consentConfirmed || !tstForm.verified) {
      setTstFormMsg(
        "प्रकाशित करने से पहले सहमति और सत्यता — दोनों की पुष्टि ज़रूरी है। बिना दोनों के इसे ड्राफ़्ट में भी नहीं रखा जा सकता।",
      );
      return;
    }

    setTstBusy(true);
    const { ok, data, status: code } = await mutate("/api/admin/testimonials", "POST", {
      name,
      role: tstForm.role.trim(),
      quote,
      consentConfirmed: tstForm.consentConfirmed,
      verified: tstForm.verified,
      status: tstForm.status,
    });
    setTstBusy(false);
    if (code === 401) return;
    if (!ok) {
      setTstFormMsg(String(data?.error ?? "प्रतिक्रिया सहेजी नहीं जा सकी।"));
      return;
    }
    setTstForm(EMPTY_TST);
    setTstFormOk(true);
    setTstFormMsg(
      tstForm.status === "approved"
        ? "प्रतिक्रिया दर्ज और प्रकाशित हो गई। होम पेज पर तुरंत दिखेगी।"
        : "प्रतिक्रिया ड्राफ़्ट में दर्ज हो गई। जब तैयार हों, तब प्रकाशित कीजिए।",
    );
    await loadTestimonials();
  }

  async function setTestimonialStatus(id: string, status: TstStatus) {
    setBusyKey(id);
    setTstActionError("");
    const { ok, data, status: code } = await mutate(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      "PATCH",
      { status },
    );
    setBusyKey("");
    if (code === 401) return;
    if (!ok) {
      setTstActionError(String(data?.error ?? "स्थिति नहीं बदल सकी।"));
      return;
    }
    await loadTestimonials();
  }

  async function deleteTestimonial(id: string) {
    setBusyKey(id);
    setTstActionError("");
    const { ok, data, status: code } = await mutate(
      `/api/admin/testimonials/${encodeURIComponent(id)}`,
      "DELETE",
    );
    setBusyKey("");
    if (code === 401) return;
    if (!ok) {
      setTstActionError(String(data?.error ?? "प्रतिक्रिया हटाई नहीं जा सकी।"));
      return;
    }
    setTstDeleteId("");
    await loadTestimonials();
  }

  // ---- Render ----
  if (phase === "loading") {
    return (
      <div className="admin-shell">
        <div className="container">
          <div className="case-loading" role="status">
            <Loader2 size={26} className="spin" aria-hidden="true" />
            <span>एडमिन सत्र जाँचा जा रहा है…</span>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "login") {
    return (
      <div className="admin-shell">
        <div className="container">
          <section className="admin-login" aria-labelledby="admin-login-title">
            <span className="eyebrow">
              <ShieldCheck size={17} aria-hidden="true" />
              केवल अधिकृत टीम के लिए
            </span>
            <h1 id="admin-login-title">एडमिन लॉगिन</h1>
            <p className="admin-login-lead">
              संपर्क संदेश, प्रतिक्रियाएँ और उनका प्रकाशन यहीं से संभाला जाता है। लॉगिन
              के लिए ईमेल, पासवर्ड और ऑथेंटिकेटर ऐप का 6 अंकों का कोड — तीनों ज़रूरी हैं।
            </p>

            <form className="admin-login-form" onSubmit={handleLogin} noValidate>
              {loginError ? (
                <p className="form-error-banner" role="alert">
                  <AlertCircle size={20} aria-hidden="true" />
                  <span>{loginError}</span>
                </p>
              ) : null}

              <div className="field">
                <label htmlFor="admin-email">ईमेल</label>
                <input
                  id="admin-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  autoComplete="username"
                  inputMode="email"
                  maxLength={254}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="admin-password">पासवर्ड</label>
                <div className="admin-pass-wrap">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                    maxLength={128}
                    required
                  />
                  <button
                    type="button"
                    className="admin-pass-toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "पासवर्ड छिपाइए" : "पासवर्ड दिखाइए"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff size={19} aria-hidden="true" />
                    ) : (
                      <Eye size={19} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="admin-totp">ऑथेंटिकेटर कोड (6 अंक)</label>
                <input
                  id="admin-totp"
                  type="text"
                  value={loginTotp}
                  onChange={(e) => setLoginTotp(e.target.value.replace(/[^\d\s]/g, "").slice(0, 7))}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  placeholder="000000"
                  maxLength={7}
                  className="admin-totp-input"
                  aria-describedby="admin-totp-hint"
                  required
                />
                <p className="field-hint" id="admin-totp-hint">
                  अपने ऑथेंटिकेटर ऐप में Vivus के लिए दिख रहा अभी का 6 अंकों का कोड।
                </p>
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loginBusy}>
                {loginBusy ? (
                  <>
                    <Loader2 size={21} className="spin" aria-hidden="true" />
                    जाँचा जा रहा है…
                  </>
                ) : (
                  <>
                    <KeyRound size={20} aria-hidden="true" />
                    लॉगिन कीजिए
                  </>
                )}
              </button>
            </form>

            <p className="admin-login-note">
              सत्र 8 घंटे में अपने आप समाप्त हो जाता है। बहुत ज़्यादा ग़लत कोशिशों पर लॉगिन
              कुछ देर के लिए रुक जाता है। एडमिन खाता केवल सर्वर पर कमांड से बनता है — कोई
              डिफ़ॉल्ट पासवर्ड नहीं होता।
            </p>
          </section>
        </div>
      </div>
    );
  }

  const filterCount = (value: MsgFilter): number => {
    if (value === "all") return summary.total;
    return summary[value];
  };

  return (
    <div className="admin-shell">
      <div className="container">
        <header className="admin-head">
          <div>
            <span className="eyebrow">एडमिन डैशबोर्ड</span>
            <h1>संदेश और प्रतिक्रियाएँ</h1>
            <p className="admin-head-sub">
              लॉगिन: <strong>{userEmail || "एडमिन"}</strong> · सत्र और CSRF टोकन सिर्फ़
              इसी टैब की मेमोरी में हैं।
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleLogout()}>
            <LogOut size={18} aria-hidden="true" />
            लॉगआउट
          </button>
        </header>

        {notice ? (
          <p className="admin-notice" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{notice}</span>
            <button type="button" className="case-notice-close" onClick={() => setNotice("")}>
              ठीक है
            </button>
          </p>
        ) : null}

        <div className="admin-grid">
          {/* ---------------- Contact inbox ---------------- */}
          <section className="admin-panel" aria-labelledby="admin-msg-title">
            <div className="admin-panel-head">
              <h2 id="admin-msg-title">
                <Inbox size={22} aria-hidden="true" />
                संपर्क संदेश
              </h2>
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={() => void loadMessages(msgFilter)}
                disabled={msgLoading}
              >
                <RefreshCw size={17} className={msgLoading ? "spin" : undefined} aria-hidden="true" />
                ताज़ा कीजिए
              </button>
            </div>

            <div className="admin-tabs" role="tablist" aria-label="संदेश छाँटिए">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  role="tab"
                  aria-selected={msgFilter === f.value}
                  className={`admin-tab${msgFilter === f.value ? " is-active" : ""}`}
                  onClick={() => setMsgFilter(f.value)}
                >
                  {f.label}
                  <span className="admin-tab-count">{filterCount(f.value)}</span>
                </button>
              ))}
            </div>

            {msgError ? (
              <p className="form-error-banner" role="alert">
                <AlertCircle size={20} aria-hidden="true" />
                <span>{msgError}</span>
              </p>
            ) : null}

            {msgLoading && messages.length === 0 ? (
              <p className="admin-empty" role="status">
                <Loader2 size={20} className="spin" aria-hidden="true" />
                संदेश लोड हो रहे हैं…
              </p>
            ) : messages.length === 0 ? (
              <p className="admin-empty">
                {msgFilter === "all"
                  ? "अभी कोई संपर्क संदेश नहीं आया है। जब कोई “मदद” पेज से संदेश भेजेगा, वह यहाँ दिखेगा।"
                  : `“${FILTERS.find((f) => f.value === msgFilter)?.label}” स्थिति में कोई संदेश नहीं है।`}
              </p>
            ) : (
              <ul className="admin-msg-list">
                {messages.map((m) => {
                  const busy = busyKey === m.id;
                  return (
                    <li key={m.id} className={`admin-msg admin-msg--${m.status}`}>
                      <div className="admin-msg-top">
                        <div>
                          <span className="admin-msg-ref">{m.reference}</span>
                          <span className={`admin-badge admin-badge--${m.status}`}>
                            {MSG_STATUS_LABELS[m.status]}
                          </span>
                        </div>
                        <span className="admin-msg-date">{formatHindiDateTime(m.createdAt)}</span>
                      </div>

                      <h3 className="admin-msg-name">
                        {m.name}
                        <span className="admin-msg-topic">· {topicLabel(m.topic)}</span>
                      </h3>

                      <div className="admin-msg-contact">
                        {m.email ? (
                          <a href={`mailto:${m.email}`}>
                            <Mail size={16} aria-hidden="true" />
                            {m.email}
                          </a>
                        ) : null}
                        {m.phone ? (
                          <a href={`tel:${m.phone}`}>
                            <Phone size={16} aria-hidden="true" />
                            {m.phone}
                          </a>
                        ) : null}
                      </div>

                      <p className="admin-msg-body">{m.message}</p>

                      <div className="admin-msg-actions">
                        <div className="admin-status-btns" role="group" aria-label="संदेश की स्थिति बदलिए">
                          {(["new", "read", "resolved"] as MsgStatus[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              className={`admin-status-btn${m.status === s ? " is-current" : ""}`}
                              onClick={() => void setMessageStatus(m.id, s)}
                              disabled={busy || m.status === s}
                              aria-pressed={m.status === s}
                            >
                              {MSG_STATUS_LABELS[s]}
                            </button>
                          ))}
                        </div>

                        {deleteMsgId === m.id ? (
                          <span className="admin-inline-confirm">
                            <span>पक्का हटाना है?</span>
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              onClick={() => void deleteMessage(m.id)}
                              disabled={busy}
                            >
                              हाँ, हटाइए
                            </button>
                            <button
                              type="button"
                              className="btn btn-quiet btn-xs"
                              onClick={() => setDeleteMsgId("")}
                              disabled={busy}
                            >
                              नहीं
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="admin-icon-btn"
                            onClick={() => setDeleteMsgId(m.id)}
                            disabled={busy}
                            aria-label={`संदेश ${m.reference} हटाइए`}
                          >
                            {busy ? (
                              <Loader2 size={17} className="spin" aria-hidden="true" />
                            ) : (
                              <Trash2 size={17} aria-hidden="true" />
                            )}
                            हटाइए
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* ---------------- Testimonials ---------------- */}
          <section className="admin-panel" aria-labelledby="admin-tst-title">
            <div className="admin-panel-head">
              <h2 id="admin-tst-title">
                <MessageSquareQuote size={22} aria-hidden="true" />
                प्रतिक्रियाएँ (टेस्टिमोनियल)
              </h2>
            </div>

            <div className="admin-rules">
              <ShieldCheck size={19} aria-hidden="true" />
              <p>
                <strong>कोई नक़ली प्रतिक्रिया नहीं।</strong> यहाँ सिर्फ़ वही प्रतिक्रिया
                दर्ज कीजिए जो किसी असली व्यक्ति ने आपको दी हो, जिसे प्रकाशित करने की
                उसकी सहमति हो, और जिसकी आपने ख़ुद पुष्टि की हो। बिना दोनों पुष्टियों के
                प्रविष्टि प्रकाशित नहीं हो सकती — और ड्राफ़्ट भी तभी बनती है जब दोनों
                पुष्टियाँ हों। जब तक कोई स्वीकृत प्रतिक्रिया न हो, होम पेज पर ईमानदारी
                से “पहला पायलट अभी चल रहा है” दिखता है।
              </p>
            </div>

            <form className="admin-tst-form" onSubmit={handleTestimonialSubmit} noValidate>
              <h3>नई प्रतिक्रिया दर्ज कीजिए</h3>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="tst-name">व्यक्ति का नाम</label>
                  <input
                    id="tst-name"
                    type="text"
                    value={tstForm.name}
                    onChange={(e) => {
                      setTstForm((f) => ({ ...f, name: e.target.value }));
                      setTstFormOk(false);
                    }}
                    maxLength={80}
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="tst-role">पहचान (चाहें तो)</label>
                  <input
                    id="tst-role"
                    type="text"
                    value={tstForm.role}
                    onChange={(e) => setTstForm((f) => ({ ...f, role: e.target.value }))}
                    placeholder="जैसे: बरवाला, हिसार"
                    maxLength={100}
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="tst-quote">प्रतिक्रिया (10–600 अक्षर)</label>
                <textarea
                  id="tst-quote"
                  rows={3}
                  value={tstForm.quote}
                  onChange={(e) => {
                    setTstForm((f) => ({ ...f, quote: e.target.value }));
                    setTstFormOk(false);
                  }}
                  maxLength={600}
                  placeholder="व्यक्ति ने जिन शब्दों में कहा, वही लिखिए।"
                  required
                />
                <p className="field-hint field-count" aria-hidden="true">
                  {tstForm.quote.trim().length} / 600
                </p>
              </div>

              <div className="admin-attest">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={tstForm.consentConfirmed}
                    onChange={(e) => {
                      setTstForm((f) => ({ ...f, consentConfirmed: e.target.checked }));
                      setTstFormOk(false);
                    }}
                  />
                  <span>
                    मुझे व्यक्ति की सहमति मिली है कि उसकी यह बात (उसके नाम के साथ) Vivus की
                    वेबसाइट पर प्रकाशित की जा सकती है। वह इसे कभी भी हटाने के लिए कह सकता है।
                  </span>
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={tstForm.verified}
                    onChange={(e) => {
                      setTstForm((f) => ({ ...f, verified: e.target.checked }));
                      setTstFormOk(false);
                    }}
                  />
                  <span>
                    मैंने ख़ुद उस व्यक्ति से बात करके पुष्टि की है कि यह प्रतिक्रिया असली है,
                    मैंने उसे नहीं लिखी और यह किसी सरकारी कार्यालय की ओर से नहीं है।
                  </span>
                </label>
              </div>

              <div className="admin-tst-submit-row">
                <div className="field admin-tst-status">
                  <label htmlFor="tst-status">स्थिति</label>
                  <select
                    id="tst-status"
                    value={tstForm.status}
                    onChange={(e) =>
                      setTstForm((f) => ({ ...f, status: e.target.value as TstStatus }))
                    }
                  >
                    <option value="draft">ड्राफ़्ट (अभी प्रकाशित नहीं)</option>
                    <option value="approved">स्वीकृत (होम पेज पर प्रकाशित करें)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={tstBusy}
                >
                  {tstBusy ? (
                    <>
                      <Loader2 size={19} className="spin" aria-hidden="true" />
                      सहेजा जा रहा है…
                    </>
                  ) : (
                    "प्रतिक्रिया सहेजिए"
                  )}
                </button>
              </div>

              {tstFormMsg ? (
                <p
                  className={tstFormOk ? "inline-success" : "form-error-banner"}
                  role={tstFormOk ? "status" : "alert"}
                >
                  {tstFormOk ? (
                    <CheckCircle2 size={18} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={18} aria-hidden="true" />
                  )}
                  <span>{tstFormMsg}</span>
                </p>
              ) : null}
            </form>

            <div className="admin-tst-list-wrap">
              <h3>दर्ज प्रतिक्रियाएँ ({testimonials.length})</h3>
              {tstError ? (
                <p className="form-error-banner" role="alert">
                  <AlertCircle size={20} aria-hidden="true" />
                  <span>{tstError}</span>
                </p>
              ) : null}
              {tstActionError ? (
                <p className="form-error-banner" role="alert">
                  <AlertCircle size={20} aria-hidden="true" />
                  <span>{tstActionError}</span>
                </p>
              ) : null}
              {testimonials.length === 0 ? (
                <p className="admin-empty">
                  अभी कोई प्रतिक्रिया दर्ज नहीं है। जब तक कोई असली, सहमति-प्राप्त प्रतिक्रिया
                  स्वीकृत न हो, होम पेज पर पारदर्शी “पहला पायलट” वाला हिस्सा दिखता रहेगा।
                </p>
              ) : (
                <ul className="admin-tst-list">
                  {testimonials.map((t) => {
                    const busy = busyKey === t.id;
                    return (
                      <li key={t.id} className={`admin-tst admin-tst--${t.status}`}>
                        <div className="admin-tst-top">
                          <div>
                            <strong>{t.name}</strong>
                            {t.role ? <span className="admin-tst-role"> · {t.role}</span> : null}
                          </div>
                          <span className={`admin-badge admin-badge--${t.status === "approved" ? "resolved" : "draft"}`}>
                            {t.status === "approved" ? "प्रकाशित" : "ड्राफ़्ट"}
                          </span>
                        </div>
                        <p className="admin-tst-quote">“{t.quote}”</p>
                        <p className="admin-tst-meta">
                          सहमति: {t.consentConfirmed ? "हाँ" : "नहीं"} · सत्यापन:{" "}
                          {t.verified ? "हाँ" : "नहीं"} · दर्ज: {formatHindiDateTime(t.createdAt)}
                          {t.publishedAt ? ` · प्रकाशित: ${formatHindiDateTime(t.publishedAt)}` : ""}
                        </p>
                        <div className="admin-msg-actions">
                          {t.status === "draft" ? (
                            <button
                              type="button"
                              className="admin-status-btn is-current"
                              onClick={() => void setTestimonialStatus(t.id, "approved")}
                              disabled={busy || !t.consentConfirmed || !t.verified}
                            >
                              प्रकाशित कीजिए
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="admin-status-btn is-current"
                              onClick={() => void setTestimonialStatus(t.id, "draft")}
                              disabled={busy}
                            >
                              ड्राफ़्ट में लौटाइए
                            </button>
                          )}

                          {tstDeleteId === t.id ? (
                            <span className="admin-inline-confirm">
                              <span>पक्का हटाना है?</span>
                              <button
                                type="button"
                                className="btn btn-danger btn-xs"
                                onClick={() => void deleteTestimonial(t.id)}
                                disabled={busy}
                              >
                                हाँ, हटाइए
                              </button>
                              <button
                                type="button"
                                className="btn btn-quiet btn-xs"
                                onClick={() => setTstDeleteId("")}
                                disabled={busy}
                              >
                                नहीं
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => setTstDeleteId(t.id)}
                              disabled={busy}
                              aria-label={`${t.name} की प्रतिक्रिया हटाइए`}
                            >
                              {busy ? (
                                <Loader2 size={17} className="spin" aria-hidden="true" />
                              ) : (
                                <Trash2 size={17} aria-hidden="true" />
                              )}
                              हटाइए
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
