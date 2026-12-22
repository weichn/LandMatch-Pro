import { useState } from "react";

const cities = [
  "基隆市",
  "臺北市",
  "新北市",
  "桃園市",
  "新竹市",
  "新竹縣",
  "苗栗縣",
  "臺中市",
  "彰化縣",
  "南投縣",
  "雲林縣",
  "嘉義市",
  "嘉義縣",
  "臺南市",
  "高雄市",
  "屏東縣",
  "宜蘭縣",
  "花蓮縣",
  "臺東縣",
  "澎湖縣",
  "金門縣",
  "連江縣",
];

const services = [
  "不動產買賣過戶",
  "房屋贈與過戶",
  "遺產繼承登記",
  "遺產分割協議",
  "夫妻贈與",
  "土地／建物所有權移轉",
  "土地分割、合併",
  "土地持分移轉",
  "信託登記",
  "銀行抵押權設定",
  "民間抵押權設定",
  "抵押權塗銷",
  "最高限額抵押權設定",
  "預告登記",
  "查封／假扣押登記",
  "實價登錄申報",
  "租賃相關登記",
  "地上權登記",
  "農地移轉與農地贈與",
  "共有物分割",
  "更正登記／限制登記",
  "地政資料申請與謄本調閱",
  "其他地政相關服務",
];

function SearchBox({ onSearch }) {
  const [city, setCity] = useState("");
  const [service, setService] = useState("");

  function handleSearch() {
    onSearch?.({ city, service });
  }

  function handleClear() {
    setCity("");
    setService("");
    onSearch?.({ city: "", service: "" });
  }

  return (
    <section className="search-box">
      <h2>🔍 找到適合您的地政士</h2>

      <p>請選擇您的地區與需要協助的服務項目</p>

      <select value={city} onChange={(event) => setCity(event.target.value)}>
        <option value="">📍 選擇縣市（全部）</option>

        {cities.map((cityName) => (
          <option key={cityName}>{cityName}</option>
        ))}
      </select>

      <select
        value={service}
        onChange={(event) => setService(event.target.value)}
      >
        <option value="">📄 選擇服務項目（全部）</option>

        {services.map((serviceName) => (
          <option key={serviceName}>{serviceName}</option>
        ))}
      </select>

      <button type="button" onClick={handleSearch}>
        🔍 開始搜尋
      </button>

      {(city || service) && (
        <button type="button" onClick={handleClear}>
          清除篩選
        </button>
      )}
    </section>
  );
}

export default SearchBox;
