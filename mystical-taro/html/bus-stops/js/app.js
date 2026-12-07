// 설정 파일에서 API 주소와 인증키를 가져옵니다.
const apiConfig = window.BUS_API_CONFIG;
// 정류소 이름 검색에 사용할 폼을 가져옵니다.
const stationSearchForm = document.querySelector("#station-search-form");
// 정류소 ID 조회에 사용할 폼을 가져옵니다.
const stationIdForm = document.querySelector("#station-id-form");
// 이름 검색 입력창을 가져옵니다.
const stationNameInput = document.querySelector("#station-name-input");
// ID 직접 입력창을 가져옵니다.
const stationIdInput = document.querySelector("#station-id-input");
// 검색 결과를 표시할 영역을 가져옵니다.
const stationResults = document.querySelector("#station-results");
// 정류소 이름 검색 탭을 가져옵니다.
const nameTab = document.querySelector("#name-tab");
// 정류소 ID 입력 탭을 가져옵니다.
const idTab = document.querySelector("#id-tab");
// 이름 검색 패널을 가져옵니다.
const namePanel = document.querySelector("#name-panel");
// ID 입력 패널을 가져옵니다.
const idPanel = document.querySelector("#id-panel");
// 조회 상태 안내 상자를 가져옵니다.
const statusBox = document.querySelector("#status-box");
// 조회 상태 문구를 가져옵니다.
const statusMessage = document.querySelector("#status-message");
// 버스별 도착 카드가 들어갈 영역을 가져옵니다.
const arrivalList = document.querySelector("#arrival-list");
// 선택한 정류소 제목을 가져옵니다.
const arrivalTitle = document.querySelector("#arrival-title");
// 정류소 메타정보를 표시할 영역을 가져옵니다.
const stationMeta = document.querySelector("#station-meta");
// 새로고침 버튼을 가져옵니다.
const refreshButton = document.querySelector("#refresh-button");
// 자동 새로고침 체크박스를 가져옵니다.
const autoRefreshCheckbox = document.querySelector("#auto-refresh");
// 마지막 조회 시각을 표시할 영역을 가져옵니다.
const lastUpdated = document.querySelector("#last-updated");
// 자동 새로고침 타이머의 식별자를 저장합니다.
let refreshTimer = null;
// 현재 선택한 정류소의 정보를 저장합니다.
let selectedStation = null;

// API 설정이 없으면 화면에 오류를 표시하고 이후 실행을 중단합니다.
if (!apiConfig || !apiConfig.apiKey || !apiConfig.stationSearchApiKey || !apiConfig.arrivalEndpoint || !apiConfig.stationSearchEndpoint) {
  // 잘못된 설정을 사용자에게 안내합니다.
  showStatus("config.js의 API 주소와 인증키 설정을 확인해 주세요.", "error");
} else {
  // 화면의 버튼과 폼 이벤트를 연결합니다.
  connectUserActions();
}

// 탭, 검색 폼, 새로고침 기능의 이벤트를 등록합니다.
function connectUserActions() {
  // 이름 검색 탭을 누르면 이름 검색 패널을 엽니다.
  nameTab.addEventListener("click", () => changeSearchTab("name"));
  // ID 입력 탭을 누르면 ID 입력 패널을 엽니다.
  idTab.addEventListener("click", () => changeSearchTab("id"));
  // 정류소 이름 검색 폼 제출을 처리합니다.
  stationSearchForm.addEventListener("submit", searchStationsByName);
  // 정류소 ID 조회 폼 제출을 처리합니다.
  stationIdForm.addEventListener("submit", searchArrivalsByEnteredId);
  // 정류소 새로고침 버튼을 누르면 현재 정류소를 다시 조회합니다.
  refreshButton.addEventListener("click", refreshSelectedStation);
  // 자동 새로고침 체크 변경 사항을 예약 상태에 반영합니다.
  autoRefreshCheckbox.addEventListener("change", updateAutomaticRefresh);
  // 예시 버튼을 누르면 해당 ID를 입력하고 바로 도착 정보를 조회합니다.
  document.querySelectorAll(".example-button").forEach((button) => {
    // 각 예시 버튼에 클릭 동작을 등록합니다.
    button.addEventListener("click", () => {
      // 버튼에 기록된 예시 정류소 ID를 입력창에 표시합니다.
      stationIdInput.value = button.dataset.stationId;
      // ID 직접 입력 탭으로 전환합니다.
      changeSearchTab("id");
      // 예시 정류소 ID의 도착 정보를 조회합니다.
      loadArrivals(button.dataset.stationId);
    });
  });
}

