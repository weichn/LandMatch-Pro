import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// 臺/台 正規化，讓「臺北市」和「台北市」視為相同
function normalizeText(text) {
  return String(text || "").replace(/臺/g, "台").trim();
}

// 從服務項目名稱拆出關鍵字，對專長自由文字做包含比對
// 例：「不動產買賣過戶」→ 買賣、過戶；「遺產繼承登記」→ 繼承
const serviceKeywords = {
  不動產買賣過戶: ["買賣", "過戶"],
  房屋贈與過戶: ["贈與", "過戶"],
  遺產繼承登記: ["繼承"],
  遺產分割協議: ["繼承", "分割"],
  夫妻贈與: ["贈與"],
  "土地／建物所有權移轉": ["移轉", "土地", "建物"],
  "土地分割、合併": ["分割", "合併", "土地"],
  土地持分移轉: ["持分", "移轉", "土地"],
  信託登記: ["信託"],
  銀行抵押權設定: ["抵押", "貸款"],
  民間抵押權設定: ["抵押"],
  抵押權塗銷: ["塗銷", "抵押"],
  最高限額抵押權設定: ["抵押"],
  預告登記: ["預告"],
  "查封／假扣押登記": ["查封", "假扣押"],
  實價登錄申報: ["實價"],
  租賃相關登記: ["租賃", "租"],
  地上權登記: ["地上權"],
  農地移轉與農地贈與: ["農地"],
  共有物分割: ["共有", "分割"],
  "更正登記／限制登記": ["更正", "限制"],
  地政資料申請與謄本調閱: ["謄本"],
  其他地政相關服務: [],
};

function matchesCity(agent, city) {
  if (!city) return true;
  const agentCity = normalizeText(agent.city);
  const target = normalizeText(city);
  if (!agentCity) return false;
  return agentCity.includes(target) || target.includes(agentCity);
}

function matchesService(agent, service) {
  if (!service) return true;
  const specialty = normalizeText(agent.specialty);
  if (!specialty) return false;
  if (specialty.includes(normalizeText(service))) return true;
  const keywords = serviceKeywords[service] || [service];
  return keywords.some((keyword) => specialty.includes(keyword));
}

function AgentCard({ filter, onClearFilter }) {
  const [agents, setAgents] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getAgents();
  }, []);

  async function getAgents() {
    const { data, error } = await supabase
      .from("agent_listings")
      .select("*")
      .order("rating", { ascending: false });

    if (error) {
      console.error("讀取地政士失敗：", error);
      setErrorMessage("目前無法讀取推薦地政士。");
      setLoaded(true);
      return;
    }

    setAgents(data || []);
    setLoaded(true);
  }

  function goToDemandForm() {
    document.getElementById("demand-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const city = filter?.city || "";
  const service = filter?.service || "";
  const isFiltering = Boolean(city || service);
  const visibleAgents = agents.filter(
    (agent) => matchesCity(agent, city) && matchesService(agent, service),
  );

  return (
    <section id="agent-list">
      <h2>⭐ 推薦地政士</h2>

      <p>為保障雙方隱私，聯絡方式將於媒合成功後提供。</p>

      {errorMessage && <p>{errorMessage}</p>}

      {!errorMessage && loaded && isFiltering && (
        <p>
          目前篩選：{[city, service].filter(Boolean).join("｜")}，共{" "}
          {visibleAgents.length} 位地政士。
          <button type="button" onClick={() => onClearFilter?.()}>
            顯示全部
          </button>
        </p>
      )}

      {!errorMessage && loaded && agents.length === 0 && (
        <p>目前尚無地政士資料。</p>
      )}

      {!errorMessage &&
        loaded &&
        agents.length > 0 &&
        visibleAgents.length === 0 && (
          <p>
            這個條件目前沒有符合的地政士，可以換個縣市或服務項目，或直接免費發案讓地政士來找您。
            <button type="button" onClick={() => onClearFilter?.()}>
              顯示全部
            </button>
          </p>
        )}

      <div className="agent-list">
        {visibleAgents.map((agent) => (
          <div className="agent-card" key={agent.id}>
            <h3>👨‍💼 {agent.display_name}</h3>

            <p>📍 {agent.city || "未設定地區"}</p>

            <p className="star">
              ⭐⭐⭐⭐⭐
              <span>{Number(agent.rating || 5).toFixed(1)} 分</span>
            </p>

            <p>專長：{agent.specialty || "一般房地服務"}</p>

            <p>完成案件：{agent.completed_cases || 0} 件</p>

            <button onClick={goToDemandForm}>🤝 透過平台媒合</button>
          </div>
        ))}
      </div>
    </section>
  );
}

export default AgentCard;
