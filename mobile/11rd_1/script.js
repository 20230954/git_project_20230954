// 화면 설정과 외부 API 연결 주소를 한곳에서 관리해 배포 환경별 변경을 쉽게 합니다.
const CINEMO_SETTINGS = {
  // API 키를 브라우저에 넣지 말고, 키를 숨기는 서버 프록시의 주소만 입력합니다.
  movieApiBaseUrl: "/api",
  // 영화 API 응답의 최대 대기 시간을 밀리초 단위로 지정합니다.
  requestTimeoutMs: 12000,
  // 영화 목록에서 처음 보여 줄 카드 개수를 지정합니다.
  initialMovieCount: 8,
  // 한 번의 데모 예매에서 선택할 수 있는 최대 좌석 수를 지정합니다.
  maximumSeatsPerBooking: 4,
  // 예시 좌석 한 개의 데모 가격을 원 단위로 지정합니다.
  demoSeatPrice: 14000,
};

// 예매 화면과 극장 화면에서 함께 사용할 예시 지역 및 지점 목록입니다.
const CINEMO_THEATERS_BY_REGION = {
  "서울": ["강남", "목동", "상암", "코엑스", "강동", "마곡", "센트럴", "홍대"],
  "경기": ["고양스타필드", "김포한강신도시", "남양주", "동탄", "수원", "안성스타필드", "하남스타필드"],
  "인천": ["검단", "송도", "영종", "청라"],
  "대전/충청/세종": ["대전", "세종", "천안", "청주"],
  "부산/대구/경상": ["대구신세계", "부산대", "부산극장", "울산", "창원"],
  "광주/전라": ["광주상무", "광주하남", "전주", "첨단"],
  "강원": ["남춘천", "속초", "원주"],
  "제주": ["제주", "제주삼화"],
};

// 데모 시간표에 표시할 예시 상영 시간 목록입니다.
const DEMO_SCREENING_TIMES = ["09:20", "10:40", "12:15", "13:35", "15:10", "16:30", "18:05", "19:25", "21:00", "22:20"];

// 현재 화면과 사용자가 고른 항목을 저장하는 앱 상태입니다.
const appState = {
  // 브라우저 주소의 해시에서 읽어 온 현재 화면입니다.
  currentPage: "movies",
  // 영화 목록의 현재 분류입니다.
  movieType: "boxoffice",
  // KOBIS 또는 프록시에서 받아 온 현재 영화 목록입니다.
  movies: [],
  // 검색 입력에 사용자가 입력한 영화 제목입니다.
  movieSearchText: "",
  // 검색어나 분류가 바뀔 때 이전 응답을 무시하기 위한 번호입니다.
  latestMovieRequestId: 0,
  // 영화 카드 더 보기로 화면에 표시할 수량입니다.
  visibleMovieCount: CINEMO_SETTINGS.initialMovieCount,
  // 예매 영화 목록에서 선택된 영화입니다.
  selectedMovie: null,
  // 예매 화면의 선택된 지역입니다.
  selectedRegion: Object.keys(CINEMO_THEATERS_BY_REGION)[0],
  // 예매 화면의 선택된 극장입니다.
  selectedTheater: "",
  // 예매 화면의 선택된 날짜입니다.
  selectedDate: "",
  // 날짜 선택 화면의 앞뒤 이동량을 주 단위로 저장합니다.
  dateOffset: 0,
  // 예매 화면의 선택된 상영 시간입니다.
  selectedTime: "",
  // 좌석 화면에서 선택한 좌석 식별자 목록입니다.
  selectedSeats: new Set(),
  // 극장 화면에서 선택한 지역이며 전체 검색은 "전체"로 표시합니다.
  theaterRegion: "전체",
  // 극장 검색 입력 내용입니다.
  theaterSearchText: "",
  // 알림이 사라지는 시점을 관리하는 타이머입니다.
  toastTimer: null,
};

// 자주 사용하는 화면 요소를 한곳에 저장해 반복 조회를 줄입니다.
const pageElements = {
  // 현재 화면 템플릿을 표시하는 메인 영역입니다.
  app: document.querySelector("#app"),
  // 상단 메뉴의 검색 입력 칸입니다.
  movieSearch: document.querySelector("#movie-search"),
  // 검색창을 감싸는 영역으로 영화 화면이 아닐 때 감추는 데 사용합니다.
  searchBox: document.querySelector("#header-search-box"),
  // 상단과 모바일 메뉴에서 현재 선택한 화면을 표시하는 링크입니다.
  routeLinks: document.querySelectorAll("[data-route]"),
  // 모든 화면에서 공유하는 알림 메시지 영역입니다.
  toast: document.querySelector("#toast-message"),
};