// 선택한 검색 방법에 맞춰 탭과 패널을 전환합니다.
function changeSearchTab(tabName) {
  // 이름 탭의 선택 상태를 화면에 반영합니다.
  const isNameTab = tabName === "name";
  // 이름 검색 탭의 선택 표시를 설정합니다.
  nameTab.classList.toggle("is-active", isNameTab);
  // 이름 검색 탭의 접근성 선택 상태를 설정합니다.
  nameTab.setAttribute("aria-selected", String(isNameTab));
  // ID 입력 탭의 선택 표시를 설정합니다.
  idTab.classList.toggle("is-active", !isNameTab);
  // ID 입력 탭의 접근성 선택 상태를 설정합니다.
  idTab.setAttribute("aria-selected", String(!isNameTab));
  // 이름 검색 패널을 선택 상태에 맞게 표시합니다.
  namePanel.hidden = !isNameTab;
  // ID 입력 패널을 선택 상태에 맞게 표시합니다.
  idPanel.hidden = isNameTab;
}

// 입력한 정류소 이름으로 정류소 검색 API를 호출합니다.
async function searchStationsByName(event) {
  // 폼 제출에 따른 페이지 새로고침을 막습니다.
  event.preventDefault();
  // 검색어의 앞뒤 공백을 제거합니다.
  const keyword = stationNameInput.value.trim();
  // 검색어가 없으면 사용자에게 입력을 안내합니다.
  if (!keyword) {
    // 정류소 이름 입력 안내를 표시합니다.
    showStatus("검색할 정류소 이름을 입력해 주세요.", "error", stationResults);
    // 입력이 없는 검색을 중단합니다.
    return;
  }
  // 이전 검색 결과를 비우고 검색 중 상태를 표시합니다.
  showStatus("정류소를 검색하고 있습니다.", "loading", stationResults);
  // API 요청 중 검색 버튼을 비활성화합니다.
  setFormBusy(stationSearchForm, true);
  try {
    // 검색어를 기준으로 정류소 검색 API 주소를 만듭니다.
    const requestUrl = buildApiUrl(apiConfig.stationSearchEndpoint, apiConfig.stationSearchMethod, { keyword: keyword }, apiConfig.stationSearchApiKey);
    // 정류소 검색 결과를 JSON 또는 XML에서 읽어옵니다.
    const responseData = await requestApiData(requestUrl);
    // 결과 객체에서 정류소 목록을 찾아 배열로 변환합니다.
    const stations = findStationList(responseData);
    // 정류소 결과가 없으면 안내 메시지를 보여줍니다.
    if (stations.length === 0) {
      // 검색 결과 없음 상태를 표시합니다.
      showStatus("검색된 정류소가 없습니다. 다른 이름으로 검색해 주세요.", "empty", stationResults);
      // 빈 결과 처리를 마칩니다.
      return;
    }
    // 정류소 결과 목록을 선택 버튼으로 표시합니다.
    renderStationResults(stations);
    // 결과 개수를 입력 폼 아래에 안내합니다.
    showInlineMessage(`${stations.length}개의 정류소를 찾았습니다. 조회할 정류소를 선택해 주세요.`, stationResults);
  } catch (error) {
    // 검색 실패 원인을 사용자에게 알립니다.
    showStatus(getReadableError(error), "error", stationResults);
  } finally {
    // API 요청이 끝나면 검색 버튼을 다시 활성화합니다.
    setFormBusy(stationSearchForm, false);
  }
}

// 정류소 ID 입력 폼에서 제출된 ID의 도착 정보를 조회합니다.
function searchArrivalsByEnteredId(event) {
  // 폼 제출에 따른 페이지 새로고침을 막습니다.
  event.preventDefault();
  // ID 입력값의 앞뒤 공백을 제거합니다.
  const stationId = stationIdInput.value.trim();
  // 숫자 ID 형식이 아니면 입력 오류를 표시합니다.
  if (!/^\d+$/.test(stationId)) {
    // 잘못된 ID 입력을 안내합니다.
    showStatus("정류소 ID는 숫자만 입력해 주세요.", "error");
    // 잘못된 값의 조회를 중단합니다.
    return;
  }
  // 입력한 정류소 ID로 도착 정보를 조회합니다.
  loadArrivals(stationId);
}

