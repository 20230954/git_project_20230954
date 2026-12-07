// 한국관광공사 API의 기본 주소와 앱에서 사용할 공통 설정입니다.
const TOUR_API_BASE_URL = "https://apis.data.go.kr/B551011/KorService2"; // 국문 관광정보 API의 공통 주소입니다.
const TOUR_APP_NAME = "NextKoreaTravel"; // API 요청에 전달하는 서비스 이름입니다.
const RESULTS_PER_PAGE = 12; // 한 번의 요청으로 불러올 장소 수입니다.
const FAVORITES_STORAGE_KEY = "next-korea-favorite-places"; // 저장한 장소를 브라우저에서 구분하는 이름입니다.

// 화면에서 반복해 사용하는 요소를 이름으로 연결합니다.
const searchForm = document.querySelector("#search-form"); // 검색 입력창과 버튼을 포함하는 폼입니다.
const searchInput = document.querySelector("#search-input"); // 사용자가 입력한 검색어를 읽습니다.
const regionFilter = document.querySelector("#region-filter"); // 사용자가 선택한 지역 코드를 읽습니다.
const destinationGrid = document.querySelector("#destination-grid"); // 여행지 카드를 표시하는 영역입니다.
const resultsCount = document.querySelector("#results-count"); // 전체 또는 필터된 장소 수를 표시합니다.
const sourceNote = document.querySelector("#source-note"); // 관광정보 API 연결 상태를 표시합니다.
const statusMessage = document.querySelector("#status-message"); // 로딩 상태와 오류를 안내합니다.
const emptyState = document.querySelector("#empty-state"); // 검색 결과가 비어 있을 때 표시합니다.
const loadMoreButton = document.querySelector("#load-more"); // 다음 페이지를 요청하는 버튼입니다.
const savedCount = document.querySelector("#saved-count"); // 저장한 장소의 개수를 표시합니다.
const savedFilterButton = document.querySelector("#saved-filter"); // 저장한 장소만 보는 필터입니다.
const savedNavLink = document.querySelector("#saved-nav-link"); // 상단 메뉴의 저장 목록 링크입니다.

// 검색 조건과 API 페이지, 즐겨찾기 목록을 보관하는 앱 상태입니다.
const appState = {
  places: [], // 현재 API에서 받은 여행지 목록입니다.
  page: 1, // 다음 API 요청에서 사용할 페이지 번호입니다.
  totalCount: 0, // 현재 검색 조건에 맞는 전체 장소 수입니다.
  categoryId: "", // 선택된 관광 콘텐츠 유형 코드입니다.
  keyword: "", // 현재 적용된 검색어입니다.
  regionCode: "", // 현재 적용된 시·도 코드입니다.
  showFavoritesOnly: false, // 저장한 장소만 표시하는지 여부입니다.
  isLoading: false, // API 요청이 진행 중인지 확인합니다.
  requestController: null, // 이전 요청 취소에 사용하는 객체입니다.
  favorites: readSavedPlaces(), // 브라우저에서 읽어 온 즐겨찾기입니다.
  requestId: 0 // 요청 순서를 비교해 늦은 응답을 구분합니다.
};

// 브라우저 저장 공간에서 즐겨찾기 장소 정보를 안전하게 읽습니다.
function readSavedPlaces() {
  try {
    // 저장된 JSON을 읽고, 아직 저장한 장소가 없으면 빈 배열로 시작합니다.
    const savedPlaces = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || "[]");
    // 배열이 아닌 값이나 장소 ID가 없는 데이터는 저장 목록에서 제외합니다.
    const validPlaces = Array.isArray(savedPlaces)
      ? savedPlaces.filter((place) => place && typeof place === "object" && place.contentid)
      : [];
    // 장소 ID를 기준으로 빠르게 찾고 수정할 수 있도록 Map으로 바꿉니다.
    return new Map(validPlaces.map((place) => [String(place.contentid), place]));
  } catch (error) {
    // 저장 데이터 문제를 콘솔에 남겨 원인을 확인할 수 있게 합니다.
    console.warn("저장한 여행 목록을 읽지 못했습니다.", error);
    // 저장소 오류가 있어도 앱에서 기대하는 Map 자료형을 유지합니다.
    return new Map();
  }
}