// API 응답이나 사용자 입력을 HTML에 넣기 전에 위험 문자를 이스케이프합니다.
function escapeHtml(value) {
  // HTML 특수 문자를 대응되는 안전한 엔티티로 바꿉니다.
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

// 숫자를 한국식 천 단위 구분 기호를 포함해 표시합니다.
function formatNumber(value) {
  // 비어 있는 숫자는 0으로 보고 읽기 쉬운 문자열로 바꿉니다.
  return new Intl.NumberFormat("ko-KR").format(Number(value) || 0);
}

// 날짜를 선택 상자와 API에서 사용할 YYYY-MM-DD 형식으로 바꿉니다.
function formatLocalDate(date) {
  // 연도, 월, 일을 두 자리 형식으로 조합합니다.
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// API 주소, 검색, 페이지 정보를 묶어 현재 화면의 제목을 결정합니다.
function getCurrentPageFromAddress() {
  // 해시에서 경로와 선택 항목 정보를 나눕니다.
  const [routeAndAnchor, queryString = ""] = window.location.hash.slice(1).split("?");
  // 화면 주소와 선택적으로 전달된 화면 안의 이동 위치를 나눕니다.
  const [rawRoutePath, anchorName] = routeAndAnchor.split("#");
  // 해시 주소의 시작 슬래시를 제거해 화면 이름만 비교합니다.
  const routePath = rawRoutePath.replace(/^\/+/, "");
  // 전달된 영화나 극장 정보를 화면 상태에 반영할 수 있도록 변수를 만듭니다.
  const routeQuery = new URLSearchParams(queryString);
  // 화면 이동이 끝난 뒤 찾아갈 내부 위치를 상태에 보관합니다.
  appState.pendingAnchor = anchorName || "";
  // 영화 상세 링크가 전달한 영화 코드를 예매 화면에서 사용할 수 있게 저장합니다.
  if (routeQuery.has("movie")) appState.pendingMovieId = routeQuery.get("movie");
  // 극장 링크가 전달한 지점 이름을 예매 화면에서 사용할 수 있게 저장합니다.
  if (routeQuery.has("theater")) appState.pendingTheaterName = routeQuery.get("theater");
  // 허용된 세 화면 중 하나만 선택해 알 수 없는 주소는 영화 화면으로 보냅니다.
  return ["movies", "booking", "theaters"].includes(routePath) ? routePath : "movies";
}

// 영화 API 프록시 요청을 보내고 연결 오류를 사용자가 이해하기 쉽게 설명합니다.
async function requestMovieApi(queryParameters, requestId) {
  // 관리자가 API 키를 숨기는 프록시 주소를 설정했는지 확인합니다.
  const configuredApiBase = CINEMO_SETTINGS.movieApiBaseUrl.trim();
  // 프록시 주소가 없다면 키를 브라우저에 넣지 않도록 안내하며 종료합니다.
  if (!configuredApiBase) {
    throw new Error("KOBIS 프록시 주소가 설정되지 않았습니다. script.js의 CINEMO_SETTINGS.movieApiBaseUrl에 안전한 프록시 주소를 설정해 주세요.");
  }
  // 페이지에 직접 KOBIS 비밀키를 넣지 않도록 같은 서버의 프록시만 기본 사용합니다.
  const apiBase = configuredApiBase.replace(/\/+$/, "");
  // 목록 요청에 사용할 쿼리 문자열을 안전하게 조립합니다.
  const apiUrl = `${apiBase}/movies?${new URLSearchParams(queryParameters)}`;
  // 오래 걸리는 요청을 중단할 수 있도록 시간 제한을 준비합니다.
  const abortController = new AbortController();
  // 요청이 최대 대기 시간을 넘으면 네트워크 연결을 중단합니다.
  const timeoutId = window.setTimeout(() => abortController.abort(), CINEMO_SETTINGS.requestTimeoutMs);
  // API 호출에서 발생한 오류와 시간 제한을 각각 사용자에게 알립니다.
  try {
    // 키를 포함하지 않은 프록시 주소로 영화 데이터를 요청합니다.
    const response = await fetch(apiUrl, { signal: abortController.signal });
    // 프록시 응답을 JSON 형식으로 읽습니다.
    const result = await response.json();
    // HTTP 오류를 빈 영화 목록으로 숨기지 않고 분명한 오류로 처리합니다.
    if (!response.ok) throw new Error(result.error || `영화 API 요청에 실패했습니다. (${response.status})`);
    // 더 새 요청이 시작되었다면 이미 오래된 결과이므로 사용을 중단합니다.
    if (requestId !== appState.latestMovieRequestId) return [];
    // 프록시가 예상한 영화 목록 형식을 반환했는지 확인합니다.
    if (!Array.isArray(result.movies)) throw new Error("영화 API 응답 형식이 올바르지 않습니다.");
    // 서버가 반환한 영화 데이터를 호출한 화면으로 전달합니다.
    return result.movies;
  } catch (error) {
    // 사용자가 다른 검색을 시작했다면 이전 요청의 오류도 표시하지 않습니다.
    if (requestId !== appState.latestMovieRequestId) return [];
    // API 서버 연결 실패를 설정 확인 안내와 함께 사용자에게 보여 줍니다.
    if (error.name === "AbortError") throw new Error("영화 정보를 불러오는 시간이 초과되었습니다. 다시 시도해 주세요.");
    // 원래의 명확한 오류 설명을 그대로 전달합니다.
    throw error;
  } finally {
    // 성공, 실패와 관계없이 시간 제한 타이머를 정리합니다.
    window.clearTimeout(timeoutId);
  }
}

// KOBIS 영화 목록 또는 영화 제목 검색 결과를 앱 상태에 불러옵니다.
async function loadMovieList(movieType = appState.movieType, searchText = appState.movieSearchText) {
  // 이번 요청을 이전 응답보다 최신으로 표시합니다.
  appState.latestMovieRequestId += 1;
  // 응답이 빠른 이전 요청의 화면 덮어쓰기를 막기 위해 번호를 저장합니다.
  const requestId = appState.latestMovieRequestId;
  // 새 분류가 선택되면 앱 상태와 페이지 이름도 일치시킵니다.
  appState.movieType = movieType;
  // 현재 화면에 로딩 안내를 표시합니다.
  showPageMessage("영화 정보를 불러오고 있습니다.", "loading");
  // 검색어가 있으면 영화 검색 API, 없으면 선택된 분류 API를 호출합니다.
  const query = searchText ? { type: "search", query: searchText } : { type: movieType };
  // 프록시 응답을 기다린 후 현재 검색 목록을 저장합니다.
  try {
    // 새 영화 응답을 현재 앱 상태에 반영합니다.
    appState.movies = await requestMovieApi(query, requestId);
    // 이전 요청이었다면 현재 화면 데이터를 다시 그리지 않습니다.
    if (requestId !== appState.latestMovieRequestId) return;
    // 불러온 목록에서 첫 영화를 추천 배너 및 예매 초기값으로 지정합니다.
    appState.selectedMovie = appState.movies.find((movie) => movie.id === appState.pendingMovieId) || appState.movies[0] || null;
    delete appState.pendingMovieId;
    // 검색 입력이 아닌 분류 변경은 첫 페이지 목록부터 다시 보여 줍니다.
    appState.visibleMovieCount = CINEMO_SETTINGS.initialMovieCount;
    // 데이터 상태를 갱신하고 현재 화면을 다시 그립니다.
    renderCurrentPage();
  } catch (error) {
    // 실패한 요청이 최신 요청일 때에만 현재 화면 오류로 알립니다.
    if (requestId !== appState.latestMovieRequestId) return;
    // API 오류를 앱 상태에 기록하고 재시도 가능한 화면을 표시합니다.
    appState.movies = [];
    showPageMessage(error.message, "error", true);
  }
}

// 현재 메인 화면에 오류, 로딩 또는 검색 안내 메시지를 표시합니다.
function showPageMessage(message, messageType, canRetry = false) {
  // 영화 화면에서는 분류 이름을 반영한 상태 안내를 그립니다.
  if (appState.currentPage === "movies") {
    // 문구를 이스케이프해 HTML 문법이 아니라 글자로 표시합니다.
    const safeMessage = escapeHtml(message);
    // 문제가 난 경우 같은 API 요청을 다시 실행할 수 있는 버튼을 추가합니다.
    const retryButton = canRetry ? '<button class="api-retry" type="button" data-action="retry-movies">다시 시도</button>' : "";
    // 화면 중앙에 상태 메시지와 요청 종류를 표시합니다.
    pageElements.app.querySelector("#api-state").innerHTML = `<p>${safeMessage}</p>${retryButton}`;
    // 상태 종류를 CSS에 전달해 안내와 오류의 모양을 나눕니다.
    pageElements.app.querySelector("#api-state").className = `api-state is-${messageType}`;
    // 로딩 중에는 영화 카드 대신 상태 안내를 보여 줍니다.
    pageElements.app.querySelector("#movie-grid").innerHTML = "";
    // 안내가 검색 결과 없음 문구와 겹치지 않게 검색 결과 영역을 숨깁니다.
    pageElements.app.querySelector("#empty-message").hidden = true;
    // 기존 카드에서 만들어진 더 보기 버튼도 감춥니다.
    pageElements.app.querySelector("#more-movies").hidden = true;
    // 추천 영역에 데이터 대기 상태를 전달합니다.
    pageElements.app.querySelector("#spotlight-title").textContent = messageType === "error" ? "영화 정보를 가져오지 못했어요" : "박스오피스를 불러오는 중";
    // 배너의 보조 설명에 오류 또는 진행 상태를 표시합니다.
    pageElements.app.querySelector("#spotlight-copy").textContent = safeMessage;
    // 영화 수 안내도 현재 API 상태와 맞춥니다.
    pageElements.app.querySelector("#movie-count").textContent = "";
    // 이미 화면을 갱신했으므로 공통 템플릿 처리를 건너뜁니다.
    return;
  }
  // 예매 화면에서는 영화 API 오류를 영화 선택 영역에 표시합니다.
  const movieError = pageElements.app.querySelector("#movie-error");
  // 예매 화면이 열려 있으면 오류 문구를 알려 줍니다.
  if (movieError) {
    // 예매 화면 안의 데이터 오류를 읽기 쉬운 문장으로 표시합니다.
    movieError.textContent = message;
    // 오류 안내를 화면에 보이게 만듭니다.
    movieError.hidden = false;
  }
}

// 현재 분류와 검색에 맞는 영화 카드 목록을 정렬하고 표시합니다.
function renderMovieCards() {
  // 사용자가 선택한 찜 필터와 정렬 기준을 현재 DOM에서 읽습니다.
  const favoritesOnly = pageElements.app.querySelector("#favorite-only").checked;
  // 브라우저에 저장된 영화 찜 목록을 꺼냅니다.
  const favoriteMovieIds = new Set(JSON.parse(localStorage.getItem("cinemo-favorite-movies") || "[]"));
  // 현재 상태의 영화 목록을 복사해 원본 데이터의 순서를 보존합니다.
  const visibleMovies = [...appState.movies].filter((movie) => !favoritesOnly || favoriteMovieIds.has(movie.id));
  // 사용자가 고른 정렬 기준에 따라 목록을 정렬합니다.
  const sortOrder = pageElements.app.querySelector("#movie-sort").value;
  // 영화 제목 가나다순을 선택했으면 제목을 기준으로 정렬합니다.
  if (sortOrder === "title") visibleMovies.sort((first, second) => first.title.localeCompare(second.title, "ko"));
  // 관객 수 정렬은 누적 관객 수가 큰 영화부터 표시합니다.
  if (sortOrder === "audience") visibleMovies.sort((first, second) => (second.cumulativeAudience || 0) - (first.cumulativeAudience || 0));
  // 개봉 예정 영화는 개봉일이 빠른 순서대로 표시합니다.
  if (sortOrder === "rank" && appState.movieType === "upcoming") visibleMovies.sort((first, second) => (first.openDate || "9999").localeCompare(second.openDate || "9999"));
  // 박스오피스 기본 정렬은 KOBIS 순위 오름차순으로 표시합니다.
  else if (sortOrder === "rank") visibleMovies.sort((first, second) => (first.rank || 999) - (second.rank || 999));
  // 더 보기 수량만큼의 카드 데이터만 선택합니다.
  const displayedMovies = visibleMovies.slice(0, appState.visibleMovieCount);
  // 모든 API 데이터를 안전한 텍스트와 함께 영화 카드 모양으로 만듭니다.
  pageElements.app.querySelector("#movie-grid").innerHTML = displayedMovies.map((movie, index) => createMovieCard(movie, index, favoriteMovieIds)).join("");
  // 현재 영화 수와 검색 결과 개수를 갱신합니다.
  pageElements.app.querySelector("#movie-count").textContent = `${visibleMovies.length}편의 영화`;
  // 데이터는 있지만 찜 필터 결과가 없는 경우 안내 문구를 보여 줍니다.
  pageElements.app.querySelector("#empty-message").hidden = visibleMovies.length > 0;
  // 이전에 표시한 로딩 안내를 숨겨 실제 목록과 메시지가 겹치지 않게 합니다.
  pageElements.app.querySelector("#api-state").hidden = true;
  // 숨겨 둔 영화가 더 있을 때만 목록 확장 버튼을 표시합니다.
  pageElements.app.querySelector("#more-movies").hidden = visibleMovies.length <= displayedMovies.length;
  // 첫 번째 영화 정보를 추천 배너에 반영합니다.
  renderMovieSpotlight(visibleMovies[0]);
}

// 개별 영화의 KOBIS 정보를 포스터형 카드에 표시합니다.
function createMovieCard(movie, index, favoriteMovieIds) {
  // 현재 영화가 찜한 목록에 들어 있는지 확인합니다.
  const isFavorite = favoriteMovieIds.has(movie.id);
  // 박스오피스 순위가 있는 데이터는 실제 순위를 표시합니다.
  const rank = movie.rank || index + 1;
  // 관객 정보를 데이터가 없을 때도 알아보기 쉽게 준비합니다.
  const dailyAudience = formatNumber(movie.audience);
  // 누적 관객 정보의 빈 값을 0으로 오해하지 않도록 조건에 따라 준비합니다.
  const totalAudience = movie.cumulativeAudience ? formatNumber(movie.cumulativeAudience) : "정보 없음";
  // 개봉일과 보조 장르 정보를 한 줄로 표시할 내용을 만듭니다.
  const secondaryInfo = movie.openDate || movie.genre || movie.country || "영화 정보";
  // 영화 코드는 예매 링크에 포함해 예매 화면에서 영화를 선택할 수 있게 합니다.
  const bookingAddress = `#/booking?movie=${encodeURIComponent(movie.id)}`;
  // 카드 제목, 안내와 링크에 들어가는 API 문자열을 안전하게 바꿉니다.
  const safeId = escapeHtml(movie.id);
  const safeTitle = escapeHtml(movie.title);
  const safeSecondaryInfo = escapeHtml(secondaryInfo);
  // 순위와 실제 관객 지표를 포함한 영화 카드 HTML을 반환합니다.
  return `<article class="movie-card api-movie-card">
    <div class="poster-wrap api-poster" data-poster-tone="${index % 5}">
      <span class="poster-eyebrow">${appState.movieType === "boxoffice" ? `BOX OFFICE ${String(rank).padStart(2, "0")}` : "UPCOMING RELEASE"}</span>
      <span class="poster-title">${safeTitle}</span>
      ${movie.englishTitle ? `<span class="poster-subtitle">${escapeHtml(movie.englishTitle)}</span>` : ""}
      <span class="rank-badge">${String(rank).padStart(2, "0")}</span>
      <button class="favorite-button${isFavorite ? " is-favorite" : ""}" type="button" aria-label="${safeTitle} ${isFavorite ? "찜 해제" : "찜하기"}" aria-pressed="${isFavorite}" data-action="toggle-favorite" data-movie-id="${safeId}">${isFavorite ? "♥" : "♡"}</button>
      <span class="age-badge">${movie.isNew ? "NEW" : appState.movieType === "boxoffice" ? `일일 ${dailyAudience}명` : "개봉 예정"}</span>
    </div>
    <div class="movie-info">
      <h2 class="movie-title">${safeTitle}</h2>
      <p class="movie-meta">${safeSecondaryInfo}</p>
      <div class="movie-stats"><span>일일 ${dailyAudience}명</span><span>누적 ${totalAudience}명</span></div>
      <div class="movie-actions"><a class="card-book-button" href="${bookingAddress}">예매</a><button class="detail-button" type="button" data-action="show-movie-detail" data-movie-id="${safeId}">상세정보</button></div>
    </div>
  </article>`;
}

// KOBIS에서 받은 첫 영화 정보를 추천 배너에 표시합니다.
function renderMovieSpotlight(movie) {
  // 제목 요소를 찾고 영화 데이터가 없을 때는 준비 문구를 표시합니다.
  const title = pageElements.app.querySelector("#spotlight-title");
  // 영화 목록이 비어 있으면 추천 제목도 비워 데이터 오해를 막습니다.
  if (!movie) {
    title.textContent = "추천할 영화가 없습니다";
    pageElements.app.querySelector("#spotlight-meta").textContent = "검색 조건이나 API 프록시 설정을 확인해 주세요.";
    pageElements.app.querySelector("#spotlight-copy").textContent = "영화진흥위원회 KOBIS 오픈 API의 영화 정보를 사용합니다.";
    pageElements.app.querySelector("#spotlight-book").href = "#/booking";
    return;
  }
  // API 응답 영화명을 배너 제목으로 바꿉니다.
  title.textContent = movie.title;
  // 개봉 날짜 또는 관객 수를 영화 소개 정보로 사용합니다.
  pageElements.app.querySelector("#spotlight-meta").textContent = movie.openDate ? `개봉일 ${movie.openDate}` : `일일 관객 ${formatNumber(movie.audience)}명`;
  // 실제 누적 관객 수가 있으면 이를 소개 문장으로 사용합니다.
  pageElements.app.querySelector("#spotlight-copy").textContent = movie.cumulativeAudience
    ? `누적 관객 ${formatNumber(movie.cumulativeAudience)}명 · ${movie.screens || 0}개 스크린`
    : `${movie.genre || movie.country || "KOBIS 영화 정보"} · 영화 상세정보를 확인해 보세요.`;
  // 추천 영화의 코드가 예매 화면으로 전달되게 링크를 설정합니다.
  pageElements.app.querySelector("#spotlight-book").href = `#/booking?movie=${encodeURIComponent(movie.id)}`;
}

// 선택한 영화의 KOBIS 상세 정보를 가져와 대화상자에 표시합니다.
async function showMovieDetails(movieCode) {
  // 영화 상세 정보 창을 현재 화면에서 찾습니다.
  const dialog = pageElements.app.querySelector("#movie-detail-dialog");
  // 응답 대기 중임을 알려 사용자가 빈 화면으로 오해하지 않게 합니다.
  dialog.querySelector("#movie-detail-content").textContent = "영화 상세정보를 불러오는 중입니다.";
  // 브라우저의 접근성 지원 대화상자를 엽니다.
  dialog.showModal();
  // 상세 API 경로에 영화 코드를 넣어 프록시에서 조회합니다.
  const detailUrl = `${CINEMO_SETTINGS.movieApiBaseUrl.replace(/\/+$/, "")}/movies/${encodeURIComponent(movieCode)}`;
  // 상세 요청 오류를 창 안의 안내 문구로 표시합니다.
  try {
    // 브라우저에 API 키를 노출하지 않는 프록시를 통해 상세정보를 요청합니다.
    const response = await fetch(detailUrl);
    // 프록시 응답을 JSON으로 읽습니다.
    const result = await response.json();
    // HTTP 오류나 API 오류를 사용자에게 알릴 예외로 바꿉니다.
    if (!response.ok) throw new Error(result.error || "영화 상세정보를 불러오지 못했습니다.");
    // 보여 줄 상세 항목을 한곳에서 정리합니다.
    const details = [
      ["영문 제목", result.englishTitle],
      ["개봉일", result.openDate],
      ["상영 시간", result.runtime],
      ["장르", (result.genres || []).join(", ")],
      ["감독", (result.directors || []).join(", ")],
      ["출연", (result.actors || []).join(", ")],
      ["관람 등급", (result.audits || []).join(", ")],
      ["제작 국가", (result.countries || []).join(", ")],
    ].filter(([, value]) => value);
    // API 문자열을 이스케이프해 상세 항목 목록으로 표시합니다.
    dialog.querySelector("#movie-detail-content").innerHTML = `<dl class="movie-detail-list">${details.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>`;
  } catch (error) {
    // 오류를 HTML이 아닌 텍스트로 넣어 안전하고 분명하게 표시합니다.
    dialog.querySelector("#movie-detail-content").textContent = error.message;
  }
}

// 영화 목록 화면을 그려 검색, 카테고리, 정렬 UI를 준비합니다.
function renderMoviesPage() {
  // 영화 분류 버튼을 데이터 값으로 만들어 기능 확장을 쉽게 합니다.
  const categoryButtons = [
    { type: "boxoffice", label: "박스오피스" },
    { type: "upcoming", label: "개봉예정" },
  ].map((category) => `<button class="category-tab${appState.movieType === category.type ? " is-active" : ""}" type="button" role="tab" aria-selected="${appState.movieType === category.type}" data-action="select-movie-type" data-movie-type="${category.type}">${category.label}</button>`).join("");
  // 영화 목록에 필요한 섹션과 동작 버튼을 메인 화면에 넣습니다.
  pageElements.app.innerHTML = `
    <div class="breadcrumb"><a href="#/movies">⌂</a><span>›</span><span>영화</span><span>›</span><span id="breadcrumb-current">${appState.movieType === "boxoffice" ? "박스오피스" : "개봉예정"}</span></div>
    <section class="spotlight section-wrap" aria-labelledby="spotlight-title">
      <div class="spotlight-shade"></div>
      <div class="spotlight-content">
        <p class="spotlight-kicker"><span></span> KOBIS BOX OFFICE</p>
        <h1 id="spotlight-title">오늘의 박스오피스를 불러오는 중</h1>
        <p class="spotlight-meta" id="spotlight-meta">영화진흥위원회 영화관입장권통합전산망</p>
        <p class="spotlight-copy" id="spotlight-copy">최신 영화 순위와 누적 관객 수를 확인해 보세요.</p>
        <div class="spotlight-actions"><a class="spotlight-book" id="spotlight-book" href="#/booking">빠른 예매 <span aria-hidden="true">→</span></a><a href="#movies">영화 목록 보기</a></div>
      </div>
      <span class="spotlight-index">KOREAN FILM COUNCIL</span>
    </section>
    <section class="movie-section section-wrap" id="movies" aria-labelledby="movie-section-title">
      <div class="section-heading"><div><p class="section-kicker">CINEMO MOVIE GUIDE</p><h1 id="movie-section-title">전체영화</h1></div><p class="movie-count" id="movie-count"></p></div>
      <div class="category-tabs" role="tablist" aria-label="영화 분류">${categoryButtons}</div>
      <div class="movie-toolbar">
        <label class="toggle-label"><input id="favorite-only" type="checkbox"><span class="toggle-switch"></span>찜한 영화만</label>
        <label class="sort-label">정렬<select id="movie-sort"><option value="rank">순위순</option><option value="audience">누적 관객순</option><option value="title">가나다순</option></select></label>
      </div>
      <div class="movie-grid" id="movie-grid" aria-live="polite"></div>
      <div class="api-state" id="api-state" role="status" aria-live="polite"></div>
      <p class="empty-message" id="empty-message" hidden>검색 결과가 없습니다. 다른 제목을 검색해 주세요.</p>
      <button class="more-button" id="more-movies" type="button" data-action="show-more-movies" hidden>영화 더 보기 <span>⌄</span></button>
      <p class="data-attribution">영화 정보 제공: 영화진흥위원회 KOBIS 오픈 API · 포스터 이미지는 KOBIS에서 제공하지 않습니다.</p>
    </section>
    <section class="discovery-section section-wrap" id="events" aria-label="영화관 서비스">
      <a class="discovery-card" href="#/booking"><span class="discovery-icon">▦</span><span class="discovery-copy"><strong>빠른 예매</strong><small>영화와 극장, 관람 날짜를 선택하세요.</small></span><span class="discovery-arrow">→</span></a>
      <a class="discovery-card" href="#/theaters"><span class="discovery-icon">⌖</span><span class="discovery-copy"><strong>극장 찾기</strong><small>지역별 극장 정보를 살펴보세요.</small></span><span class="discovery-arrow">→</span></a>
    </section>
    <section class="membership-strip" id="membership"><strong>CINEMO CLUB</strong><span>영화 정보와 극장 소식을 한곳에서 만나보세요.</span><a href="#/theaters">극장 둘러보기 →</a></section>
    <dialog class="booking-dialog" id="movie-detail-dialog" aria-labelledby="detail-title">
      <div class="dialog-content"><div class="dialog-heading"><div><p class="section-kicker">KOBIS MOVIE INFO</p><h2 id="detail-title">영화 상세정보</h2></div><button class="dialog-close" type="button" aria-label="닫기" data-action="close-detail">×</button></div><div id="movie-detail-content"></div></div>
    </dialog>`;
  // 영화 검색 입력 값을 페이지를 다시 그려도 유지합니다.
  pageElements.movieSearch.value = appState.movieSearchText;
  // 페이지 템플릿이 준비되면 이미 불러온 영화 목록을 화면에 표시합니다.
  if (appState.movies.length) renderMovieCards();
  // 영화 API 요청이 없거나 화면으로 돌아온 경우 목록을 새로 불러옵니다.
  else loadMovieList(appState.movieType, appState.movieSearchText);
}

// 빠른 예매 화면에 날짜, KOBIS 영화, 예시 극장과 좌석을 표시합니다.
function renderBookingPage() {
  // 날짜 이동과 선택 가능한 영화를 담는 예매 페이지 구조입니다.
  pageElements.app.innerHTML = `
    <div class="breadcrumb"><a href="#/movies">⌂</a><span>›</span><span>예매</span><span>›</span><span>빠른 예매</span></div>
    <section class="section-wrap subpage-section">
      <div class="subpage-heading"><div><p class="section-kicker">QUICK BOOKING</p><h1>빠른 예매</h1></div><p>영화부터 좌석까지 순서대로 선택하세요.</p></div>
      <div class="demo-notice"><span>안내</span>KOBIS는 영화 정보만 제공합니다. 극장·상영 시간·좌석 정보는 데모용 예시입니다.</div>
      <div class="booking-steps" aria-label="예매 순서"><span class="is-current"><b>01</b> 날짜·영화</span><i></i><span><b>02</b> 극장</span><i></i><span><b>03</b> 시간</span><i></i><span><b>04</b> 좌석</span></div>
      <div class="booking-page-panel">
        <section class="booking-page-block"><h2>관람 날짜 <span>날짜를 선택해 주세요</span></h2><div class="date-toolbar"><button class="date-arrow" type="button" aria-label="이전 날짜" data-action="previous-dates">‹</button><div class="date-list" id="date-list" aria-label="관람 날짜"></div><button class="date-arrow" type="button" aria-label="다음 날짜" data-action="next-dates">›</button></div></section>
        <section class="booking-page-block"><div class="block-heading"><h2>영화 선택 <span id="movie-source-label">KOBIS 영화 정보</span></h2><div class="booking-filter"><button class="${appState.movieType === "boxoffice" ? "is-active" : ""}" type="button" data-action="booking-movie-type" data-movie-type="boxoffice">박스오피스</button><button class="${appState.movieType === "upcoming" ? "is-active" : ""}" type="button" data-action="booking-movie-type" data-movie-type="upcoming">개봉예정</button></div></div><div class="booking-movie-grid" id="booking-movie-grid"></div><p class="inline-error" id="movie-error" hidden></p></section>
        <section class="booking-page-block"><div class="block-heading"><h2>극장 선택 <span>지역과 극장을 골라 주세요</span></h2><a class="small-link" href="#/theaters">전체 극장 보기 →</a></div><div class="booking-location"><div class="region-list booking-region-list" id="booking-regions"></div><div class="booking-theater-grid" id="booking-theaters"></div></div></section>
        <section class="booking-page-block"><div class="block-heading"><h2>상영 시간 <span>실시간 시간표가 아닌 데모 시간입니다</span></h2><span class="demo-tag">DEMO</span></div><div class="schedule-list" id="schedule-list"><p class="selection-hint">영화, 날짜와 극장을 선택하면 시간표가 표시됩니다.</p></div></section>
      </div>
      <section class="seat-selection-panel" id="seat-section" hidden><div class="block-heading"><h2>좌석 선택 <span id="selected-screening-label"></span></h2><span class="demo-tag">DEMO</span></div><div class="seat-screen">SCREEN</div><div class="seat-map booking-seat-map" id="seat-map" aria-label="좌석 선택"></div><div class="seat-legend"><span><i></i>선택 가능</span><span><i class="selected"></i>선택 좌석</span><span><i class="occupied"></i>선택 불가</span></div></section>
      <div class="booking-checkout"><p id="booking-summary">영화·날짜·극장·시간을 선택해 주세요.</p><div><span id="booking-seat-count">0석</span><strong id="booking-total">0원</strong><button class="button button-primary" type="button" data-action="confirm-booking" disabled>예매 확인</button></div></div>
      <p class="data-attribution">KOBIS 영화 데이터와 데모 극장·시간표를 구분해 표시합니다.</p>
    </section>`;
  // 오늘 날짜를 기본 선택으로 정하고 날짜 버튼을 만듭니다.
  if (!appState.selectedDate) appState.selectedDate = formatLocalDate(new Date());
  // 예매 페이지 안의 날짜 버튼을 오늘부터 10일치로 그립니다.
  renderBookingDates();
  // 현재 지역의 극장 버튼을 화면에 표시합니다.
  renderBookingRegions();
  // 페이지가 바뀌어도 전달된 극장 이름을 읽어 예매 선택에 반영합니다.
  selectPendingTheater();
  // 주소로 영화가 전달되면 현재 목록에서 해당 영화를 우선 선택합니다.
  if (appState.pendingMovieId) {
    appState.selectedMovie = appState.movies.find((movie) => movie.id === appState.pendingMovieId) || appState.selectedMovie;
    delete appState.pendingMovieId;
  }
  // 이미 불러온 영화가 없으면 KOBIS 영화 목록을 요청합니다.
  if (appState.movies.length) renderBookingMovies();
  else loadMovieList(appState.movieType);
  // 저장된 날짜와 선택 항목을 요약과 시간표에 반영합니다.
  renderBookingSchedule();
  // 선택한 좌석 수와 데모 요금을 표시합니다.
  updateBookingCheckout();
}

// 극장 검색과 지역 선택, 즐겨찾기 목록을 표시합니다.
function renderTheatersPage() {
  // 전체 지점은 지역별 데이터에서 만들어 예시 데이터로 관리합니다.
  const allTheaters = getAllTheaters();
  // URL에 전달된 극장 정보가 있으면 해당 지역 탭을 처음부터 선택합니다.
  if (appState.pendingTheaterName) {
    appState.theaterRegion = Object.entries(CINEMO_THEATERS_BY_REGION).find(([, theaters]) => theaters.includes(appState.pendingTheaterName))?.[0] || "전체";
  }
  // 지역 탭과 극장 검색을 포함한 페이지 골격을 그립니다.
  pageElements.app.innerHTML = `
    <div class="breadcrumb"><a href="#/movies">⌂</a><span>›</span><span>극장</span><span>›</span><span>극장 찾기</span></div>
    <section class="section-wrap subpage-section theater-page">
      <div class="subpage-heading"><div><p class="section-kicker">FIND YOUR CINEMA</p><h1>극장 찾기</h1></div><p>가까운 지역의 극장을 찾아보세요.</p></div>
      <div class="demo-notice"><span>안내</span>KOBIS API는 극장 지점 정보를 제공하지 않습니다. 이 화면의 극장명은 사용 흐름을 보여 주는 예시입니다.</div>
      <div class="theater-search-row"><label class="theater-search"><span aria-hidden="true">⌕</span><span class="visually-hidden">극장 이름 검색</span><input id="theater-search" type="search" placeholder="지역 또는 극장명을 검색하세요" value="${escapeHtml(appState.theaterSearchText)}"></label><label class="favorite-theater-filter"><input id="favorite-theater-only" type="checkbox">즐겨찾는 극장만</label></div>
      <div class="theater-directory theater-page-directory"><div class="region-tabs" id="theater-regions" role="tablist" aria-label="지역 선택"></div><div class="theater-directory-content"><div class="theater-directory-list" id="theater-directory-list"></div><aside class="favorite-theaters"><h2>나의 선호극장</h2><p id="favorite-theater-message">극장 옆 ☆를 눌러 즐겨찾기에 추가하세요.</p><div id="favorite-theater-list"></div></aside></div></div>
      <p class="theater-result-count" id="theater-result-count">${allTheaters.length}개 극장 · 예시 데이터</p>
      <div class="theater-map-note"><span>⌖</span><div><strong>극장 위치 안내</strong><p>실제 주소와 지도 위치는 극장 운영사의 공식 정보를 확인해 주세요.</p></div></div>
    </section>`;
  // 새로 만든 지역 탭, 검색 결과와 즐겨찾기 목록을 채웁니다.
  renderTheaterDirectory();
}

// 지역별 극장 데이터를 지역 정보를 포함한 하나의 목록으로 바꿉니다.
function getAllTheaters() {
  // 지역 이름과 지점 이름을 각각의 객체로 만들어 검색과 필터링을 쉽게 합니다.
  return Object.entries(CINEMO_THEATERS_BY_REGION).flatMap(([region, theaters]) => theaters.map((theater) => ({ region, theater })));
}

// 극장 이름이 URL로 전달되었을 때 해당 지역과 지점을 예매 기본값으로 설정합니다.
function selectPendingTheater() {
  // 전달된 극장 이름을 소비하고 같은 URL에서 반복 초기화하지 않게 지웁니다.
  const theaterName = appState.pendingTheaterName;
  // 극장 이름이 전달되지 않았다면 현재 기본 선택을 유지합니다.
  if (!theaterName) return;
  // 지점이 속한 지역을 찾습니다.
  const matchingRegion = Object.entries(CINEMO_THEATERS_BY_REGION).find(([, theaters]) => theaters.includes(theaterName));
  // 앱에 존재하는 극장이라면 예매 상태에 선택합니다.
  if (matchingRegion) {
    appState.selectedRegion = matchingRegion[0];
    appState.selectedTheater = theaterName;
  }
  // 다음 페이지 렌더링에서 값을 다시 처리하지 않도록 지웁니다.
  delete appState.pendingTheaterName;
}

// 선택한 날짜를 기준으로 앞뒤 10일의 날짜 버튼을 표시합니다.
function renderBookingDates() {
  // 오늘 날짜의 현지 시간 기준 복사본을 준비합니다.
  const today = new Date();
  // 오늘부터 날짜 이동량을 반영해 열 개의 날짜 버튼을 만듭니다.
  const dateButtons = Array.from({ length: 10 }, (_, index) => {
    // 반복 회차만큼 이동한 날짜를 계산합니다.
    const date = new Date(today);
    // 현재 날짜 이동량과 날짜 순서를 적용합니다.
    date.setDate(today.getDate() + appState.dateOffset + index);
    // 입력 값과 비교할 날짜 문자열을 만듭니다.
    const dateValue = formatLocalDate(date);
    // 해당 날짜의 요일을 한국어로 표시합니다.
    const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(date);
    // 선택 여부, 요일, 날짜를 포함한 버튼을 만듭니다.
    return `<button class="date-option${dateValue === appState.selectedDate ? " is-selected" : ""}" type="button" aria-pressed="${dateValue === appState.selectedDate}" data-action="select-booking-date" data-date="${dateValue}"><small>${index === 0 && appState.dateOffset === 0 ? "오늘" : weekday}</small><strong>${date.getDate()}</strong><small>${date.getMonth() + 1}월</small></button>`;
  });
  // 날짜 버튼을 화면의 날짜 선택 바에 넣습니다.
  pageElements.app.querySelector("#date-list").innerHTML = dateButtons.join("");
}

// 현재 API 영화 목록을 예매 페이지의 영화 선택 카드로 표시합니다.
function renderBookingMovies() {
  // 예매 페이지가 아닌 경우 화면 요소를 찾지 않고 종료합니다.
  const movieGrid = pageElements.app.querySelector("#booking-movie-grid");
  // 현재 화면에 예매 영화 선택 영역이 있는지 검사합니다.
  if (!movieGrid) return;
  // 각 영화의 선택 상태와 KOBIS 제목을 카드로 표시합니다.
  movieGrid.innerHTML = appState.movies.map((movie) => `<button class="booking-movie-tile${appState.selectedMovie?.id === movie.id ? " is-selected" : ""}" type="button" aria-pressed="${appState.selectedMovie?.id === movie.id}" data-action="select-booking-movie" data-movie-id="${escapeHtml(movie.id)}"><span class="booking-tile-rank">${movie.rank ? `BOX OFFICE ${movie.rank}` : "UPCOMING"}</span><strong>${escapeHtml(movie.title)}</strong><small>${escapeHtml(movie.openDate || movie.genre || movie.country || "KOBIS 영화 정보")}</small></button>`).join("");
  // 영화 목록의 출처와 항목 수를 안내합니다.
  pageElements.app.querySelector("#movie-source-label").textContent = `KOBIS 오픈 API · ${appState.movies.length}편`;
}

// 예매 화면에 지역 탭과 현재 지역 극장 목록을 표시합니다.
function renderBookingRegions() {
  // 예매 지역 선택 버튼을 만든 후 클릭하면 해당 지역을 선택할 수 있게 합니다.
  const regionContainer = pageElements.app.querySelector("#booking-regions");
  // 페이지를 떠난 경우 지역 컨테이너가 없으므로 아무 작업도 하지 않습니다.
  if (!regionContainer) return;
  // 모든 지역을 선택할 수 있는 버튼으로 표시합니다.
  regionContainer.innerHTML = Object.keys(CINEMO_THEATERS_BY_REGION).map((region) => `<button class="region-button${appState.selectedRegion === region ? " is-active" : ""}" type="button" aria-pressed="${appState.selectedRegion === region}" data-action="select-booking-region" data-region="${escapeHtml(region)}">${escapeHtml(region)}</button>`).join("");
  // 선택 지역의 지점 버튼과 현재 선택을 화면에 표시합니다.
  renderBookingTheaters();
}

// 현재 예매 지역에 속한 영화관 지점을 나열합니다.
function renderBookingTheaters() {
  // 극장 목록이 없는 페이지에서는 작업을 수행하지 않습니다.
  const theaterContainer = pageElements.app.querySelector("#booking-theaters");
  // 선택한 지역의 예시 극장 이름을 가져옵니다.
  const theaters = CINEMO_THEATERS_BY_REGION[appState.selectedRegion] || [];
  // 각 지점의 선택 상태와 예시 정보 안내를 표시합니다.
  if (theaterContainer) theaterContainer.innerHTML = theaters.map((theater) => `<button class="booking-theater-option${appState.selectedTheater === theater ? " is-selected" : ""}" type="button" aria-pressed="${appState.selectedTheater === theater}" data-action="select-booking-theater" data-theater="${escapeHtml(theater)}"><span>${escapeHtml(theater)}</span><small>데모 극장</small></button>`).join("");
}

// 영화, 날짜와 극장을 선택했을 때 해당 조합의 데모 시간표를 표시합니다.
function renderBookingSchedule() {
  // 시간표를 표시할 수 있는 현재 화면 요소를 찾습니다.
  const scheduleContainer = pageElements.app.querySelector("#schedule-list");
  // 예매 화면이 아니면 화면 요소가 없어 작업을 마칩니다.
  if (!scheduleContainer) return;
  // 필수 항목 중 하나라도 비어 있으면 안내 문구를 표시합니다.
  if (!appState.selectedMovie || !appState.selectedDate || !appState.selectedTheater) {
    scheduleContainer.innerHTML = '<p class="selection-hint">영화, 날짜와 극장을 선택하면 시간표가 표시됩니다.</p>';
    appState.selectedTime = "";
    pageElements.app.querySelector("#seat-section").hidden = true;
    updateBookingCheckout();
    return;
  }
  // 선택한 영화와 극장을 기준으로 데모 시간 버튼을 생성합니다.
  scheduleContainer.innerHTML = DEMO_SCREENING_TIMES.map((time, index) => `<button class="schedule-time${appState.selectedTime === time ? " is-selected" : ""}" type="button" aria-pressed="${appState.selectedTime === time}" data-action="select-booking-time" data-time="${time}"><strong>${time}</strong><span>${index % 2 ? "일반관" : "컴포트관"} · ${26 + ((index * 7 + appState.selectedTheater.length) % 35)}석</span></button>`).join("");
  // 상영 시간 변경 후 선택 요약과 좌석 가능 상태를 갱신합니다.
  updateBookingCheckout();
}

// 선택한 상영 정보와 좌석을 바탕으로 좌석 목록을 표시합니다.
function renderBookingSeats() {
  // 좌석 섹션이 있는 현재 예매 페이지를 찾습니다.
  const seatSection = pageElements.app.querySelector("#seat-section");
  // 화면에 좌석 영역이 없으면 업데이트하지 않습니다.
  if (!seatSection) return;
  // 상영 시간이 없으면 좌석 선택 단계를 감춥니다.
  seatSection.hidden = !appState.selectedTime;
  // 상영 시간을 고르지 않았으면 좌석 목록을 만들지 않습니다.
  if (!appState.selectedTime) return;
  // 날짜를 읽기 쉬운 한국어 형식으로 바꿉니다.
  const dateLabel = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "short" }).format(new Date(`${appState.selectedDate}T00:00:00`));
  // 좌석 목록 위에 현재 선택한 영화와 상영 정보를 표시합니다.
  seatSection.querySelector("#selected-screening-label").textContent = `${appState.selectedMovie.title} · ${appState.selectedTheater} · ${dateLabel} ${appState.selectedTime}`;
  // 여덟 줄과 여덟 좌석을 만들어 데모 좌석 상태를 표시합니다.
  const seatButtons = Array.from({ length: 40 }, (_, index) => {
    // 좌석 행은 A부터 E까지 순서대로 지정합니다.
    const row = String.fromCharCode(65 + Math.floor(index / 8));
    // 좌석 번호는 각 줄에서 1부터 8까지 시작합니다.
    const number = index % 8 + 1;
    // 일정한 좌석은 예매된 데모 상태로 표시합니다.
    const occupied = [5, 14, 23, 32].includes(index);
    // 좌석 선택 상태, 비활성화 상태와 접근성 안내를 작성합니다.
    return `<button class="seat${appState.selectedSeats.has(`${row}${number}`) ? " is-selected" : ""}${occupied ? " is-occupied" : ""}" type="button" aria-label="${row}열 ${number}번 좌석${occupied ? " 선택 불가" : ""}" aria-pressed="${appState.selectedSeats.has(`${row}${number}`)}" ${occupied ? "disabled" : ""} data-action="toggle-seat" data-seat="${row}${number}">${number}</button>`;
  });
  // 만든 좌석 버튼을 좌석 지도에 배치합니다.
  seatSection.querySelector("#seat-map").innerHTML = seatButtons.join("");
  // 좌석 변경에 맞춰 요금과 확인 버튼을 갱신합니다.
  updateBookingCheckout();
}