// 정류소 검색 결과를 화면에 선택 가능한 목록으로 표시합니다.
function renderStationResults(stations) {
  // 기존 검색 목록과 상태 안내를 초기화합니다.
  stationResults.replaceChildren();
  // 정류소마다 선택 버튼을 만듭니다.
  stations.forEach((station) => {
    // 응답에서 정류소 ID의 여러 표기 방식을 확인합니다.
    const stationId = readField(station, ["stationId", "stationID", "station_id", "id"]);
    // 정류소 ID가 없는 결과는 선택 목록에서 제외합니다.
    if (!stationId) return;
    // 검색 결과 버튼을 생성합니다.
    const button = document.createElement("button");
    // 버튼에 스타일과 접근성에 필요한 형식을 설정합니다.
    button.className = "station-option";
    // 버튼이 폼 제출을 일으키지 않도록 지정합니다.
    button.type = "button";
    // 정류소 이름을 안전하게 텍스트로 표시합니다.
    const main = document.createElement("span");
    // 정류소 이름과 지역 정보를 묶는 클래스를 적용합니다.
    main.className = "station-option-main";
    // 정류소 이름 영역을 만듭니다.
    const name = document.createElement("span");
    // 정류소 이름 스타일을 지정합니다.
    name.className = "station-option-name";
    // 정류소 이름이나 기본 이름을 텍스트로 삽입합니다.
    name.textContent = readField(station, ["stationName", "stationNm", "name"]) || "이름 없는 정류소";
    // 지역과 정류소 ID를 보조 정보로 표시합니다.
    const detail = document.createElement("span");
    // 보조 정보 스타일을 지정합니다.
    detail.className = "station-option-detail";
    // 응답의 지역과 ID를 화면에 표시합니다.
    detail.textContent = `${readField(station, ["regionName", "regionNm", "region"]) || "경기도"} · ID ${stationId}`;
    // 정류소 이름과 상세 정보를 묶습니다.
    main.append(name, detail);
    // 정류소 선택을 나타내는 화살표를 만듭니다.
    const arrow = document.createElement("span");
    // 화살표는 장식용으로 스크린 리더에서 제외합니다.
    arrow.setAttribute("aria-hidden", "true");
    // 오른쪽 화살표를 표시합니다.
    arrow.textContent = "›";
    // 버튼 안에 이름과 화살표를 추가합니다.
    button.append(main, arrow);
    // 버튼을 누르면 해당 정류소의 도착 정보를 조회합니다.
    button.addEventListener("click", () => {
      // 선택한 정류소의 이름과 ID를 저장합니다.
      selectedStation = { id: String(stationId), name: name.textContent };
      // 선택한 정류소의 ID를 입력창에도 표시합니다.
      stationIdInput.value = String(stationId);
      // ID 입력 탭으로 이동합니다.
      changeSearchTab("id");
      // 선택한 정류소의 도착 목록을 조회합니다.
      loadArrivals(String(stationId), name.textContent);
    });
    // 완성한 버튼을 검색 결과에 추가합니다.
    stationResults.append(button);
  });
}

// 선택한 정류소의 버스 도착 목록을 조회하고 화면을 갱신합니다.
async function loadArrivals(stationId, stationName) {
  // 정류소의 ID를 문자열로 정리합니다.
  const normalizedId = String(stationId || "").trim();
  // ID가 없거나 숫자가 아니면 요청하지 않습니다.
  if (!/^\d+$/.test(normalizedId)) {
    // 올바른 정류소 ID가 필요하다는 안내를 표시합니다.
    showStatus("정류소 ID를 확인해 주세요.", "error");
    // 잘못된 입력으로 인한 요청을 중단합니다.
    return;
  }
  // 선택된 정류소 ID와 이름을 저장해 새로고침에 사용합니다.
  selectedStation = { id: normalizedId, name: stationName || `정류소 ${normalizedId}` };
  // 도착 목록 조회가 시작되었음을 표시합니다.
  showStatus("실시간 도착 정보를 불러오고 있습니다.", "loading");
  // 이전 도착 목록을 비웁니다.
  arrivalList.replaceChildren();
  // 이전 조회 시각을 지웁니다.
  lastUpdated.textContent = "";
  // 선택된 정류소 이름을 제목으로 표시합니다.
  arrivalTitle.textContent = selectedStation.name;
  // 정류소 ID를 메타정보로 표시합니다.
  stationMeta.textContent = `정류소 ID ${normalizedId}`;
  // 새로고침 버튼을 활성화합니다.
  refreshButton.disabled = false;
  try {
    // 정류소 ID로 도착 목록 API 요청 주소를 만듭니다.
    const requestUrl = buildApiUrl(apiConfig.arrivalEndpoint, apiConfig.arrivalMethod, { stationId: normalizedId });
    // 응답을 JSON 또는 XML 형식으로 읽어옵니다.
    const responseData = await requestApiData(requestUrl);
    // 응답에서 버스 도착 목록을 배열로 추출합니다.
    const arrivals = findArrivalList(responseData);
    // 버스 정보가 없으면 빈 결과 안내를 표시합니다.
    if (arrivals.length === 0) {
      // 조회 가능한 버스가 없음을 사용자에게 안내합니다.
      showStatus("현재 도착 예정인 버스 정보가 없습니다.", "empty");
      // 빈 결과도 마지막 조회 시각을 남깁니다.
      lastUpdated.textContent = `마지막 조회 ${getCurrentTimeText()}`;
      // 비어 있는 결과 처리를 마칩니다.
      return;
    }
    // 버스 도착 목록을 카드 형태로 표시합니다.
    renderArrivalCards(arrivals);
    // 도착 목록을 표시하고 상태 메시지를 숨깁니다.
    hideStatus();
    // 마지막으로 데이터를 조회한 시각을 표시합니다.
    lastUpdated.textContent = `마지막 조회 ${getCurrentTimeText()}`;
  } catch (error) {
    // 조회 실패 원인을 사용자에게 알립니다.
    showStatus(getReadableError(error), "error");
  }
}