// 사용자가 선택한 장소 ID를 브라우저에 저장합니다.
function saveFavoritePlaces() {
  try {
    // 즐겨찾기 Map의 장소 정보를 배열로 변환해 브라우저에 저장합니다.
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...appState.favorites.values()]));
    // 저장 완료 후 헤더의 즐겨찾기 개수를 최신 값으로 바꿉니다.
    updateSavedPlaceCount();
  } catch (error) {
    // 저장 실패의 원인을 기록하고 사용자에게도 실패 사실을 알립니다.
    console.error("여행 목록을 저장하지 못했습니다.", error);
    showAppStatus("브라우저 저장 공간에 접근할 수 없어 저장하지 못했습니다.");
  }
}

// API 응답이 객체 한 건인지 배열인지에 관계없이 배열로 맞춥니다.
function normalizeApiItems(items) {
  // 응답에 항목이 없으면 반복 처리 가능한 빈 배열을 돌려줍니다.
  if (!items) return [];
  // 단일 항목도 배열로 맞춰 후속 코드를 한 가지 방식으로 처리합니다.
  return Array.isArray(items) ? items : [items];
}

// API가 반환한 공통 응답 객체에서 관광지 목록을 추출합니다.
function readPlacesFromResponse(apiResponse) {
  // API 응답의 중첩된 본문에서 장소 항목을 찾아냅니다.
  const items = apiResponse?.response?.body?.items?.item;
  // 항목이 한 건이거나 여러 건이어도 항상 배열로 반환합니다.
  return normalizeApiItems(items);
}

// API 설정 키를 확인하고 필요한 검색 조건을 주소에 추가합니다.
function createTourApiUrl(pageNumber) {
  // 인증 키가 없으면 요청을 보내기 전에 설정 위치를 안내합니다.
  const apiKey = window.APP_CONFIG?.apiKey?.trim();
  if (!apiKey) {
    throw new Error("config.js에서 한국관광공사 API 키를 설정해 주세요.");
  }

  // 검색어가 있으면 키워드 검색, 없으면 지역별 목록 API를 선택합니다.
  const endpoint = appState.keyword ? "searchKeyword2" : "areaBasedList2";
  // 기본 API 주소와 기능 이름을 합쳐 요청 주소를 만듭니다.
  const requestUrl = new URL(`${TOUR_API_BASE_URL}/${endpoint}`);
  // API가 요구하는 인증 정보와 공통 검색 조건을 준비합니다.
  const requestParameters = {
    serviceKey: apiKey,
    MobileOS: "ETC",
    MobileApp: TOUR_APP_NAME,
    _type: "json",
    listYN: "Y",
    arrange: "Q",
    numOfRows: String(RESULTS_PER_PAGE),
    pageNo: String(pageNumber)
  };

  // 사용자가 고른 지역이 있을 때만 지역 조건을 보냅니다.
  if (appState.regionCode) requestParameters.areaCode = appState.regionCode;
  // 사용자가 고른 유형이 있을 때만 콘텐츠 유형 조건을 보냅니다.
  if (appState.categoryId) requestParameters.contentTypeId = appState.categoryId;
  // 검색어가 입력된 경우에만 키워드 조건을 보냅니다.
  if (appState.keyword) requestParameters.keyword = appState.keyword;

  // 준비한 검색 조건을 주소의 쿼리 매개변수로 하나씩 추가합니다.
  Object.entries(requestParameters).forEach(([name, value]) => {
    requestUrl.searchParams.set(name, value);
  });
  // 모든 조건이 포함된 주소를 API 요청 함수에 전달합니다.
  return requestUrl;
}