// 현재 선택한 영화, 날짜, 극장과 좌석 요약을 예매 하단에 표시합니다.
function updateBookingCheckout() {
  // 예매 요약 표시 영역이 있는지 확인합니다.
  const checkout = pageElements.app.querySelector(".booking-checkout");
  // 예매 페이지를 렌더링하기 전이면 요약 업데이트를 건너뜁니다.
  if (!checkout) return;
  // 날짜를 한국어 월과 일 형식으로 준비합니다.
  const dateLabel = appState.selectedDate ? new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(new Date(`${appState.selectedDate}T00:00:00`)) : "";
  // 선택된 정보만 조합해 현재 예매 조건을 표시합니다.
  const summaryItems = [appState.selectedMovie?.title, appState.selectedTheater, dateLabel, appState.selectedTime].filter(Boolean);
  // 텍스트로 표시해 사용자 입력이나 API 문자열이 HTML로 해석되지 않게 합니다.
  checkout.querySelector("#booking-summary").textContent = summaryItems.length ? summaryItems.join(" · ") : "영화·날짜·극장·시간을 선택해 주세요.";
  // 현재 선택한 좌석 수를 표시합니다.
  checkout.querySelector("#booking-seat-count").textContent = `${appState.selectedSeats.size}석`;
  // 데모 좌석 가격을 좌석 수와 곱해 총액으로 표시합니다.
  checkout.querySelector("#booking-total").textContent = `${formatNumber(appState.selectedSeats.size * CINEMO_SETTINGS.demoSeatPrice)}원`;
  // 좌석이 한 개 이상일 때에만 데모 예매 확인 버튼을 활성화합니다.
  checkout.querySelector('[data-action="confirm-booking"]').disabled = appState.selectedSeats.size === 0;
}