// 선택된 정류소를 다시 조회합니다.
function refreshSelectedStation() {
  // 선택된 정류소가 없는 경우 새로고침을 하지 않습니다.
  if (!selectedStation) return;
  // 저장된 정류소 ID와 이름으로 도착 정보를 다시 조회합니다.
  loadArrivals(selectedStation.id, selectedStation.name);
}

// 자동 새로고침 체크 상태에 따라 30초 주기 조회를 설정합니다.
function updateAutomaticRefresh() {
  // 기존 타이머가 있으면 먼저 해제합니다.
  window.clearInterval(refreshTimer);
  // 새 자동 새로고침을 기본적으로 꺼둡니다.
  refreshTimer = null;
  // 체크를 해제한 경우 타이머 설정을 끝냅니다.
  if (!autoRefreshCheckbox.checked) return;
  // 선택된 정류소가 없을 때 켤 수 없도록 안내합니다.
  if (!selectedStation) {
    // 정류소를 먼저 선택해야 한다는 안내를 표시합니다.
    showStatus("자동 새로고침을 사용하려면 먼저 정류소를 조회해 주세요.", "empty");
    // 체크 상태를 되돌립니다.
    autoRefreshCheckbox.checked = false;
    // 타이머 설정을 중단합니다.
    return;
  }
  // 30초마다 현재 정류소의 도착 정보를 조회합니다.
  refreshTimer = window.setInterval(refreshSelectedStation, 30000);
}

// API 주소, 메서드, 요청 변수를 안전하게 합쳐 URL을 만듭니다.
function buildApiUrl(baseEndpoint, methodName, parameters, serviceKey) {
  // 기본 주소 끝의 슬래시를 제거하고 API 메서드를 붙입니다.
  const requestUrl = new URL(`${baseEndpoint.replace(/\/$/, "")}/${methodName}`);
  // 공공데이터 API 인증키를 설정합니다.
  requestUrl.searchParams.set("serviceKey", serviceKey || apiConfig.apiKey);
  // JSON 응답을 우선 요청합니다.
  requestUrl.searchParams.set("format", "json");
  // 다른 API 구현과의 호환을 위해 응답 형식 파라미터도 지정합니다.
  requestUrl.searchParams.set("type", "json");
  // API별 조회 조건을 URL에 추가합니다.
  Object.entries(parameters).forEach(([name, value]) => requestUrl.searchParams.set(name, value));
  // 완성한 URL 문자열을 반환합니다.
  return requestUrl.toString();
}

// API를 호출해 JSON 또는 XML 응답을 객체로 변환합니다.
async function requestApiData(requestUrl) {
  // 공공데이터 API에 네트워크 요청을 보냅니다.
  const response = await fetch(requestUrl, { headers: { Accept: "application/json, application/xml, text/xml" } });
  // 본문을 문자열로 먼저 읽어 JSON과 XML을 모두 처리합니다.
  const responseText = await response.text();
  // JSON 또는 XML 텍스트를 객체로 변환합니다.
  const responseData = parseApiResponse(responseText);
  // HTTP 오류가 발생하면 응답의 오류 설명을 포함해 실패 처리합니다.
  if (!response.ok) throw new Error(readApiErrorMessage(responseData) || `API 요청에 실패했습니다. (HTTP ${response.status})`);
  // 공공데이터 API 자체의 오류 응답을 확인합니다.
  const apiError = readApiErrorMessage(responseData);
  // API 응답이 오류 코드라면 명확한 메시지와 함께 실패 처리합니다.
  if (apiError) throw new Error(apiError);
  // 정상 응답 객체를 반환합니다.
  return responseData;
}

