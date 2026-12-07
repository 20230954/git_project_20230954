// 한글 장소 검색을 지원하는 OpenStreetMap 지명 검색 API 주소입니다.
const GEOCODING_API_URL = "https://nominatim.openstreetmap.org/search";
// Open-Meteo 현재 날씨 API의 주소를 한곳에 보관합니다.
const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast";
// 현재 진행 중인 요청을 취소할 때 사용할 컨트롤러입니다.
let activeRequestController = null;
// 화면에서 사용하는 HTML 요소를 이름으로 찾습니다.
const elements = {
  // 검색 폼을 찾습니다.
  searchForm: document.querySelector("#search-form"),
  // 장소 입력란을 찾습니다.
  placeInput: document.querySelector("#place-input"),
  // 검색 결과 안내 문구를 찾습니다.
  searchHint: document.querySelector("#search-hint"),
  // 상태 메시지 바깥 영역을 찾습니다.
  statusMessage: document.querySelector("#status-message"),
  // 상태 메시지의 실제 문구를 찾습니다.
  statusText: document.querySelector("#status-text"),
  // 현재 날씨 카드 전체를 찾습니다.
  weatherCard: document.querySelector("#weather-card"),
  // 현재 위치 버튼을 찾습니다.
  locationButton: document.querySelector("#location-button"),
  // 장소 이름을 표시할 영역을 찾습니다.
  locationName: document.querySelector("#location-name"),
  // 장소 보충 정보를 표시할 영역을 찾습니다.
  locationDetail: document.querySelector("#location-detail"),
  // 날씨 데이터의 기준 시각을 표시할 영역을 찾습니다.
  updatedTime: document.querySelector("#updated-time"),
  // 현재 기온을 표시할 영역을 찾습니다.
  temperature: document.querySelector("#temperature"),
  // 날씨 상태 아이콘을 표시할 영역을 찾습니다.
  weatherEmoji: document.querySelector("#weather-emoji"),
  // 한국어 날씨 상태를 표시할 영역을 찾습니다.
  weatherDescription: document.querySelector("#weather-description"),
  // 체감 기온을 표시할 영역을 찾습니다.
  feelsLike: document.querySelector("#feels-like"),
  // 습도를 표시할 영역을 찾습니다.
  humidity: document.querySelector("#humidity"),
  // 바람 속도를 표시할 영역을 찾습니다.
  windSpeed: document.querySelector("#wind-speed"),
  // 현재 강수량을 표시할 영역을 찾습니다.
  precipitation: document.querySelector("#precipitation"),
};
// 날씨 조회에 필요한 DOM 요소가 정상적으로 존재하는지 확인합니다.
function checkRequiredElements() {
  // 모든 필수 요소가 존재하면 화면을 사용할 수 있습니다.
  return Object.values(elements).every((element) => element !== null);
}
// 화면의 상태 안내 문구와 로딩 표시를 갱신합니다.
function showStatus(message, type = "loading") {
  // 상태 메시지를 화면에 보여줍니다.
  elements.statusMessage.hidden = false;
  // 사용자에게 전달할 내용을 업데이트합니다.
  elements.statusText.textContent = message;
  // 로딩 중이 아닐 때는 회전 점을 숨깁니다.
  elements.statusMessage.querySelector(".loading-dot").hidden = type !== "loading";
  // 오류 메시지는 붉은색, 안내는 기본색으로 표시합니다.
  elements.statusMessage.classList.toggle("is-error", type === "error");
  // 데이터 조회가 끝난 경우 날씨 카드가 있으면 상태 줄을 감춥니다.
  if (type === "success") elements.statusMessage.hidden = true;
}
// 검색창 아래 안내 문구와 오류 색상을 업데이트합니다.
function showSearchHint(message, isError = false) {
  // 검색창 아래에 사용자 안내를 표시합니다.
  elements.searchHint.textContent = message;
  // 입력 오류일 때에만 안내 문구를 오류 색상으로 바꿉니다.
  elements.searchHint.classList.toggle("is-error", isError);
}
// 새 날씨 조회를 시작하기 전에 이전 네트워크 요청을 취소합니다.
function startNewRequest() {
  // 이전 요청이 아직 진행 중이면 불필요한 응답을 취소합니다.
  if (activeRequestController) activeRequestController.abort();
  // 현재 조회를 취소할 수 있는 새 컨트롤러를 만듭니다.
  activeRequestController = new AbortController();
  // 새 요청의 중단 신호를 호출자에게 돌려줍니다.
  return activeRequestController.signal;
}
// 외부 API에서 JSON 데이터를 받아 응답 오류를 확인합니다.
async function fetchJson(url, signal) {
  // 네트워크 요청을 보내고 응답을 기다립니다.
  const response = await fetch(url, { signal });
  // 서버가 오류 상태 코드를 반환했으면 명확한 오류를 발생시킵니다.
  if (!response.ok) throw new Error("데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
  // 정상 응답의 JSON 본문을 반환합니다.
  return response.json();
}
// 장소 이름으로 지명을 찾고 날씨 API에 필요한 좌표를 반환합니다.
async function findPlaceByName(placeName, signal) {
  // 검색어와 한국어 결과 설정을 URL 쿼리 문자열에 안전하게 담습니다.
  const query = new URLSearchParams({ q: placeName, format: "jsonv2", addressdetails: "1", limit: "8", "accept-language": "ko" });
  // 지명 검색 API에서 검색 결과를 받습니다.
  const searchResults = await fetchJson(`${GEOCODING_API_URL}?${query}`, signal);
  // 장소를 찾지 못했을 때 명확한 오류를 표시합니다.
  if (!Array.isArray(searchResults) || searchResults.length === 0) {
    // 검색 결과가 비어 있음을 검색 흐름에 알립니다.
    throw new Error("장소를 찾지 못했어요. 도시 이름을 확인해 주세요.");
  }
  // 검색 결과 중 가장 관련도가 높은 첫 장소를 사용합니다.
  const firstPlace = searchResults[0];
  // API가 보내는 주소 정보를 간단한 화면 표시 형식으로 정리합니다.
  const address = firstPlace.address || {};
  // 위도와 경도 문자열을 숫자로 변환합니다.
  const latitude = Number(firstPlace.lat);
  // 경도 문자열을 숫자로 변환합니다.
  const longitude = Number(firstPlace.lon);
  // 검색 결과에 유효한 좌표가 없으면 날씨 요청을 중단합니다.
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    // 좌표가 없는 검색 결과를 사용자에게 알립니다.
    throw new Error("장소의 위치를 확인하지 못했어요. 다른 이름으로 검색해 주세요.");
  }
  // 날씨 조회와 화면 표시에서 공통으로 사용하는 장소 정보를 반환합니다.
  return {
    // 지도 서비스가 제공한 이름을 표시 이름으로 사용합니다.
    name: firstPlace.name || placeName,
    // 위도 좌표를 숫자로 전달합니다.
    latitude,
    // 경도 좌표를 숫자로 전달합니다.
    longitude,
    // 주소에서 행정 구역을 찾아 세부 정보로 사용합니다.
    admin1: address.state || address.province || address.region || address.county || "",
    // 검색한 장소가 속한 국가 이름을 함께 표시합니다.
    country: address.country || "",
  };
}
// 날씨 코드에 해당하는 쉬운 한국어 상태와 아이콘을 반환합니다.
function getWeatherDescription(weatherCode, isDay) {
  // 맑은 날의 낮과 밤을 구분해 안내합니다.
  if (weatherCode === 0) return { text: isDay ? "날씨좋음" : "맑은 밤", emoji: isDay ? "☀️" : "🌙" };
  // 약간의 구름이 있는 상태를 안내합니다.
  if ([1, 2].includes(weatherCode)) return { text: "구름 조금", emoji: isDay ? "🌤️" : "☁️" };
  // 흐린 날씨를 안내합니다.
  if (weatherCode === 3) return { text: "흐림", emoji: "☁️" };
  // 안개가 낀 상태를 안내합니다.
  if ([45, 48].includes(weatherCode)) return { text: "안개", emoji: "🌫️" };
  // 이슬비와 약한 비를 안내합니다.
  if ([51, 53, 55, 56, 57, 61, 66, 80].includes(weatherCode)) return { text: "비", emoji: "🌦️" };
  // 보통 또는 강한 비를 안내합니다.
  if ([63, 65, 67, 81, 82].includes(weatherCode)) return { text: "비가 많이 와요", emoji: "🌧️" };
  // 눈이 내리는 상태를 안내합니다.
  if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) return { text: "눈", emoji: "🌨️" };
  // 천둥과 번개를 동반한 상태를 안내합니다.
  if ([95, 96, 99].includes(weatherCode)) {
    // 천둥번개에 어울리는 상태와 아이콘을 반환합니다.
    return { text: "천둥번개", emoji: "⛈️" };
  }
  // 미리 알지 못하는 코드에는 이해하기 쉬운 기본 상태를 반환합니다.
  return { text: "현재 날씨", emoji: "🌡️" };
}
// 지역 정보를 사람이 읽기 편한 한 줄로 구성합니다.
function formatPlaceDetail(place) {
  // 지역 이름, 행정 구역, 국가 이름 중 값이 있는 항목을 모읍니다.
  const locationParts = [place.admin1, place.country].filter(Boolean);
  // 중복된 지역명을 제거하고 가운데점으로 연결해 반환합니다.
  return [...new Set(locationParts)].join(" · ");
}
// 좌표를 현재 위치 화면에 표시하기 편한 문자열로 바꿉니다.
function formatCoordinates(latitude, longitude) {
  // 위도와 경도를 소수점 둘째 자리까지 표시합니다.
  return `위도 ${latitude.toFixed(2)}° · 경도 ${longitude.toFixed(2)}°`;
}
// 사용자가 선택한 좌표로 현재 날씨를 요청하고 화면에 표시합니다.
async function loadWeather(latitude, longitude, placeName, placeDetail = "") {
  // 기존 요청을 취소하고 이번 요청의 중단 신호를 준비합니다.
  const signal = startNewRequest();
  // 새로운 장소의 날씨를 불러오는 동안 안내를 표시합니다.
  showStatus(`${placeName}의 현재 날씨를 불러오고 있어요.`);
  // 이전 장소의 날씨가 새 결과로 오인되지 않도록 카드를 숨깁니다.
  elements.weatherCard.hidden = true;
  // 현재 단위와 필요한 기상 정보를 API에 요청하도록 구성합니다.
  const query = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    timezone: "auto",
  });
  // 날씨 API에서 현재 기상 데이터를 받아옵니다.
  const weatherResponse = await fetchJson(`${WEATHER_API_URL}?${query}`, signal);
  // API가 현재 기상 정보를 반환하지 않으면 오류를 표시합니다.
  if (!weatherResponse.current) throw new Error("현재 날씨 정보를 찾지 못했어요. 다시 시도해 주세요.");
  // 날씨 상태에 맞는 한국어 이름과 아이콘을 가져옵니다.
  const condition = getWeatherDescription(weatherResponse.current.weather_code, weatherResponse.current.is_day === 1);
  // 지역 이름을 카드에 표시합니다.
  elements.locationName.textContent = placeName;
  // 상세 지역이나 현재 위치 좌표를 보조 설명으로 표시합니다.
  elements.locationDetail.textContent = placeDetail || formatCoordinates(latitude, longitude);
  // 기온은 소수점을 반올림해 익숙한 정수로 표시합니다.
  elements.temperature.textContent = Math.round(weatherResponse.current.temperature_2m);
  // 날씨 상태 아이콘을 갱신합니다.
  elements.weatherEmoji.textContent = condition.emoji;
  // 읽기 쉬운 한국어 상태를 갱신합니다.
  elements.weatherDescription.textContent = condition.text;
  // 체감 기온은 소수점을 반올림해 표시합니다.
  elements.feelsLike.textContent = Math.round(weatherResponse.current.apparent_temperature);
  // 상대 습도를 퍼센트 단위로 표시합니다.
  elements.humidity.textContent = `${Math.round(weatherResponse.current.relative_humidity_2m)}%`;
  // 바람 속도를 소수점 한 자리까지 표시합니다.
  elements.windSpeed.textContent = Number(weatherResponse.current.wind_speed_10m).toFixed(1);
  // 현재 강수량을 소수점 한 자리까지 표시합니다.
  elements.precipitation.textContent = Number(weatherResponse.current.precipitation).toFixed(1);
  // 데이터의 시간대를 존중해 현지 기준 업데이트 시각을 구성합니다.
  elements.updatedTime.textContent = `현지 기준 ${formatWeatherTime(weatherResponse.current.time)}`;
  // 날씨 데이터가 모두 준비된 후 카드를 화면에 보여줍니다.
  elements.weatherCard.hidden = false;
  // 날씨 카드가 표시되었으므로 조회 중 메시지를 감춥니다.
  showStatus("", "success");
}
// 날씨 API가 제공한 현지 시각을 한국어 시간 표기로 바꿉니다.
function formatWeatherTime(weatherTime) {
  // 날씨 API가 보낸 장소 현지 시각에서 시와 분을 추출합니다.
  const localTime = weatherTime.match(/T(\d{2}:\d{2})/);
  // 시각 형식을 알 수 없으면 원본 시각을 그대로 보여줍니다.
  if (!localTime) return weatherTime;
  // 사용자의 기기 시간대와 관계없이 장소의 현지 시각을 반환합니다.
  return localTime[1];
}
// 현재 위치 권한을 요청하고 해당 좌표의 날씨를 조회합니다.
function loadCurrentLocationWeather() {
  // 현재 위치 요청이 이전 검색 결과보다 우선하도록 새 요청을 시작합니다.
  const signal = startNewRequest();
  // 브라우저에서 위치 기능을 지원하는지 먼저 확인합니다.
  if (!navigator.geolocation) {
    // 위치 확인이 불가능해도 장소 검색을 사용할 수 있도록 안내합니다.
    showStatus("이 브라우저에서는 위치를 확인할 수 없어요. 장소를 검색해 주세요.", "error");
    // 위치 미지원 상황에서 추가 실행을 멈춥니다.
    return;
  }
  // 브라우저 위치 권한을 요청하는 중임을 사용자에게 알립니다.
  showStatus("현재 위치를 확인하고 있어요. 브라우저에서 위치 권한을 허용해 주세요.");
  // 사용자의 현재 위치를 브라우저 위치 서비스에 요청합니다.
  navigator.geolocation.getCurrentPosition(
    // 위치를 가져온 경우 좌표를 이용해 현재 날씨를 표시합니다.
    (position) => {
      // 더 새로운 검색이나 위치 조회가 시작되었다면 오래된 결과를 무시합니다.
      if (signal.aborted) return;
      // 브라우저에서 받은 위도를 사용합니다.
      const { latitude, longitude } = position.coords;
      // 좌표로 현재 날씨를 불러오고 실패하면 안내를 표시합니다.
      loadWeather(latitude, longitude, "현재 위치").catch(handleWeatherError);
    },
    // 위치 정보를 가져오지 못한 이유를 사용자 친화적으로 안내합니다.
    (error) => {
      // 더 새로운 조회가 시작되었다면 늦게 도착한 오류를 무시합니다.
      if (signal.aborted) return;
      // 사용자가 권한을 거부한 경우 검색 기능을 안내합니다.
      if (error.code === error.PERMISSION_DENIED) {
        // 위치 권한 거부에도 장소 검색은 가능하다고 알려줍니다.
        showStatus("위치 권한이 없어 현재 위치를 찾지 못했어요. 아래에서 장소를 검색해 보세요.", "error");
        // 권한 거부 처리를 마칩니다.
        return;
      }
      // 위치 신호나 브라우저 오류가 발생한 경우 다시 시도하도록 안내합니다.
      showStatus("현재 위치를 확인하지 못했어요. 장소를 검색하거나 위치 버튼을 다시 눌러 주세요.", "error");
    },
    // 빠르게 결과를 받을 수 있도록 대기 시간과 정확도 옵션을 지정합니다.
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
  );
}
// 사용자가 입력한 장소를 검색하고 날씨를 화면에 보여줍니다.
async function searchWeatherForPlace(placeName) {
  // 새 장소 조회를 위해 기존 네트워크 요청을 취소합니다.
  const signal = startNewRequest();
  // 검색 전에 검색어를 정리해 공백만 입력한 경우를 막습니다.
  const cleanPlaceName = placeName.trim();
  // 검색어가 비어 있으면 입력 방법을 알려줍니다.
  if (!cleanPlaceName) {
    // 올바른 검색어를 입력하도록 사용자에게 안내합니다.
    showSearchHint("먼저 확인할 장소 이름을 입력해 주세요.", true);
    // 비어 있는 검색어는 API에 보내지 않습니다.
    return;
  }
  // 검색이 시작되었음을 입력 영역과 상태 줄에 표시합니다.
  showSearchHint(`“${cleanPlaceName}” 장소를 찾고 있어요.`);
  // 현재 날씨를 조회하는 중임을 알립니다.
  showStatus(`“${cleanPlaceName}”의 현재 날씨를 확인하고 있어요.`);
  // 이전 날씨가 새 검색 결과로 오해되지 않도록 숨깁니다.
  elements.weatherCard.hidden = true;
  // 장소 이름을 좌표로 바꾸기 위해 지명 검색을 실행합니다.
  const place = await findPlaceByName(cleanPlaceName, signal);
  // 찾은 장소의 현재 날씨와 이름 및 지역 정보를 가져옵니다.
  await loadWeather(place.latitude, place.longitude, place.name, formatPlaceDetail(place));
  // 검색 결과가 화면에 표시되었음을 검색창 아래에 안내합니다.
  showSearchHint(`“${place.name}”의 현재 날씨를 보여드리고 있어요.`);
}
// 날씨 조회 중 발생한 네트워크와 데이터 오류를 알기 쉽게 표시합니다.
function handleWeatherError(error, isSearch = false) {
  // 이전 조회 요청의 취소는 정상 동작이므로 사용자 오류로 표시하지 않습니다.
  if (error.name === "AbortError") return;
  // 네트워크 오류는 사용자에게 다음 행동을 알려주는 문장으로 바꿉니다.
  const message = error instanceof TypeError ? "인터넷 연결을 확인한 뒤 다시 시도해 주세요." : error.message;
  // 확인된 오류 메시지가 있으면 그대로 전달합니다.
  const clearMessage = message || "날씨를 불러오지 못했어요. 다시 시도해 주세요.";
  // 상태 영역에 오류와 검색 대안을 알려줍니다.
  showStatus(`${clearMessage} 장소 검색을 이용해 주세요.`, "error");
  // 검색 중 오류가 생겼으면 검색창 바로 아래에도 원인을 표시합니다.
  if (isSearch) showSearchHint(clearMessage, true);
}
// 검색창 제출을 받아 장소 날씨 조회를 시작합니다.
elements.searchForm.addEventListener("submit", (event) => {
  // 폼 제출로 인한 페이지 새로고침을 막습니다.
  event.preventDefault();
  // 검색창의 장소 이름으로 날씨 조회를 시작합니다.
  searchWeatherForPlace(elements.placeInput.value).catch((error) => handleWeatherError(error, true));
});
// 위치 버튼을 눌렀을 때 현재 위치를 다시 확인합니다.
elements.locationButton.addEventListener("click", loadCurrentLocationWeather);
// 화면의 주요 요소가 준비되어 있는지 확인한 뒤 위치 조회를 시작합니다.
if (checkRequiredElements()) {
  // 페이지 방문 즉시 사용자의 위치 기반 날씨 확인을 시작합니다.
  loadCurrentLocationWeather();
} else {
  // 필수 화면 요소가 빠졌을 때 개발자가 원인을 알 수 있도록 기록합니다.
  console.error("날씨 화면에 필요한 HTML 요소를 찾지 못했습니다.");
}