// 관광공사에서 현재 검색 조건에 맞는 페이지 데이터를 요청합니다.
async function requestTourPlaces(pageNumber) {
  // 현재 검색 조건과 페이지 번호를 반영한 요청 주소를 만듭니다.
  const requestUrl = createTourApiUrl(pageNumber);
  // API에 GET 요청을 보내고, 새 검색이 시작되면 진행 중 요청을 취소합니다.
  const response = await fetch(requestUrl, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: appState.requestController.signal
  });

  // 서버가 실패 상태 코드를 반환하면 사용자에게 알릴 오류로 처리합니다.
  if (!response.ok) {
    throw new Error(`관광정보 요청에 실패했습니다. (HTTP ${response.status})`);
  }

  // 응답 JSON을 읽고 서비스 결과 코드와 본문을 확인합니다.
  const apiResponse = await response.json();
  const resultCode = apiResponse?.response?.header?.resultCode;
  const resultMessage = apiResponse?.response?.header?.resultMsg;
  // 예상한 응답 구조가 아니면 성공 데이터처럼 처리하지 않습니다.
  if (!resultCode || !apiResponse?.response?.body) {
    throw new Error(`관광정보 응답 형식을 확인할 수 없습니다.${resultMessage ? ` ${resultMessage}` : ""}`);
  }
  // 관광공사 서비스의 오류 코드는 메시지와 함께 사용자에게 전달합니다.
  if (resultCode && resultCode !== "0000") {
    throw new Error(`관광정보 서비스 오류: ${resultMessage || "서비스 응답 오류"}`);
  }

  // 화면에서 사용할 장소 목록과 전체 검색 결과 수만 정리해 반환합니다.
  return {
    places: readPlacesFromResponse(apiResponse),
    totalCount: Number(apiResponse?.response?.body?.totalCount || 0)
  };
}

// 주소의 지역명을 간단한 관광지 위치 문구로 정리합니다.
function getPlaceLocation(place) {
  // 도로명 주소가 없으면 지번 주소를 사용하고, 둘 다 없으면 빈 값으로 둡니다.
  const address = place.addr1 || place.addr2 || "";
  // API 지역 코드가 있을 때 화면에 표시할 지역 이름을 찾습니다.
  const city = place.areacode ? getAreaName(place.areacode) : "";
  // 주소나 지역명이 있다면 우선 사용하고, 모두 없으면 기본 위치를 표시합니다.
  if (address) return address;
  if (city) return city;
  return "대한민국";
}

// 관광공사 지역 코드에 대응하는 시·도 이름을 돌려줍니다.
function getAreaName(areaCode) {
  // 관광공사에서 정한 지역 코드와 화면 표시 이름의 대응표입니다.
  const areaNames = {
    "1": "서울", "2": "인천", "3": "대전", "4": "대구", "5": "광주",
    "6": "부산", "7": "울산", "8": "세종", "31": "경기", "32": "강원",
    "33": "충북", "34": "충남", "35": "경북", "36": "경남", "37": "전북",
    "38": "전남", "39": "제주"
  };
  // 숫자·문자 코드 형식을 맞춘 후, 대응 이름이 없으면 빈 문자열을 반환합니다.
  return areaNames[String(areaCode)] || "";
}

// 관광지 유형 코드에 맞는 카드 분류 이름을 표시합니다.
function getPlaceCategory(place) {
  // 관광 콘텐츠 유형 코드를 사용자가 이해하기 쉬운 한글 이름으로 바꿉니다.
  const categories = {
    "12": "자연·명소", "14": "문화·역사", "15": "축제·행사",
    "25": "여행 코스", "28": "레저·체험", "32": "숙박", "38": "쇼핑", "39": "맛집"
  };
  // 아직 등록하지 않은 유형은 일반 여행지로 표시합니다.
  return categories[String(place.contenttypeid)] || "여행지";
}

// API 본문에 포함된 HTML 태그와 불필요한 공백을 제거합니다.
function cleanText(value) {
  // HTML 태그를 공백으로 바꿔 API 설명에 포함된 마크업을 제거합니다.
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    // 여러 공백은 한 칸으로 줄이고 앞뒤 공백을 제거합니다.
    .trim();
}

// 관광지 설명이 없을 때 카드에 표시할 안내 문구를 선택합니다.
function getPlaceDescription(place) {
  // API 설명이 없으면 장소 이름을 대신 사용해 카드가 비지 않게 합니다.
  const description = cleanText(place.overview || place.title || "");
  // 이름과 설명이 모두 없을 때 표시할 기본 안내 문구를 반환합니다.
  return description || "새로운 풍경과 이야기를 만날 수 있는 여행지입니다.";
}

// 외부 이미지가 없는 카드에 쓸 한글 대체 텍스트를 준비합니다.
function getPlaceInitial(place) {
  // 이미지가 없을 때 카드에 표시할 장소 이름의 첫 글자를 구합니다.
  return (place.title || "여").trim().charAt(0);
}