// 응답 내용을 JSON이나 XML 형식에 맞춰 객체로 변환합니다.
function parseApiResponse(responseText) {
  // 앞뒤 공백과 BOM 문자를 제거합니다.
  const cleanText = responseText.replace(/^\uFEFF/, "").trim();
  // 응답 본문이 비어 있으면 설명 가능한 오류를 표시합니다.
  if (!cleanText) throw new Error("API 응답이 비어 있습니다.");
  try {
    // 먼저 JSON으로 해석해 JSON 응답을 처리합니다.
    return JSON.parse(cleanText);
  } catch (jsonError) {
    // JSON이 아니면 XML 문서로 변환합니다.
    const xmlDocument = new DOMParser().parseFromString(cleanText, "application/xml");
    // XML 파서 오류가 있으면 오류 응답 일부를 알려줍니다.
    if (xmlDocument.querySelector("parsererror")) throw new Error(`응답 형식을 해석할 수 없습니다: ${cleanText.slice(0, 160)}`);
    // 정상 XML 문서를 일반 객체로 변환해 반환합니다.
    return convertXmlNodeToObject(xmlDocument.documentElement);
  }
}

// XML 요소와 하위 요소를 재귀적으로 JavaScript 객체로 변환합니다.
function convertXmlNodeToObject(xmlNode) {
  // 자식 요소를 이름별로 묶을 객체를 준비합니다.
  const result = {};
  // 자식 요소가 없는 경우 텍스트 값을 반환합니다.
  if (xmlNode.children.length === 0) return xmlNode.textContent.trim();
  // 모든 자식 요소를 순서대로 변환합니다.
  Array.from(xmlNode.children).forEach((childNode) => {
    // 자식 요소를 재귀 변환합니다.
    const childValue = convertXmlNodeToObject(childNode);
    // 같은 이름을 가진 요소가 이미 있는지 확인합니다.
    if (Object.prototype.hasOwnProperty.call(result, childNode.tagName)) {
      // 반복 요소가 배열이면 새 값을 추가합니다.
      if (Array.isArray(result[childNode.tagName])) result[childNode.tagName].push(childValue);
      // 처음 반복 요소가 생긴 경우 기존 값과 새 값을 배열로 묶습니다.
      else result[childNode.tagName] = [result[childNode.tagName], childValue];
    } else {
      // 처음 등장한 XML 요소는 객체 필드로 추가합니다.
      result[childNode.tagName] = childValue;
    }
  });
  // 모든 하위 요소를 담은 객체를 반환합니다.
  return result;
}

// 응답 중 API 오류 코드와 오류 설명이 있는지 확인합니다.
function readApiErrorMessage(responseData) {
  // 중첩된 응답의 헤더를 탐색합니다.
  const header = findObjectByKey(responseData, ["msgHeader", "header"]);
  // 결과 코드와 설명을 여러 공공데이터 응답 형식에서 찾습니다.
  const resultCode = readField(header, ["resultCode", "resultCd", "code"]);
  // 정상 코드가 아니면 제공된 설명을 사용자 메시지로 만듭니다.
  if (resultCode && !["0", "00", "200", "success", "info-000"].includes(String(resultCode).toLowerCase())) {
    // API 오류 설명을 찾습니다.
    const resultMessage = readField(header, ["resultMessage", "resultMsg", "message", "msg"]);
    // 설명이 있을 때는 상세 메시지를, 없으면 코드 정보를 반환합니다.
    return resultMessage ? `API 오류: ${resultMessage}` : `API 오류 코드: ${resultCode}`;
  }
  // 응답에 API 오류 메시지가 없음을 표시합니다.
  return "";
}

// 정류소 검색 결과 목록을 응답 객체에서 찾아 배열로 반환합니다.
function findStationList(responseData) {
  // 정류소 목록에서 사용되는 여러 키 이름을 탐색합니다.
  const stationList = findValueByKey(responseData, ["busStationList", "stationList", "busStation", "station"]);
  // 찾은 값을 항상 배열 형태로 반환합니다.
  return normalizeToArray(stationList);
}

