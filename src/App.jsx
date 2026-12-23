import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import "./App.css";
import Header from "./components/Header";
import AuthBox from "./components/AuthBox";
import SearchBox from "./components/SearchBox";
import AgentCard from "./components/AgentCard";
import DemandForm from "./components/DemandForm";
import PaidMatchDashboard from "./components/PaidMatchDashboard";
import AdminDashboard from "./components/AdminDashboard";
import AgentApplicationForm from "./components/AgentApplicationForm";
import AgentProfileEditor from "./components/AgentProfileEditor";
import PurchasePoints from "./components/PurchasePoints";
import TopUpReview from "./components/TopUpReview";
import MyChats from "./components/MyChats";
import HomeHero from "./components/HomeHero";
import PublicCasePool from "./components/PublicCasePool";
import Footer from "./components/Footer";
import OperationsDashboard from "./components/OperationsDashboard";
import BackToTop from "./components/BackToTop";
import CoverageStatus from "./components/CoverageStatus";

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
const [authMode, setAuthMode] = useState("login");
  const [authAudience, setAuthAudience] = useState("client");
  const [searchFilter, setSearchFilter] = useState({ city: "", service: "" });
  const [searchResetKey, setSearchResetKey] = useState(0);

  useEffect(() => {
    getSession();

        const visitKey = "landmatch_visit_recorded";

    if (!sessionStorage.getItem(visitKey)) {
      sessionStorage.setItem(visitKey, "true");

      supabase.rpc("record_page_visit").then(({ error }) => {
        if (error) {
          console.error("記錄瀏覽失敗：", error);
        }
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);

      if (currentSession) {
        getProfile(currentSession.user);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function getSession() {
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession();

    setSession(currentSession);

    if (currentSession) {
      await getProfile(currentSession.user);
    } else {
      setLoading(false);
    }
  }

  async function getProfile(user) {
    const { data, error } = await supabase
      .from("profiles")
      .select("name, role, points")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("讀取帳號資料失敗：", error);
      setLoading(false);
      return;
    }

    setProfile(data);
    setLoading(false);
    ensurePendingAgentApplication(user, data);
  }

  // 地政士註冊需先驗證 Email 時，登入後自動補送身份申請（只送一次）
  async function ensurePendingAgentApplication(user, profileData) {
    const meta = user?.user_metadata || {};
    if (profileData?.role !== "client" || meta.intended_role !== "agent") return;
    if (!meta.office_name || !meta.license_number || !meta.city) return;
    const key = `landmatch_agent_application_sent_${user.id}`;
    if (localStorage.getItem(key)) return;
    const { data: existing } = await supabase
      .from("agent_applications")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (existing) {
      localStorage.setItem(key, "true");
      return;
    }
    const { error } = await supabase.from("agent_applications").insert([
      {
        user_id: user.id,
        office_name: meta.office_name,
        license_number: meta.license_number,
        city: meta.city,
        specialty: meta.specialty || "",
      },
    ]);
    if (!error || error.code === "23505") localStorage.setItem(key, "true");
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  function openAuth(mode, audience = "client") {
  setAuthMode(mode);
  setAuthAudience(audience);
  setShowAuth(true);

  setTimeout(() => {
    document.querySelector(".auth-box")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 100);
}

  function handleSearch(filter) {
    setSearchFilter(filter);
    if (filter.city || filter.service) {
      setTimeout(() => {
        document.getElementById("agent-list")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  }

  function clearSearchFilter() {
    setSearchFilter({ city: "", service: "" });
    setSearchResetKey((key) => key + 1);
  }

  const canViewAgentDashboard =
    profile?.role === "agent" || profile?.role === "admin";

  return (
    <div>
      <Header
  onOpenAuth={openAuth}
  isLoggedIn={Boolean(session)}
  onLogout={handleLogout}
/>

      <main>
        <HomeHero />

        <PublicCasePool />
        <CoverageStatus />
        {loading && <p>帳號資料讀取中...</p>}

        {!loading && !session && showAuth && (
  <AuthBox key={`${authMode}-${authAudience}`} initialMode={authMode} initialAudience={authAudience} />
)}

        {!loading && session && (
          <section className="account-status">
            <h2>
              👋 歡迎回來，{profile?.name || "地政媒合通使用者"}
            </h2>

            <p>
              目前身份：{profile?.role === "agent" ? "地政士" : profile?.role === "admin" ? "管理員" : "民眾"}
            </p>

            {profile?.role === "agent" && (
  <p>
    💎 可用媒合點數：{profile?.points || 0} 點
  </p>
)}

           <button
  type="button"
  onClick={() => {
    window.location.href = "/delete-account.html";
  }}
>
  申請刪除帳號
</button>

<button
  type="button"
  onClick={handleLogout}
>
  登出
</button>
          </section>
        )}

        {!loading && profile?.role === "admin" && (
  <OperationsDashboard />
)}
        
        {!loading && profile?.role === "admin" && (
          <AdminDashboard />
        )}

        {!loading && profile?.role === "admin" && (
  <TopUpReview />
)}

{!loading && session && profile?.role === "client" && (
  <AgentApplicationForm />
)}

{!loading && session && profile?.role === "agent" && (
  <AgentProfileEditor />
)}

{!loading && session && profile?.role === "agent" && (
  <PurchasePoints />
)}
        <SearchBox key={searchResetKey} onSearch={handleSearch} />

        <AgentCard filter={searchFilter} onClearFilter={clearSearchFilter} />

        <DemandForm />

        {profile?.role === "agent" && <PaidMatchDashboard />}

        {!loading &&
  session &&
  (profile?.role === "client" || profile?.role === "agent") && (
    <MyChats role={profile.role} />
  )}

        
      </main>

      <BackToTop />

      <Footer onOpenAdminLogin={() => openAuth("login")} />
    </div>
  );
}

export default App;