// 관광지 한 건을 접근 가능한 카드 HTML로 만듭니다.
function createTourPlaceCard(place) {
  // API에서 받은 장소 정보를 카드 렌더링에 필요한 값으로 정리합니다.
  const placeId = String(place.contentid || "");
  const placeName = cleanText(place.title || "이름이 등록되지 않은 여행지");
  const placeImage = place.firstimage || place.firstimage2 || "";
  const placeCategory = getPlaceCategory(place);
  const placeLocation = getPlaceLocation(place);
  const isSaved = appState.favorites.has(placeId);
  const safePlaceId = escapeHtmlText(placeId);
  const safePlaceName = escapeHtmlText(placeName);
  const safeLocation = escapeHtmlText(placeLocation);
  const safeCategory = escapeHtmlText(placeCategory);
  const safeDescription = escapeHtmlText(getPlaceDescription(place));
  const safeImage = escapeHtmlText(placeImage);
  const imageMarkup = placeImage
    ? `<img class="card-image" src="${safeImage}" alt="${safePlaceName} 풍경" loading="lazy" data-fallback="true">`
    : `<div class="card-image-fallback" aria-label="사진이 등록되지 않았습니다">${escapeHtmlText(getPlaceInitial(place))}</div>`;
  const favoriteLabel = isSaved ? "즐겨찾기에서 제거" : "즐겨찾기에 저장";
  const favoriteIcon = isSaved ? "♥" : "♡";

  // API 텍스트를 HTML 이스케이프한 뒤 접근 가능한 카드 마크업으로 반환합니다.
  return `
    <article class="place-card">
      <div class="card-image-wrap">
        ${imageMarkup}
        <span class="card-tag">${safeCategory}</span>
        <button class="favorite-button${isSaved ? " is-saved" : ""}" type="button" data-favorite-id="${safePlaceId}" aria-label="${favoriteLabel}" aria-pressed="${isSaved}">${favoriteIcon}</button>
      </div>
      <div class="card-copy">
        <p class="card-location">${safeLocation}</p>
        <h3 class="card-title">${safePlaceName}</h3>
        <p class="card-description">${safeDescription}</p>
        <div class="card-footer">
          <span class="card-address">${safeLocation}</span>
          ${placeId ? `<a class="detail-link" href="https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=${encodeURIComponent(placeId)}" target="_blank" rel="noopener noreferrer">상세 정보 <span aria-hidden="true">↗</span></a>` : ""}
        </div>
      </div>
    </article>`;
}

// API와 사용자 입력 문자열을 HTML 속성에 안전하게 표시합니다.
function escapeHtmlText(value) {
  // API에서 받은 문자열이 HTML 구조나 속성으로 실행되지 않도록 변환합니다.
  return String(value).replace(/[&<>"']/g, (character) => {
    // HTML에서 특별한 의미를 가진 문자마다 안전한 엔티티를 사용합니다.
    const escapedCharacters = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    };
    return escapedCharacters[character];
  });
}

// 현재 필터 조건에 맞는 카드를 화면에 갱신합니다.
function renderTourPlaces() {
  // 저장 목록만 보는 중이면 즐겨찾기, 아니면 현재 API 결과를 사용합니다.
  const visiblePlaces = appState.showFavoritesOnly
    ? [...appState.favorites.values()]
    : appState.places;

  // 장소 카드 목록을 HTML로 만들어 결과 영역에 표시합니다.
  destinationGrid.innerHTML = visiblePlaces.map(createTourPlaceCard).join("");
  // 화면 읽기 도구에 목록이 아직 로딩 중인지 알려줍니다.
  destinationGrid.setAttribute("aria-busy", String(appState.isLoading));
  // 즐겨찾기 보기에서는 저장 장소 개수, 일반 보기에서는 API 전체 개수를 표시합니다.
  resultsCount.textContent = appState.showFavoritesOnly
    ? String(visiblePlaces.length)
    : String(appState.totalCount);
  // 로딩 중이 아니면서 표시할 장소가 없을 때만 빈 결과 안내를 보여줍니다.
  emptyState.hidden = appState.isLoading || visiblePlaces.length > 0;
  // 즐겨찾기 화면이 아니고 추가 페이지가 남아 있을 때 더 보기 버튼을 노출합니다.
  loadMoreButton.hidden = appState.showFavoritesOnly
    || appState.places.length === 0
    || appState.places.length >= appState.totalCount;
  // 상단 메뉴와 필터에 표시하는 저장 개수와 상태를 갱신합니다.
  updateSavedPlaceCount();

  // 카드 이미지가 실패하면 기본 이미지로 교체할 이벤트를 등록합니다.
  destinationGrid.querySelectorAll(".card-image[data-fallback='true']").forEach((image) => {
    image.addEventListener("error", () => showTourPlaceImageFallback(image), { once: true });
  });
}