// 도착 목록을 응답 객체에서 찾아 배열로 반환합니다.
function findArrivalList(responseData) {
  // 도착 목록에서 사용되는 여러 키 이름을 탐색합니다.
  const arrivalList = findValueByKey(responseData, ["busArrivalList", "arrivalList", "busArrival", "arrival"]);
  // 찾은 값을 항상 배열 형태로 반환합니다.
  return normalizeToArray(arrivalList);
}

// 객체 트리를 탐색해 주어진 이름의 값을 찾습니다.
function findValueByKey(sourceObject, targetKeys) {
  // 재귀 탐색 중인 값이 배열이면 각 항목을 확인합니다.
  if (Array.isArray(sourceObject)) {
    // 배열 항목 중 처음 찾은 값을 반환합니다.
    for (const item of sourceObject) {
      // 배열 항목 내부를 재귀적으로 탐색합니다.
      const foundValue = findValueByKey(item, targetKeys);
      // 원하는 값이 있으면 탐색을 끝냅니다.
      if (foundValue !== undefined) return foundValue;
    }
    // 배열에서 원하는 값을 찾지 못했음을 표시합니다.
    return undefined;
  }
  // null, 문자열 등의 값은 더 탐색하지 않습니다.
  if (!sourceObject || typeof sourceObject !== "object") return undefined;
  // 객체의 각 필드 이름을 확인합니다.
  for (const [key, value] of Object.entries(sourceObject)) {
    // 대소문자 차이를 무시하고 대상 키 이름인지 검사합니다.
    if (targetKeys.some((targetKey) => targetKey.toLowerCase() === key.toLowerCase())) return value;
  }
  // 하위 객체를 순회하며 키 이름을 탐색합니다.
  for (const value of Object.values(sourceObject)) {
    // 중첩된 객체 안에서 대상 값을 재귀적으로 찾습니다.
    const foundValue = findValueByKey(value, targetKeys);
    // 원하는 값을 찾으면 즉시 반환합니다.
    if (foundValue !== undefined) return foundValue;
  }
  // 객체 트리에서 값을 찾지 못했음을 표시합니다.
  return undefined;
}

// 이름이 일치하는 하위 객체를 찾아 반환합니다.
function findObjectByKey(sourceObject, targetKeys) {
  // 응답 중 대상 키에 해당하는 값을 탐색합니다.
  const foundValue = findValueByKey(sourceObject, targetKeys);
  // 결과가 객체일 때만 헤더 객체로 반환합니다.
  return foundValue && typeof foundValue === "object" ? foundValue : {};
}

// 객체에서 여러 후보 필드 이름 중 첫 값을 읽어옵니다.
function readField(sourceObject, fieldNames) {
  // 대상 값이 객체가 아니면 빈 값을 반환합니다.
  if (!sourceObject || typeof sourceObject !== "object") return "";
  // 대소문자를 무시하고 후보 필드를 순서대로 찾습니다.
  for (const [key, value] of Object.entries(sourceObject)) {
    // 현재 키가 후보 목록에 포함되는지 확인합니다.
    if (fieldNames.some((fieldName) => fieldName.toLowerCase() === key.toLowerCase())) {
      // 값이 배열이나 객체가 아니면 문자열로 반환합니다.
      if (value === null || typeof value !== "object") return value === null ? "" : String(value).trim();
      // 하위 객체에서 동일한 후보 필드를 찾습니다.
      return readField(value, fieldNames);
    }
  }
  // 일치하는 필드가 없으면 빈 값을 반환합니다.
  return "";
}

// 단일 결과나 배열 결과를 배열로 통일합니다.
function normalizeToArray(value) {
  // 값이 없으면 빈 배열을 반환합니다.
  if (value === undefined || value === null || value === "") return [];
  // 배열 값은 그대로 반환합니다.
  if (Array.isArray(value)) return value;
  // 단일 객체 값은 한 항목짜리 배열로 감쌉니다.
  return [value];
}