// 극장 화면에 지역, 검색 결과, 선호 지점 목록을 표시합니다.
function renderTheaterDirectory() {
  // 극장 페이지의 지역 탭과 검색 결과 영역을 찾습니다.
  const regionTabs = pageElements.app.querySelector("#theater-regions");
  // 극장 페이지를 벗어난 상태면 데이터 렌더링을 중단합니다.
  if (!regionTabs) return;
  // 전체 목록과 각 지역을 지역 탭으로 표시합니다.
  const availableRegions = ["전체", ...Object.keys(CINEMO_THEATERS_BY_REGION)];
  // 지역별 버튼의 선택 상태를 화면에 반영합니다.
  regionTabs.innerHTML = availableRegions.map((region) => `<button class="directory-region${appState.theaterRegion === region ? " is-active" : ""}" type="button" role="tab" aria-selected="${appState.theaterRegion === region}" data-action="select-theater-region" data-region="${escapeHtml(region)}">${escapeHtml(region)}</button>`).join("");
  // 현재 검색과 지역 조건에 맞는 지점을 걸러 냅니다.
  const searchText = appState.theaterSearchText.toLocaleLowerCase("ko");
  const favoritesOnly = pageElements.app.querySelector("#favorite-theater-only").checked;
  const favoriteNames = new Set(JSON.parse(localStorage.getItem("cinemo-favorite-theaters") || "[]"));
  const filteredTheaters = getAllTheaters().filter(({ region, theater }) => {
    const matchesRegion = appState.theaterRegion === "전체" || appState.theaterRegion === region;
    const matchesText = !searchText || region.toLocaleLowerCase("ko").includes(searchText) || theater.toLocaleLowerCase("ko").includes(searchText);
    const matchesFavorite = !favoritesOnly || favoriteNames.has(theater);
    return matchesRegion && matchesText && matchesFavorite;
  });
  // 조건에 일치하는 지점 카드와 즐겨찾기 버튼을 화면에 표시합니다.
  pageElements.app.querySelector("#theater-directory-list").innerHTML = filteredTheaters.length
    ? filteredTheaters.map(({ region, theater }) => createTheaterCard(region, theater, favoriteNames)).join("")
    : '<p class="theater-no-results">조건에 맞는 극장이 없습니다.</p>';
  // 현재 검색 결과의 지점 수를 알려 줍니다.
  pageElements.app.querySelector("#theater-result-count").textContent = `${filteredTheaters.length}개 지점 · 예시 데이터`;
  // 저장된 지점이 있으면 그 목록도 오른쪽에 표시합니다.
  renderFavoriteTheaters(favoriteNames);
}