// 이미지 주소에 문제가 있으면 카드의 기본 배경 이미지로 바꿉니다.
function showTourPlaceImageFallback(image) {
  // 깨진 이미지 대신 장소 이름 첫 글자를 표시할 요소를 만듭니다.
  const placeName = image.alt.replace(/ 풍경$/, "");
  const fallback = document.createElement("div");
  fallback.className = "card-image-fallback";
  fallback.setAttribute("aria-label", "사진을 불러오지 못했습니다");
  fallback.textContent = placeName.trim().charAt(0) || "여";
  // 새 요소를 기존 이미지 자리에 배치해 카드 레이아웃을 유지합니다.
  image.replaceWith(fallback);
}

// 저장한 여행지의 개수를 헤더 버튼에 반영합니다.
function updateSavedPlaceCount() {
  // 즐겨찾기 개수를 숫자로 변환해 화면에 표시합니다.
  savedCount.textContent = String(appState.favorites.size);
  // 현재 즐겨찾기 필터의 선택 상태를 접근성 속성에 반영합니다.
  savedFilterButton.setAttribute("aria-pressed", String(appState.showFavoritesOnly));
}

// 진행 상황과 오류 문구를 화면의 공용 상태 영역에 표시합니다.
function showAppStatus(message, isError) {
  // 사용자가 읽을 진행 상황 또는 오류 문구를 공용 영역에 표시합니다.
  statusMessage.textContent = message;
  // 오류 상태일 때만 강조 스타일을 적용합니다.
  statusMessage.classList.toggle("status-error", Boolean(isError));
}

// 검색 조건을 반영해 관광지 목록을 요청하고 화면에 그립니다.
async function loadTourPlaces({ append = false } = {}) {
  // 추가 페이지가 이미 로딩 중이면 중복 요청을 막습니다.
  if (append && appState.isLoading) return;
  // 새 검색이면 이전 요청을 취소해 오래된 결과가 섞이지 않게 합니다.
  if (appState.isLoading && appState.requestController) appState.requestController.abort();
  // 이번 요청에 고유 번호를 부여해 완료 시점의 요청인지 확인합니다.
  const currentRequestId = ++appState.requestId;
  // 로딩 상태를 켜고 취소 가능한 API 요청 객체를 새로 만듭니다.
  appState.isLoading = true;
  appState.requestController = new AbortController();
  // 버튼을 비활성화하고 사용자에게 로딩 중임을 알립니다.
  loadMoreButton.disabled = true;
  loadMoreButton.textContent = "여행지를 불러오는 중…";
  showAppStatus("한국관광공사에서 여행 정보를 불러오고 있어요.");

  if (!append) {
    // 새로운 검색 결과로 바뀌므로 이전 목록과 페이지 번호를 초기화합니다.
    appState.places = [];
    appState.totalCount = 0;
    destinationGrid.innerHTML = "";
    emptyState.hidden = true;
    appState.page = 1;
  }
  // 로딩 상태를 포함한 최신 화면을 먼저 표시합니다.
  renderTourPlaces();

  try {
    // 현재 페이지의 관광지 목록을 API에서 요청합니다.
    const result = await requestTourPlaces(appState.page);
    // 추가 로딩이면 기존 결과 뒤에 붙이고, 새 검색이면 결과를 교체합니다.
    appState.places = append
      ? [...appState.places, ...result.places]
      : result.places;
    // 전체 검색 건수와 출처 안내를 API 응답에 맞춰 갱신합니다.
    appState.totalCount = result.totalCount;
    sourceNote.textContent = `한국관광공사 국문 관광정보 · ${appState.totalCount.toLocaleString("ko-KR")}건`;
    showAppStatus(result.places.length ? "" : "조건에 맞는 여행지가 없어요. 지역이나 유형을 바꿔 다시 찾아보세요.");
  } catch (error) {
    // 새 요청으로 인해 취소된 경우는 사용자 오류로 표시하지 않습니다.
    if (error.name === "AbortError") return;
    // 다른 요청 오류는 원인을 기록하고 화면에도 명확히 표시합니다.
    console.error("관광지 목록을 불러오지 못했습니다.", error);
    showAppStatus(`${error.message} 잠시 후 다시 시도하거나 API 키 설정을 확인해 주세요.`, true);
    sourceNote.textContent = "관광정보 연결에 실패했습니다 · API 키와 네트워크를 확인해 주세요.";
  } finally {
    // 더 최신 요청이 시작되었다면 이전 요청은 화면의 로딩 상태를 바꾸지 않습니다.
    if (currentRequestId !== appState.requestId) return;
    // 현재 요청이 끝났으므로 버튼과 화면을 일반 상태로 되돌립니다.
    appState.isLoading = false;
    loadMoreButton.disabled = false;
    loadMoreButton.innerHTML = '여행지 더 보기 <span aria-hidden="true">↓</span>';
    renderTourPlaces();
  }
}