// 도착 목록을 버스별 정보 카드로 화면에 추가합니다.
function renderArrivalCards(arrivals) {
  // 이전 도착 카드를 비웁니다.
  arrivalList.replaceChildren();
  // 도착 버스마다 하나의 카드 요소를 만듭니다.
  arrivals.forEach((arrival) => {
    // 도착 카드의 바깥 요소를 만듭니다.
    const card = document.createElement("article");
    // 카드 스타일을 적용합니다.
    card.className = "arrival-card";
    // 노선 번호를 응답의 여러 필드 이름에서 찾습니다.
    const routeName = readField(arrival, ["routeName", "routeNm", "routeNo", "routeNumber"]) || "노선 정보 없음";
    // 첫 번째 도착까지 남은 분을 가져옵니다.
    const minutes = readField(arrival, ["predictTime1", "predictTime", "arrivalTime"]);
    // 첫 번째 도착까지 남은 정류장 수를 가져옵니다.
    const stops = readField(arrival, ["locationNo1", "remainStation1", "remainStation"]);
    // 첫 번째 도착 버스의 잔여 좌석 수를 가져옵니다.
    const seats = readField(arrival, ["remainSeatCnt1", "remainSeat1", "seatCount"]);
    // 버스 종류 정보가 있으면 함께 표시합니다.
    const routeType = readField(arrival, ["routeTypeName", "routeType", "routeTypeNm"]);
    // 노선 번호와 유형을 담을 영역을 생성합니다.
    const routeBlock = createDetailElement("route-block", routeName, routeType || "경기도 버스", "route-name", "route-type");
    // 도착 예정 시간을 분 단위 안내로 만들어 표시합니다.
    const arrivalBlock = createDetailElement("arrival-time", formatMinutes(minutes), "첫 번째 버스 도착 예정", "arrival-minutes", "detail-label");
    // 도착 시간이 임박했으면 초록색 강조 클래스를 추가합니다.
    if (Number(minutes) <= 1 && minutes !== "") arrivalBlock.querySelector(".arrival-minutes").classList.add("is-soon");
    // 남은 정류장 수를 알아보기 쉬운 문장으로 표시합니다.
    const stopsBlock = createDetailElement("arrival-detail", formatCount(stops, "정류장"), "남은 정류장", "detail-value", "detail-label");
    // 남은 좌석 수를 좌석 정보 형식으로 표시합니다.
    const seatsBlock = createDetailElement("arrival-detail", formatSeats(seats), "잔여 좌석", "detail-value", "detail-label");
    // 카드에 노선 및 도착 세부 정보를 순서대로 추가합니다.
    card.append(routeBlock, arrivalBlock, stopsBlock, seatsBlock);
    // 완성한 버스 카드를 목록에 추가합니다.
    arrivalList.append(card);
  });
}

// 제목과 값을 안전하게 포함하는 상세 정보 영역을 생성합니다.
function createDetailElement(containerClass, valueText, labelText, valueClass, labelClass) {
  // 세부 정보 그룹 요소를 만듭니다.
  const container = document.createElement("div");
  // 그룹의 스타일 클래스를 지정합니다.
  container.className = containerClass;
  // 표시할 값의 요소를 만듭니다.
  const value = document.createElement("span");
  // 값 텍스트의 스타일을 지정합니다.
  value.className = valueClass;
  // 외부 API 값을 HTML로 해석하지 않고 텍스트로 표시합니다.
  value.textContent = valueText;
  // 보충 설명 요소를 만듭니다.
  const label = document.createElement("span");
  // 설명 텍스트의 스타일을 지정합니다.
  label.className = labelClass;
  // 항목의 설명을 텍스트로 표시합니다.
  label.textContent = labelText;
  // 값과 설명을 그룹 안에 추가합니다.
  container.append(value, label);
  // 화면에 사용할 그룹 요소를 반환합니다.
  return container;
}

// 도착 예정 분을 사용자에게 읽기 쉬운 문구로 표시합니다.
function formatMinutes(minutes) {
  // 값이 숫자로 변환되지 않으면 안내 문구를 반환합니다.
  if (minutes === "" || !Number.isFinite(Number(minutes)) || Number(minutes) < 0) return "정보 없음";
  // 1분 이내 도착 정보를 표시합니다.
  if (Number(minutes) === 0) return "곧 도착";
  // 분 단위 도착 예정 시간을 표시합니다.
  return `${minutes}분 후`;
}

// 남은 정류장 수를 안내 문구로 변환합니다.
function formatCount(count, unitName) {
  // 숫자가 없거나 음수이면 정보 없음으로 처리합니다.
  if (count === "" || !Number.isFinite(Number(count)) || Number(count) < 0) return "정보 없음";
  // 숫자와 단위를 결합해 반환합니다.
  return `${count}${unitName}`;
}

// 잔여 좌석 수를 안내 문구로 변환합니다.
function formatSeats(seats) {
  // 좌석 수가 없거나 음수이면 좌석 정보 없음으로 표시합니다.
  if (seats === "" || !Number.isFinite(Number(seats)) || Number(seats) < 0) return "정보 없음";
  // 좌석 수와 단위를 결합해 반환합니다.
  return `${seats}석`;
}