// 지역과 극장 정보를 즐겨찾기 동작이 가능한 카드로 변환합니다.
function createTheaterCard(region, theater, favoriteNames) {
  // 극장 이름이 즐겨찾기에 저장되어 있는지 확인합니다.
  const isFavorite = favoriteNames.has(theater);
  // 카드에 예매 이동 링크를 포함하되 지점 이름을 URL 인코딩합니다.
  const bookingAddress = `#/booking?theater=${encodeURIComponent(theater)}`;
  // 읽기 쉬운 지역, 지점 이름, 데모 안내를 포함한 카드 HTML을 만듭니다.
  return `<article class="directory-theater theater-directory-card">
    <span class="theater-pin" aria-hidden="true">⌖</span>
    <div class="theater-card-copy"><span>${escapeHtml(region)}</span><a class="theater-name" href="${bookingAddress}">${escapeHtml(theater)}</a><small>상영 시간·주소는 예시 정보입니다.</small></div>
    <button class="theater-favorite${isFavorite ? " is-favorite" : ""}" type="button" aria-label="${escapeHtml(theater)} ${isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}" aria-pressed="${isFavorite}" data-action="toggle-theater-favorite" data-theater="${escapeHtml(theater)}">${isFavorite ? "★" : "☆"}</button>
  </article>`;
}