// 검색어와 선택된 지역으로 목록을 처음부터 다시 불러옵니다.
function searchTourPlacesWithCurrentFilters() {
  // 입력창의 검색어와 지역 선택을 앱 상태에 반영합니다.
  appState.keyword = searchInput.value.trim();
  appState.regionCode = regionFilter.value;
  // 새 검색은 즐겨찾기 필터를 끄고 첫 페이지부터 불러옵니다.
  appState.showFavoritesOnly = false;
  loadTourPlaces();
}

// 활성화된 관광 콘텐츠 유형을 화면 버튼에 표시합니다.
function selectTourCategory(categoryId, selectedButton) {
  // 선택된 콘텐츠 유형을 검색 조건에 저장하고 즐겨찾기 보기 상태를 해제합니다.
  appState.categoryId = categoryId;
  appState.showFavoritesOnly = false;
  // 현재 버튼에만 선택 표시를 적용해 사용자가 조건을 알 수 있게 합니다.
  document.querySelectorAll(".category-button[data-category]").forEach((button) => {
    button.classList.toggle("category-active", button === selectedButton);
  });
  // 새 유형 조건으로 첫 페이지부터 다시 검색합니다.
  loadTourPlaces();
}

// 즐겨찾기에 장소를 추가하거나 목록에서 제거합니다.
function toggleFavoritePlace(placeId) {
  // 이미 저장된 장소라면 목록에서 제거합니다.
  if (appState.favorites.has(placeId)) {
    appState.favorites.delete(placeId);
  } else {
    // 현재 검색 결과에서 장소 정보를 찾아 저장합니다.
    const selectedPlace = appState.places.find((place) => String(place.contentid || "") === placeId);
    if (!selectedPlace) return;
    // 설명은 길이를 제한해 브라우저 저장 공간을 과도하게 사용하지 않게 합니다.
    appState.favorites.set(placeId, {
      ...selectedPlace,
      overview: String(selectedPlace.overview || "").slice(0, 600)
    });
  }
  // 변경된 목록을 브라우저에 저장하고 카드 상태를 다시 표시합니다.
  saveFavoritePlaces();

  renderTourPlaces();
}

// 브라우저에 저장한 모든 장소만 모아 카드 목록에 표시합니다.
function toggleSavedPlacesView() {
  // 즐겨찾기 보기와 일반 검색 결과 보기 사이를 전환합니다.
  appState.showFavoritesOnly = !appState.showFavoritesOnly;
  if (appState.showFavoritesOnly) {
    if (appState.favorites.size === 0) {
      showAppStatus("아직 저장한 여행지가 없어요. 카드의 하트 버튼을 눌러 추가해 보세요.");
    } else {
      showAppStatus("");
    }
  } else {
    showAppStatus("");
  }
  // 변경된 목록과 저장 개수를 화면에 반영합니다.
  renderTourPlaces();
  // 저장 목록을 화면에 보여주도록 관광지 영역으로 이동합니다.
  document.querySelector("#destinations").scrollIntoView({ behavior: "smooth", block: "start" });
}