// 상태 안내를 로딩, 오류, 빈 결과 형식으로 표시합니다.
function showStatus(message, state, targetElement) {
  // 기본 상태 상자 또는 검색 결과 안내 영역을 대상으로 선택합니다.
  const statusTarget = targetElement || statusBox;
  // 검색 결과 전용 안내를 만들기 위해 요소를 준비합니다.
  if (targetElement) {
    // 이전 검색 안내와 정류소 버튼을 비웁니다.
    targetElement.replaceChildren();
    // 안내 문구 요소를 생성합니다.
    const messageElement = document.createElement("p");
    // 안내 문구에 상태에 따른 스타일을 설정합니다.
    messageElement.className = `inline-message ${state || ""}`;
    // 외부 응답을 안전한 일반 텍스트로 표시합니다.
    messageElement.textContent = message;
    // 검색 결과 영역에 상태 안내를 넣습니다.
    targetElement.append(messageElement);
    // 검색 결과 영역의 상태 안내 처리를 마칩니다.
    return;
  }
  // 상태에 맞는 스타일 클래스를 설정합니다.
  statusTarget.className = `status-box${state ? ` is-${state}` : ""}`;
  // 상태 아이콘을 오류와 일반 상태에 맞춰 변경합니다.
  statusTarget.querySelector(".status-icon").textContent = state === "error" ? "!" : state === "loading" ? "" : "⌖";
  // 새 안내 내용을 표시합니다.
  statusMessage.textContent = message;
  // 상태 상자를 표시합니다.
  statusTarget.hidden = false;
  // 기존 도착 결과를 숨깁니다.
  arrivalList.hidden = true;
}

// 정류소 이름 검색 영역에 짧은 안내 문구를 표시합니다.
function showInlineMessage(message, targetElement) {
  // 안내 문구 요소를 생성합니다.
  const messageElement = document.createElement("p");
  // 기본 안내 스타일을 지정합니다.
  messageElement.className = "inline-message";
  // 안내 문구를 안전한 텍스트로 설정합니다.
  messageElement.textContent = message;
  // 검색 결과 목록 마지막에 안내를 추가합니다.
  targetElement.append(messageElement);
}

// 상태 상자를 숨기고 도착 결과 목록을 표시합니다.
function hideStatus() {
  // 상태 안내 상자를 숨깁니다.
  statusBox.hidden = true;
  // 도착 목록 영역을 표시합니다.
  arrivalList.hidden = false;
}

// 폼 내부 버튼을 처리 중 상태로 바꿉니다.
function setFormBusy(form, isBusy) {
  // 폼 버튼을 찾아 처리 상태를 적용합니다.
  const button = form.querySelector("button[type='submit']");
  // 버튼 비활성화와 문구를 상태에 맞춰 설정합니다.
  button.disabled = isBusy;
  // 기존 버튼 문구를 처음 처리할 때 기억합니다.
  if (!button.dataset.defaultText) button.dataset.defaultText = button.textContent;
  // 요청 중에는 대기 문구를 표시합니다.
  button.textContent = isBusy ? "조회 중..." : button.dataset.defaultText;
}

// API 오류 내용을 사용자가 조치할 수 있는 설명으로 바꿉니다.
function getReadableError(error) {
  // 원래 오류 메시지를 가져옵니다.
  const message = error && error.message ? error.message : "알 수 없는 오류가 발생했습니다.";
  // 브라우저의 네트워크 차단과 CORS 오류를 안내합니다.
  if (message.includes("Failed to fetch") || message.includes("NetworkError")) return "API 서버에 연결할 수 없습니다. 인터넷 연결이나 브라우저의 CORS 허용 여부를 확인해 주세요.";
  // HTTP 403은 정류소 API의 별도 활용 신청이나 인증 권한을 확인하도록 안내합니다.
  if (/HTTP 403/i.test(message)) return "정류소 검색 API 접근이 거부되었습니다. 공공데이터포털에서 경기버스 정류소 조회 API(busstationservice/v2) 활용 신청이 승인됐는지 확인해 주세요. 도착 정보 API와 정류소 검색 API는 별도 서비스라 각각 신청이 필요할 수 있습니다.";
  // 인증키 오류나 만료를 구체적으로 안내합니다.
  if (/인증|service key|serviceKey|키가|키 오류/i.test(message)) return `${message} config.js의 공공데이터포털 인증키와 활용 신청 상태를 확인해 주세요.`;
  // 그 외 오류는 원문으로 안내합니다.
  return message;
}

// 현재 시각을 한국어 시간 형식으로 반환합니다.
function getCurrentTimeText() {
  // 한국어 로캘의 시각 문자열을 생성합니다.
  return new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
}