// 저장된 선호 지점 목록을 예매 바로 가기와 함께 표시합니다.
function renderFavoriteTheaters(favoriteNames) {
  // 선호 지점 목록과 비어 있을 때 안내 문구를 찾습니다.
  const favoritesList = pageElements.app.querySelector("#favorite-theater-list");
  const favoritesMessage = pageElements.app.querySelector("#favorite-theater-message");
  // 현재 극장 화면이 아니면 목록을 만들지 않습니다.
  if (!favoritesList || !favoritesMessage) return;
  // 저장 목록이 비어 있는지에 따라 안내 문구를 표시합니다.
  favoritesMessage.hidden = favoriteNames.size > 0;
  // 저장한 극장을 누르면 해당 극장을 선택한 예매 화면으로 이동하게 합니다.
  favoritesList.innerHTML = [...favoriteNames].map((theater) => `<a class="saved-theater" href="#/booking?theater=${encodeURIComponent(theater)}">${escapeHtml(theater)}<span>›</span></a>`).join("");
}

// 해시 주소를 읽어 현재 화면을 다시 만들고 메뉴 선택 상태를 변경합니다.
function renderCurrentPage() {
  // 주소에 담긴 화면 이름을 읽어 현재 앱 상태에 저장합니다.
  appState.currentPage = getCurrentPageFromAddress();
  // 검색은 영화 화면에서만 제공하므로 다른 화면에서는 검색창을 숨깁니다.
  pageElements.searchBox.hidden = appState.currentPage !== "movies";
  // 현재 화면 링크에 선택 상태와 접근성 안내를 반영합니다.
  pageElements.routeLinks.forEach((link) => {
    const isCurrentPage = link.dataset.route === appState.currentPage;
    link.classList.toggle("is-current", isCurrentPage);
    if (isCurrentPage) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  // 현재 화면 이름에 맞는 콘텐츠와 브라우저 제목을 설정합니다.
  if (appState.currentPage === "booking") {
    document.title = "빠른 예매 | CINEMO";
    renderBookingPage();
  } else if (appState.currentPage === "theaters") {
    document.title = "극장 찾기 | CINEMO";
    renderTheatersPage();
  } else {
    document.title = "전체영화 | CINEMO";
    renderMoviesPage();
  }
  // 동적 화면을 그린 후 주소에 포함된 페이지 내부 위치로 스크롤합니다.
  if (appState.pendingAnchor) {
    window.requestAnimationFrame(() => document.getElementById(appState.pendingAnchor)?.scrollIntoView({ behavior: "smooth" }));
    delete appState.pendingAnchor;
  }
}

// 찜한 영화와 극장 데이터를 브라우저 저장소에 보관합니다.
function saveFavoriteLists(movieIds, theaterNames) {
  // 영화별 찜 상태를 다음 방문에도 유지합니다.
  localStorage.setItem("cinemo-favorite-movies", JSON.stringify([...movieIds]));
  // 극장별 즐겨찾기도 영화 찜과 독립된 목록으로 저장합니다.
  localStorage.setItem("cinemo-favorite-theaters", JSON.stringify([...theaterNames]));
}

// 페이지 이동과 관계없이 공통 토스트 알림을 표시합니다.
function showToast(message) {
  // 이전 알림이 남아 있으면 타이머를 초기화합니다.
  window.clearTimeout(appState.toastTimer);
  // 새 알림 문구를 텍스트로 표시합니다.
  pageElements.toast.textContent = message;
  // 화면 알림을 보이게 하는 클래스를 추가합니다.
  pageElements.toast.classList.add("is-visible");
  // 잠시 뒤 알림을 감추도록 타이머를 설정합니다.
  appState.toastTimer = window.setTimeout(() => pageElements.toast.classList.remove("is-visible"), 3200);
}

// 날짜와 시간, 영화, 극장 선택이 바뀌었을 때 이전 좌석을 비웁니다.
function clearSeatSelection() {
  // 다른 상영 정보의 좌석 선택이 다음 예매에 섞이지 않도록 지웁니다.
  appState.selectedSeats.clear();
}

// 페이지 전체의 클릭을 위임받아 현재 화면의 버튼 동작을 처리합니다.
function handlePageClick(event) {
  // 클릭 지점에서 가장 가까운 앱 동작 버튼을 찾습니다.
  const actionButton = event.target.closest("[data-action]");
  // 동작 버튼을 누르지 않았다면 이벤트 처리를 종료합니다.
  if (!actionButton) return;
  // 버튼의 동작 이름에 따라 필요한 화면 처리로 분기합니다.
  const action = actionButton.dataset.action;

  // 영화 분류를 바꿔 박스오피스나 개봉 예정 목록을 다시 가져옵니다.
  if (action === "select-movie-type" || action === "booking-movie-type") {
    appState.movieSearchText = "";
    pageElements.movieSearch.value = "";
    appState.movieType = actionButton.dataset.movieType;
    if (appState.currentPage === "movies") renderMoviesPage();
    else renderBookingPage();
    loadMovieList(appState.movieType);
    return;
  }
  // 영화 카드 더 보기 버튼을 누르면 추가 카드를 공개합니다.
  if (action === "show-more-movies") {
    appState.visibleMovieCount += CINEMO_SETTINGS.initialMovieCount;
    renderMovieCards();
    return;
  }
  // 영화 찜 상태를 저장한 뒤 카드와 예매 표시를 갱신합니다.
  if (action === "toggle-favorite") {
    const movieFavorites = new Set(JSON.parse(localStorage.getItem("cinemo-favorite-movies") || "[]"));
    const movieId = actionButton.dataset.movieId;
    if (movieFavorites.has(movieId)) movieFavorites.delete(movieId);
    else movieFavorites.add(movieId);
    saveFavoriteLists(movieFavorites, new Set(JSON.parse(localStorage.getItem("cinemo-favorite-theaters") || "[]")));
    renderMovieCards();
    showToast(movieFavorites.has(movieId) ? "찜한 영화에 추가했습니다." : "찜 목록에서 삭제했습니다.");
    return;
  }
  // 영화 상세 버튼을 누르면 선택한 KOBIS 코드의 상세정보를 요청합니다.
  if (action === "show-movie-detail") {
    showMovieDetails(actionButton.dataset.movieId);
    return;
  }
  // 영화 상세 대화상자를 닫습니다.
  if (action === "close-detail") {
    pageElements.app.querySelector("#movie-detail-dialog").close();
    return;
  }
  // API 요청 오류를 다시 요청할 수 있게 합니다.
  if (action === "retry-movies") {
    loadMovieList(appState.movieType, appState.movieSearchText);
    return;
  }
  // 더 이전 날짜 묶음으로 이동합니다.
  if (action === "previous-dates") {
    appState.dateOffset = Math.max(0, appState.dateOffset - 7);
    appState.selectedDate = formatLocalDate(new Date(new Date().setDate(new Date().getDate() + appState.dateOffset)));
    appState.selectedTime = "";
    clearSeatSelection();
    renderBookingDates();
    renderBookingSchedule();
    return;
  }
  // 다음 날짜 묶음으로 이동합니다.
  if (action === "next-dates") {
    appState.dateOffset += 7;
    appState.selectedDate = formatLocalDate(new Date(new Date().setDate(new Date().getDate() + appState.dateOffset)));
    appState.selectedTime = "";
    clearSeatSelection();
    renderBookingDates();
    renderBookingSchedule();
    return;
  }
  // 날짜를 선택해 기존 시간과 좌석을 비웁니다.
  if (actionButton.dataset.date) {
    appState.selectedDate = actionButton.dataset.date;
    appState.selectedTime = "";
    clearSeatSelection();
    renderBookingDates();
    renderBookingSchedule();
    return;
  }
  // 예매 영화 목록에서 한 편을 선택합니다.
  if (action === "select-booking-movie") {
    appState.selectedMovie = appState.movies.find((movie) => movie.id === actionButton.dataset.movieId) || null;
    appState.selectedTime = "";
    clearSeatSelection();
    renderBookingMovies();
    renderBookingSchedule();
    return;
  }
  // 예매 지역을 바꾸고 해당 지역 극장을 표시합니다.
  if (action === "select-booking-region") {
    appState.selectedRegion = actionButton.dataset.region;
    appState.selectedTheater = "";
    appState.selectedTime = "";
    clearSeatSelection();
    renderBookingRegions();
    renderBookingSchedule();
    return;
  }
  // 예매할 극장 지점을 선택합니다.
  if (action === "select-booking-theater") {
    appState.selectedTheater = actionButton.dataset.theater;
    appState.selectedTime = "";
    clearSeatSelection();
    renderBookingTheaters();
    renderBookingSchedule();
    return;
  }
  // 예매할 상영 시간을 선택하고 좌석 선택 단계를 표시합니다.
  if (action === "select-booking-time") {
    appState.selectedTime = actionButton.dataset.time;
    clearSeatSelection();
    renderBookingSchedule();
    renderBookingSeats();
    return;
  }
  // 좌석 버튼을 다시 누르면 선택을 취소할 수 있게 합니다.
  if (action === "toggle-seat") {
    toggleBookingSeat(actionButton.dataset.seat);
    return;
  }
  // 선택한 좌석으로 데모 예매 확인 메시지를 표시합니다.
  if (action === "confirm-booking") {
    confirmDemoBooking();
    return;
  }
  // 극장 목록의 지역 탭을 선택합니다.
  if (action === "select-theater-region") {
    appState.theaterRegion = actionButton.dataset.region;
    renderTheaterDirectory();
    return;
  }
  // 극장 즐겨찾기를 저장하고 목록을 다시 그립니다.
  if (action === "toggle-theater-favorite") {
    toggleTheaterFavorite(actionButton.dataset.theater);
  }
}

// 좌석 선택을 최대 허용 개수와 비어 있는 좌석 조건으로 관리합니다.
function toggleBookingSeat(seatName) {
  // 현재 저장된 좌석 선택을 복사해 화면 작업을 분리합니다.
  const selectedSeats = appState.selectedSeats;
  // 이미 선택한 좌석이면 다시 눌렀을 때 선택을 취소합니다.
  if (selectedSeats.has(seatName)) selectedSeats.delete(seatName);
  // 최대 좌석 수 이내일 때 새 좌석을 추가합니다.
  else if (selectedSeats.size < CINEMO_SETTINGS.maximumSeatsPerBooking) selectedSeats.add(seatName);
  // 정해 둔 최대 좌석 수를 넘으면 안내하고 저장하지 않습니다.
  else {
    showToast(`한 번에 최대 ${CINEMO_SETTINGS.maximumSeatsPerBooking}석까지 선택할 수 있습니다.`);
    return;
  }
  // 변경된 좌석 상태와 요금을 화면에 다시 표시합니다.
  renderBookingSeats();
}

// 선택한 좌석 목록과 데모 예매 요금을 사용자에게 확인시킵니다.
function confirmDemoBooking() {
  // 좌석 선택을 완료하지 않았다면 잘못된 예매 확인을 막습니다.
  if (appState.selectedSeats.size === 0) {
    showToast("좌석을 먼저 선택해 주세요.");
    return;
  }
  // 선택한 좌석 이름을 사용자에게 읽기 쉬운 문장으로 보여 줍니다.
  showToast(`${[...appState.selectedSeats].join(", ")} 좌석을 선택했습니다. 데모 화면이며 실제 결제는 없습니다.`);
}

// 극장 즐겨찾기 목록을 추가하거나 삭제하고 페이지를 갱신합니다.
function toggleTheaterFavorite(theaterName) {
  // 저장된 극장 이름을 변경 가능한 집합으로 읽어옵니다.
  const favoriteTheaters = new Set(JSON.parse(localStorage.getItem("cinemo-favorite-theaters") || "[]"));
  // 이미 저장된 지점이면 삭제하고, 새 지점이면 추가합니다.
  if (favoriteTheaters.has(theaterName)) favoriteTheaters.delete(theaterName);
  else favoriteTheaters.add(theaterName);
  // 영화 찜 목록은 그대로 유지하고 극장 찜만 함께 저장합니다.
  saveFavoriteLists(new Set(JSON.parse(localStorage.getItem("cinemo-favorite-movies") || "[]")), favoriteTheaters);
  // 즐겨찾기 목록과 카드 버튼을 즉시 갱신합니다.
  renderTheaterDirectory();
  // 실제 동작을 사용자에게 알립니다.
  showToast(favoriteTheaters.has(theaterName) ? `${theaterName}을(를) 즐겨찾기에 추가했습니다.` : "즐겨찾기에서 삭제했습니다.");
}

// 클릭이 아닌 입력 변경으로 발생하는 검색과 필터 이벤트를 처리합니다.
function handlePageInput(event) {
  // 영화 검색은 제목 입력을 잠시 기다린 뒤 API 검색을 실행합니다.
  if (event.target.id === "movie-search") {
    appState.movieSearchText = event.target.value.trim();
    appState.visibleMovieCount = CINEMO_SETTINGS.initialMovieCount;
    appState.latestMovieRequestId += 1;
    window.clearTimeout(appState.searchTimer);
    if (appState.movieSearchText.length === 1) {
      showPageMessage("영화 제목을 두 글자 이상 입력해 주세요.", "notice");
    } else {
      appState.searchTimer = window.setTimeout(() => loadMovieList(appState.movieType, appState.movieSearchText), appState.movieSearchText ? 350 : 0);
    }
    return;
  }
  // 영화 찜 필터가 바뀌면 현재 영화 카드에 적용합니다.
  if (event.target.id === "favorite-only") renderMovieCards();
  // 극장 검색어 변경을 저장하고 검색 결과를 갱신합니다.
  if (event.target.id === "theater-search") {
    appState.theaterSearchText = event.target.value.trim();
    renderTheaterDirectory();
  }
  // 즐겨찾기 전용 필터가 바뀌면 극장 목록을 다시 만듭니다.
  if (event.target.id === "favorite-theater-only") renderTheaterDirectory();
}

// 사용자 클릭 이벤트를 앱 한곳에서 관리해 화면 전환 후에도 동작하게 합니다.
function registerPageEvents() {
  // 메인 안의 영화, 예매와 극장 버튼을 이벤트 위임 방식으로 처리합니다.
  pageElements.app.addEventListener("click", handlePageClick);
  // 화면 바깥 상단 검색 입력도 단일 이벤트로 연결합니다.
  pageElements.movieSearch.addEventListener("input", handlePageInput);
  // 새로 만들어지는 화면 내부 입력도 메인 이벤트 위임으로 처리합니다.
  pageElements.app.addEventListener("input", handlePageInput);
  // 새로 만들어지는 정렬 상자와 필터 체크 변경도 위임해 처리합니다.
  pageElements.app.addEventListener("change", handlePageInput);
  // URL의 해시가 바뀌면 현재 화면을 다시 선택하고 그립니다.
  window.addEventListener("hashchange", renderCurrentPage);
  // 주소에 해시가 없는 첫 방문도 영화 화면으로 이동시킵니다.
  if (!window.location.hash) window.location.hash = "/movies";
  // 앱 화면의 최초 상태를 현재 주소와 일치시킵니다.
  renderCurrentPage();
}

// 공통 화면, 이벤트와 기본 날짜를 준비해 앱을 시작합니다.
function startCinemaApp() {
  // 오늘 날짜를 예매 페이지의 기본 선택 날짜로 저장합니다.
  appState.selectedDate = formatLocalDate(new Date());
  // 기본 예매 지역의 첫 지점을 비어 있는 선택 상태로 둡니다.
  appState.selectedTheater = "";
  // 사용자 동작과 주소 이동 이벤트를 앱에 연결합니다.
  registerPageEvents();
}

// DOM 구조가 준비된 뒤 한 번만 메인 CINEMO 앱을 시작합니다.
startCinemaApp();