// 지역·검색 필터를 지우고 전국 여행지를 다시 불러옵니다.
function resetSearchFilters() {
  // 입력창과 앱 상태의 검색 조건을 모두 비웁니다.
  searchInput.value = "";
  regionFilter.value = "";
  appState.keyword = "";
  appState.regionCode = "";
  appState.categoryId = "";
  appState.showFavoritesOnly = false;
  // 전체 유형 버튼을 선택 상태로 만들고 전국 결과를 다시 요청합니다.
  const allCategoryButton = document.querySelector('.category-button[data-category=""]');
  selectTourCategory("", allCategoryButton);
}

// 검색 폼 제출은 페이지 새로고침 대신 관광정보 검색으로 처리합니다.
searchForm.addEventListener("submit", (event) => {
  // 브라우저의 기본 폼 전송 대신 페이지 안에서 검색합니다.
  event.preventDefault();
  searchTourPlacesWithCurrentFilters();
});

// 지역을 바꾸면 현재 검색어와 함께 새 관광정보를 불러옵니다.
regionFilter.addEventListener("change", searchTourPlacesWithCurrentFilters);

// 유형 버튼을 선택하면 해당 관광 콘텐츠 유형만 요청합니다.
document.querySelectorAll(".category-button[data-category]").forEach((button) => {
  // 각 유형 버튼을 누르면 해당 코드로 검색하고 선택 표시를 바꿉니다.
  button.addEventListener("click", () => selectTourCategory(button.dataset.category, button));
});

// 빠른 검색어 버튼을 누르면 검색어 입력과 결과 요청을 한 번에 처리합니다.
document.querySelectorAll(".keyword-chip").forEach((button) => {
  button.addEventListener("click", () => {
    // 누른 빠른 검색어를 검색창에 넣고 즉시 검색합니다.
    searchInput.value = button.dataset.keyword || "";
    searchTourPlacesWithCurrentFilters();
  });
});

// 카드 안의 하트 버튼을 눌러 해당 장소를 즐겨찾기에 저장합니다.
destinationGrid.addEventListener("click", (event) => {
  // 클릭한 요소 또는 부모 요소에서 즐겨찾기 버튼을 찾습니다.
  const favoriteButton = event.target.closest("[data-favorite-id]");
  // 하트 버튼을 누른 경우에만 해당 장소의 저장 상태를 바꿉니다.
  if (favoriteButton) toggleFavoritePlace(favoriteButton.dataset.favoriteId);
});

// 저장한 여행 목록 버튼을 눌러 저장된 장소만 확인합니다.
savedFilterButton.addEventListener("click", toggleSavedPlacesView);

// 상단의 저장한 여행 메뉴도 저장된 장소 목록을 엽니다.
savedNavLink.addEventListener("click", (event) => {
  // 페이지 안의 저장 목록 위치로 이동하도록 기본 링크 이동을 막습니다.
  event.preventDefault();
  // 아직 저장 목록 보기 상태가 아니면 먼저 목록 보기로 전환합니다.
  if (!appState.showFavoritesOnly) toggleSavedPlacesView();
  // 관광지 목록 영역을 화면에 보이도록 스크롤합니다.
  document.querySelector("#destinations").scrollIntoView({ behavior: "smooth", block: "start" });
});

// 더 보기 버튼은 관광공사 API에서 다음 페이지를 이어서 가져옵니다.
loadMoreButton.addEventListener("click", () => {
  // 로딩 중이거나 모든 장소를 불러왔다면 추가 요청을 하지 않습니다.
  if (appState.isLoading || appState.places.length >= appState.totalCount) return;
  // 다음 페이지 번호로 이동해 기존 목록 뒤에 결과를 이어 붙입니다.
  appState.page += 1;
  loadTourPlaces({ append: true });
});

// 초기화 버튼은 검색 조건을 지우고 전체 여행지를 다시 요청합니다.
document.querySelector("#clear-filters").addEventListener("click", resetSearchFilters);

// 페이지가 준비되면 전국 관광지 정보를 첫 페이지부터 불러옵니다.
loadTourPlaces();
