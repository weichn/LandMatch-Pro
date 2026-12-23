import { useState } from "react";
import { supabase } from "../lib/supabase";

// 民眾與地政士分開入口，共用同一帳號系統：
// 註冊時以 intended_role 記錄身分，地政士另填事務所資料並送 agent_applications 審核；
// 登入後由 profiles.role 決定顯示功能，不需重複註冊。
function AuthBox({ initialMode = "login", initialAudience = "client" }) {
  const [mode, setMode] = useState(initialMode);
  const [audience, setAudience] = useState(initialAudience);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    office_name: "",
    license_number: "",
    city: "",
    specialty: "",
  });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAgent = audience === "agent";
  const audienceLabel = isAgent ? "地政士" : "民眾";

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  }

  async function submitAgentApplication(userId) {
    const { error } = await supabase.from("agent_applications").insert([
      {
        user_id: userId,
        office_name: formData.office_name,
        license_number: formData.license_number,
        city: formData.city,
        specialty: formData.specialty,
      },
    ]);
    // 23505 = 已送出過申請，視為完成
    return !error || error.code === "23505";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!formData.email || !formData.password) {
      setMessage("請輸入 Email 與密碼。");
      return;
    }
    if (mode === "signup" && (!formData.name || !formData.phone)) {
      setMessage("請完整填寫姓名與電話。");
      return;
    }
    if (
      mode === "signup" &&
      isAgent &&
      (!formData.office_name || !formData.license_number || !formData.city)
    ) {
      setMessage("請完整填寫事務所名稱、證書字號與執業縣市。");
      return;
    }

    setIsSubmitting(true);

    if (mode === "signup") {
      const metadata = {
        name: formData.name,
        phone: formData.phone,
        intended_role: audience,
      };
      if (isAgent) {
        metadata.office_name = formData.office_name;
        metadata.license_number = formData.license_number;
        metadata.city = formData.city;
        metadata.specialty = formData.specialty;
      }

      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: { data: metadata },
      });

      if (error) {
        setIsSubmitting(false);
        console.error("註冊失敗：", error);
        setMessage(error.message);
        return;
      }

      if (data.user && !data.session) {
        setIsSubmitting(false);
        setMessage(
          isAgent
            ? "地政士註冊成功！請到 Email 信箱完成驗證，再從「地政士登入」登入，系統會自動送出地政士身份審核。"
            : "民眾註冊成功！請到 Email 信箱完成驗證後再登入。"
        );
        return;
      }

      if (isAgent && data.user) {
        const ok = await submitAgentApplication(data.user.id);
        setIsSubmitting(false);
        setMessage(
          ok
            ? "地政士註冊成功，身份申請已送出，等待平台審核；審核通過後即可使用地政士後台。"
            : "註冊成功，但地政士申請送出失敗，請登入後在「申請成為地政士」再送出一次。"
        );
        return;
      }

      setIsSubmitting(false);
      setMessage("民眾註冊成功，您已登入地政媒合通，可免費發布需求。");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: formData.email,
      password: formData.password,
    });

    setIsSubmitting(false);

    if (error) {
      console.error("登入失敗：", error);
      setMessage("登入失敗，請確認 Email 與密碼。");
      return;
    }

    setMessage(`${audienceLabel}登入成功！`);
  }

  function switchAudience(next) {
    setAudience(next);
    setMessage("");
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setMessage("");
  }

  return (
    <section className="auth-box">
      <div className="auth-audience-tabs" role="tablist" aria-label="選擇身分">
        <button
          type="button"
          role="tab"
          aria-selected={!isAgent}
          className={!isAgent ? "auth-tab active" : "auth-tab"}
          onClick={() => switchAudience("client")}
        >
          🙋 民眾登入／註冊
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isAgent}
          className={isAgent ? "auth-tab active" : "auth-tab"}
          onClick={() => switchAudience("agent")}
        >
          👨‍💼 地政士登入／註冊
        </button>
      </div>

      <h2>
        {mode === "login"
          ? `🔐 ${audienceLabel}登入`
          : `📝 ${audienceLabel}註冊`}
      </h2>

      <p>
        {isAgent
          ? "地政士免費註冊，審核通過送 10 點媒合點數。"
          : "民眾註冊後可免費發布房地需求，匿名媒合地政士。"}
      </p>

      <div>
        {mode === "login" ? (
          <button type="button" onClick={() => switchMode("signup")}>
            還沒有{audienceLabel}帳號？前往{audienceLabel}註冊
          </button>
        ) : (
          <button type="button" onClick={() => switchMode("login")}>
            已有{audienceLabel}帳號？前往{audienceLabel}登入
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {mode === "signup" && (
          <>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder={isAgent ? "地政士姓名" : "您的姓名"}
            />
            <input
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="聯絡電話"
            />
            {isAgent && (
              <>
                <input
                  name="office_name"
                  value={formData.office_name}
                  onChange={handleChange}
                  placeholder="地政士事務所名稱"
                />
                <input
                  name="license_number"
                  value={formData.license_number}
                  onChange={handleChange}
                  placeholder="地政士證書字號"
                />
                <input
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="執業縣市"
                />
                <textarea
                  name="specialty"
                  value={formData.specialty}
                  onChange={handleChange}
                  placeholder="專長，例如：買賣、繼承、贈與"
                />
              </>
            )}
          </>
        )}

        <input
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="Email"
        />
        <input
          name="password"
          type="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="密碼（至少 6 個字元）"
        />

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "處理中..."
            : mode === "login"
              ? `${audienceLabel}登入`
              : `建立${audienceLabel}帳號`}
        </button>
      </form>

      <p className="auth-note">
        民眾與地政士共用同一帳號系統，登入後依您原本的身分顯示功能，不用重複註冊。
      </p>

      {message && <p>{message}</p>}
    </section>
  );
}

export default AuthBox;
