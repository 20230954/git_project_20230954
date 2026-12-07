// 경기도 관광지 현황 Open API의 기본 주소를 설정합니다.
const TOURIST_API_URL = 'https://openapi.gg.go.kr/TouristResort';
// 사용자가 전달한 XML에서 확인되는 다섯 건을 미리보기 데이터로 준비합니다.
const SAMPLE_PLACES = [
  // 안성시 죽산 관광단지의 예시 정보를 보관합니다.
  { name: '죽산', city: '안성시', type: '관광단지', area: 1352312, lotAddress: '경기도 안성시 죽산면 당목리 129 일원', roadAddress: '', longitude: 127.4493343656, latitude: 37.0237617274, zipCode: '17524' },
  // 평택시 평택호 관광단지의 예시 정보를 보관합니다.
  { name: '평택호', city: '평택시', type: '관광단지', area: 663013, lotAddress: '경기도 평택시 현덕면 권관리 551-3 일원', roadAddress: '경기도 평택시 현덕면 평택호길 48', longitude: 126.9129147748, latitude: 36.9148285364, zipCode: '17972' },
  // 가평군 대성 관광지의 예시 정보를 보관합니다.
  { name: '대성', city: '가평군', type: '관광지', area: 262722, lotAddress: '경기도 가평군 청평면 대성리 601-6 일원', roadAddress: '', longitude: 127.3799446716, latitude: 37.6799664136, zipCode: '12457' },
  // 가평군 산장 관광지의 예시 정보를 보관합니다.
  { name: '산장', city: '가평군', type: '관광지', area: 116554, lotAddress: '경기도 가평군 상면 덕현리 20-13 일원', roadAddress: '경기도 가평군 상면 덕현산장길 71', longitude: 127.4106251188, latitude: 37.7541791412, zipCode: '12446' },
  // 남양주시 수동 관광지의 예시 정보를 보관합니다.
  { name: '수동', city: '남양주시', type: '관광지', area: 195793, lotAddress: '경기도 남양주시 수동면 내방리 250 일원', roadAddress: '', longitude: 127.2760175299, latitude: 37.7580775227, zipCode: '12024' }
];
// 앱 실행 중 사용하는 관광지와 선택 장소 상태를 보관합니다.
const appState = { places: SAMPLE_PLACES, selectedPlace: SAMPLE_PLACES[0], isLiveData: false };
// 검색과 카드 목록, 지도 표시를 담당할 화면 요소를 찾습니다.
const pageElements = {
  // API 연결 양식을 찾습니다.
  apiForm: document.querySelector('#api-form'),
  // API 연결 상태 메시지를 찾습니다.
  statusMessage: document.querySelector('#status-message'),
  // 현재 데이터 출처 안내를 찾습니다.
  dataSourceNote: document.querySelector('#data-source-note'),
  // 전체 관광지 건수를 표시할 요소를 찾습니다.
  totalCount: document.querySelector('#total-count'),
  // 필터 이후 실제로 표시되는 건수를 찾습니다.
  visibleCount: document.querySelector('#visible-count'),
  // 관광지 검색 입력창을 찾습니다.
  searchInput: document.querySelector('#search-input'),
  // 시군 필터 선택 상자를 찾습니다.
  cityFilter: document.querySelector('#city-filter'),
  // 유형 필터 선택 상자를 찾습니다.
  typeFilter: document.querySelector('#type-filter'),
  // 정렬 필터 선택 상자를 찾습니다.
  sortFilter: document.querySelector('#sort-filter'),
  // 검색 결과 카드가 들어갈 컨테이너를 찾습니다.
  placeList: document.querySelector('#place-list'),
  // 검색 결과가 없을 때 안내할 요소를 찾습니다.
  emptyState: document.querySelector('#empty-state'),
  // 목록 제목 옆 결과 개수를 찾습니다.
  resultCount: document.querySelector('#result-count'),
  // 목록의 데이터 범위 안내 문구를 찾습니다.
  resultsSubtitle: document.querySelector('#results-subtitle'),
  // 지도 위 선택 장소 이름을 찾습니다.
  mapPlaceName: document.querySelector('#map-place-name'),
  // 지도 아래 선택 장소 주소를 찾습니다.
  mapAddress: document.querySelector('#map-address'),
  // 장소 좌표를 표시할 지도 프레임을 찾습니다.
  locationMap: document.querySelector('#location-map'),
  // 새 창에서 지도를 여는 링크를 찾습니다.
  openMapLink: document.querySelector('#open-map-link')
};
// 관광지 이름, 지역, 유형, 주소 필드의 API 이름을 정규화합니다.
function normalizePlace(apiPlace) {
  // API 응답의 여러 표기 차이를 같은 화면 데이터 구조로 변환합니다.
  return {
    // 관광지 이름을 화면에서 쓰기 쉽게 정리합니다.
    name: apiPlace.TOURESRT_NM || apiPlace.name || '이름 미상',
    // 시군 이름을 화면에서 쓰기 쉽게 정리합니다.
    city: apiPlace.SIGUN_NM || apiPlace.city || '지역 미상',
    // 관광지 종류를 화면에서 쓰기 쉽게 정리합니다.
    type: apiPlace.TOURESRT_DIV_NM || apiPlace.type || '관광지',
    // 면적을 숫자로 변환해 정렬과 단위 표시가 가능하도록 합니다.
    area: Number(apiPlace.APPONT_AR || apiPlace.area || 0),
    // 지번 주소를 보관합니다.
    lotAddress: apiPlace.REFINE_LOTNO_ADDR || apiPlace.lotAddress || '',
    // 도로명 주소를 보관합니다.
    roadAddress: apiPlace.REFINE_ROADNM_ADDR || apiPlace.roadAddress || '',
    // 경도 문자열을 지도에 쓸 숫자로 변환합니다.
    longitude: Number(apiPlace.REFINE_WGS84_LOGT || apiPlace.longitude || 0),
    // 위도 문자열을 지도에 쓸 숫자로 변환합니다.
    latitude: Number(apiPlace.REFINE_WGS84_LAT || apiPlace.latitude || 0),
    // 우편번호를 보관합니다.
    zipCode: apiPlace.REFINE_ZIP_CD || apiPlace.zipCode || ''
  };
}
// JSON 또는 XML 형식의 Open API 응답에서 관광지 배열을 가져옵니다.
function extractPlaces(apiResponse, responseText) {
  // JSON 응답의 관광지 목록 항목을 확인합니다.
  const jsonRows = apiResponse && apiResponse.TouristResort && apiResponse.TouristResort[1] && apiResponse.TouristResort[1].row;
  // JSON 응답의 오류 코드를 확인합니다.
  const jsonResult = apiResponse && apiResponse.TouristResort && apiResponse.TouristResort[0] && apiResponse.TouristResort[0].head && apiResponse.TouristResort[0].head[1] && apiResponse.TouristResort[0].head[1].RESULT;
  // XML 응답에서 정상 처리 여부를 확인합니다.
  const xmlCode = responseText.match(/<CODE>(.*?)<\/CODE>/);
  // JSON 형식에서 정상 처리 메시지를 찾아 안내합니다.
  if (jsonResult && jsonResult.CODE && jsonResult.CODE !== 'INFO-000') throw new Error(jsonResult.MESSAGE || 'API 요청을 처리하지 못했습니다.');
  // XML 형식에서 정상 처리 메시지를 찾아 안내합니다.
  if (xmlCode && xmlCode[1] !== 'INFO-000') {
    // XML 오류 메시지가 있으면 원인 설명에 사용합니다.
    const xmlMessage = responseText.match(/<MESSAGE>(.*?)<\/MESSAGE>/);
    // XML 오류를 화면에 보낼 수 있는 오류로 바꿉니다.
    throw new Error(xmlMessage ? xmlMessage[1] : 'API 요청을 처리하지 못했습니다.');
  }
  // JSON에서 관광지 배열이 확인되면 반환합니다.
  if (Array.isArray(jsonRows)) return jsonRows;
  // JSON 단순 배열 응답도 지원합니다.
  if (Array.isArray(apiResponse)) return apiResponse;
  // XML 응답의 각 row 태그 안에서 관광지 필드를 읽습니다.
  const xmlRows = Array.from(responseText.matchAll(/<row>([\s\S]*?)<\/row>/g), (match) => {
    // 한 관광지 정보 내부의 모든 태그 값을 객체로 변환합니다.
    return Array.from(match[1].matchAll(/<([A-Z0-9_]+)>([\s\S]*?)<\/\1>/g)).reduce((place, field) => {
      // XML 필드 값의 공백과 특수문자를 정리해 저장합니다.
      place[field[1]] = field[2].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
      // 다음 XML 필드도 같은 관광지 객체에 계속 추가합니다.
      return place;
    }, {});
  });
  // 목록이 비어 있으면 데이터 대신 명확한 오류를 반환합니다.
  if (!xmlRows.length) throw new Error('응답에서 관광지 목록을 찾지 못했습니다. API 키와 응답 형식을 확인해 주세요.');
  // 정상적으로 읽은 XML 관광지 목록을 반환합니다.
  return xmlRows;
}
// 현재 선택된 검색 조건에 따라 관광지를 찾고 화면을 다시 그립니다.
function getFilteredPlaces() {
  // 검색어를 공백 제거와 소문자 변환으로 정리합니다.
  const searchTerm = pageElements.searchInput.value.trim().toLocaleLowerCase('ko');
  // 사용자가 선택한 시군 값을 읽습니다.
  const selectedCity = pageElements.cityFilter.value;
  // 사용자가 선택한 관광지 종류를 읽습니다.
  const selectedType = pageElements.typeFilter.value;
  // 검색어, 시군, 종류에 맞는 관광지만 골라냅니다.
  const matchingPlaces = appState.places.filter((place) => {
    // 검색어를 관광지 이름, 지역, 주소에서 찾습니다.
    const matchesText = [place.name, place.city, place.lotAddress, place.roadAddress].join(' ').toLocaleLowerCase('ko').includes(searchTerm);
    // 지역 필터가 비어 있거나 같은 시군인지 확인합니다.
    const matchesCity = !selectedCity || place.city === selectedCity;
    // 종류 필터가 비어 있거나 같은 종류인지 확인합니다.
    const matchesType = !selectedType || place.type === selectedType;
    // 세 조건을 모두 만족하는 관광지만 결과에 포함합니다.
    return matchesText && matchesCity && matchesType;
  });
  // 선택한 기준에 따라 검색 결과의 순서를 정합니다.
  return matchingPlaces.sort((firstPlace, secondPlace) => {
    // 면적이 큰 순으로 정렬합니다.
    if (pageElements.sortFilter.value === 'area') return secondPlace.area - firstPlace.area;
    // 시군 이름과 관광지 이름 순으로 정렬합니다.
    if (pageElements.sortFilter.value === 'city') return firstPlace.city.localeCompare(secondPlace.city, 'ko') || firstPlace.name.localeCompare(secondPlace.name, 'ko');
    // 기본 정렬은 관광지 이름순으로 처리합니다.
    return firstPlace.name.localeCompare(secondPlace.name, 'ko');
  });
}
// 관광지 목록을 사용자가 선택할 수 있는 카드로 그립니다.
function renderPlaceCards(places) {
  // 기존 카드 목록을 비워 중복 표시를 방지합니다.
  pageElements.placeList.replaceChildren();
  // 관광지가 없으면 안내 메시지를 보여줍니다.
  pageElements.emptyState.hidden = places.length > 0;
  // 결과 건수와 상단 통계를 현재 검색 결과에 맞게 갱신합니다.
  pageElements.visibleCount.textContent = String(places.length);
  // 카드 목록 옆의 결과 건수를 두 자리 숫자로 표시합니다.
  pageElements.resultCount.textContent = `${String(places.length).padStart(2, '0')} places`;
  // 현재 결과의 각 관광지 카드 요소를 만듭니다.
  places.forEach((place) => {
    // 사용자 입력이나 API 값을 안전하게 문자열로 표시하기 위해 텍스트 요소를 만듭니다.
    const card = document.createElement('button');
    // 카드를 버튼으로 만들고 선택 상태를 접근성 속성으로 전달합니다.
    card.type = 'button';
    // 카드의 기본 스타일과 선택된 상태 클래스를 지정합니다.
    card.className = `place-card${place === appState.selectedPlace ? ' is-selected' : ''}`;
    // 스크린 리더가 선택 상태를 확인할 수 있도록 지정합니다.
    card.setAttribute('aria-pressed', String(place === appState.selectedPlace));
    // 관광지 이름과 유형을 담을 상단 행을 만듭니다.
    const cardTop = document.createElement('div');
    // 상단 행에 스타일 클래스를 지정합니다.
    cardTop.className = 'place-card-top';
    // 관광지 이름을 안전하게 출력할 제목 요소를 만듭니다.
    const name = document.createElement('h4');
    // 제목에 카드 이름 스타일을 지정합니다.
    name.className = 'place-name';
    // 관광지 이름은 HTML이 아닌 텍스트로 삽입합니다.
    name.textContent = place.name;
    // 관광지 종류를 표시할 작은 태그를 만듭니다.
    const type = document.createElement('span');
    // 유형 태그에 스타일 클래스를 지정합니다.
    type.className = 'place-type';
    // 관광지 종류를 안전한 텍스트로 넣습니다.
    type.textContent = place.type;
    // 카드 상단에 이름과 종류를 배치합니다.
    cardTop.append(name, type);
    // 가장 정확한 주소를 선택해 표시합니다.
    const address = document.createElement('p');
    // 주소 요소에 카드 주소 스타일을 지정합니다.
    address.className = 'place-address';
    // 도로명 주소가 있으면 먼저 사용하고 없으면 지번 주소를 표시합니다.
    address.textContent = place.roadAddress || place.lotAddress || '주소 정보 없음';
    // 면적과 시군 정보를 담을 하단 행을 만듭니다.
    const cardMeta = document.createElement('div');
    // 하단 행에 스타일 클래스를 지정합니다.
    cardMeta.className = 'place-meta';
    // 시군 이름을 담을 요소를 만듭니다.
    const city = document.createElement('span');
    // 시군 위치 아이콘 스타일을 지정합니다.
    city.className = 'place-city';
    // 시군 이름을 안전한 텍스트로 출력합니다.
    city.textContent = place.city;
    // 면적 정보를 담을 요소를 만듭니다.
    const area = document.createElement('span');
    // 면적 값을 한국식 숫자 단위로 표시합니다.
    area.textContent = `지정 면적 ${place.area ? `${place.area.toLocaleString('ko-KR')}㎡` : '정보 없음'}`;
    // 카드 하단에 지역과 면적을 배치합니다.
    cardMeta.append(city, area);
    // 카드에 위쪽, 주소, 아래쪽 행을 순서대로 넣습니다.
    card.append(cardTop, address, cardMeta);
    // 카드를 누르면 해당 관광지 위치를 지도에 표시합니다.
    card.addEventListener('click', () => selectPlace(place));
    // 완성한 카드를 검색 결과에 추가합니다.
    pageElements.placeList.append(card);
  });
}
// 관광지 위치와 상세 주소를 지도 영역에 표시합니다.
function selectPlace(place) {
  // 선택한 장소를 앱 상태에 기록합니다.
  appState.selectedPlace = place;
  // 지도 제목에 관광지 이름과 종류를 표시합니다.
  pageElements.mapPlaceName.textContent = `${place.name} ${place.type}`;
  // 지도 주소에 도로명 주소를 우선 표시합니다.
  pageElements.mapAddress.textContent = place.roadAddress || place.lotAddress || '주소 정보가 없습니다.';
  // 유효한 위경도가 있는지 확인합니다.
  if (place.latitude && place.longitude) {
    // Google 지도 임베드가 선택된 위치로 이동하도록 주소를 설정합니다.
    pageElements.locationMap.src = `https://maps.google.com/maps?q=${encodeURIComponent(`${place.latitude},${place.longitude}`)}&z=13&output=embed`;
    // 새 창 지도 링크도 현재 장소 좌표를 가리키도록 설정합니다.
    pageElements.openMapLink.href = `https://maps.google.com/?q=${encodeURIComponent(`${place.latitude},${place.longitude}`)}`;
  } else {
    // 좌표가 없으면 주소 검색으로 외부 지도 링크를 대체합니다.
    const placeAddress = place.roadAddress || place.lotAddress || `${place.city} ${place.name}`;
    // 좌표가 없을 때도 외부 지도에서 장소를 검색할 수 있게 합니다.
    pageElements.openMapLink.href = `https://maps.google.com/?q=${encodeURIComponent(placeAddress)}`;
    // 지도 임베드에는 위치를 찾지 못했다는 검색 결과를 표시합니다.
    pageElements.locationMap.src = `https://maps.google.com/maps?q=${encodeURIComponent(placeAddress)}&z=13&output=embed`;
  }
  // 선택한 카드가 반영되도록 현재 검색 결과를 다시 그립니다.
  renderPlaceCards(getFilteredPlaces());
}
// API 응답에서 확인한 시군 이름으로 지역 필터를 채웁니다.
function populateCityFilter(places) {
  // 현재 관광지 목록에서 중복되지 않는 시군 이름을 구합니다.
  const cities = Array.from(new Set(places.map((place) => place.city))).sort((firstCity, secondCity) => firstCity.localeCompare(secondCity, 'ko'));
  // 기존 선택값을 잠시 보관해 데이터 갱신 뒤에도 유지합니다.
  const previousCity = pageElements.cityFilter.value;
  // 기존 시군 옵션을 제거하고 기본 선택 항목을 다시 만듭니다.
  pageElements.cityFilter.replaceChildren(new Option('전체 지역', ''));
  // 각 시군 이름을 선택 옵션으로 추가합니다.
  cities.forEach((cityName) => pageElements.cityFilter.add(new Option(cityName, cityName)));
  // 이전 지역이 새 목록에도 있으면 선택 상태를 복원합니다.
  pageElements.cityFilter.value = cities.includes(previousCity) ? previousCity : '';
}
// 키를 사용해 경기도 관광지 Open API에서 데이터를 요청합니다.
async function loadLiveTouristPlaces(apiKey) {
  // API 키와 JSON 응답 형식을 URL에 안전하게 설정합니다.
  const apiUrl = new URL(TOURIST_API_URL);
  // 발급받은 API 키를 요청 파라미터에 추가합니다.
  apiUrl.searchParams.set('KEY', apiKey);
  // 경기도 Open API가 JSON 형식으로 응답하도록 요청합니다.
  apiUrl.searchParams.set('Type', 'json');
  // 첫 번째 페이지를 요청합니다.
  apiUrl.searchParams.set('pIndex', '1');
  // API에서 가능한 만큼 넉넉히 관광지 데이터를 요청합니다.
  apiUrl.searchParams.set('pSize', '100');
  // 브라우저에서 API 요청을 보내고 응답을 기다립니다.
  const response = await fetch(apiUrl.toString(), { headers: { Accept: 'application/json, application/xml, text/xml' } });
  // API가 HTTP 오류를 반환하면 원인을 명확히 알립니다.
  if (!response.ok) throw new Error(`Open API 요청에 실패했습니다. (HTTP ${response.status})`);
  // XML 응답도 처리할 수 있도록 원문을 먼저 읽습니다.
  const responseText = await response.text();
  // JSON 응답이면 객체로 변환하고 XML이면 빈 객체로 둡니다.
  let apiResponse = {};
  // 응답 첫 문자가 여는 중괄호일 때만 JSON 분석을 시도합니다.
  if (responseText.trim().startsWith('{') || responseText.trim().startsWith('[')) {
    // 잘못된 JSON 응답은 원인을 그대로 사용자에게 알립니다.
    try {
      // JSON 원문을 파싱합니다.
      apiResponse = JSON.parse(responseText);
    } catch (error) {
      // 파싱 실패를 명확한 사용자 안내로 변환합니다.
      throw new Error(`API JSON 응답을 읽지 못했습니다: ${error.message}`);
    }
  }
  // JSON이나 XML 응답에서 관광지 목록을 찾아 반환합니다.
  return { places: extractPlaces(apiResponse, responseText), responseText, apiResponse };
}
// API 요청 상태를 안내하고 서버에서 받은 데이터를 화면에 반영합니다.
async function connectToTouristApi(event) {
  // 양식 제출에 따른 페이지 새로고침을 막습니다.
  event.preventDefault();
  // config.js에 설정된 API 키의 앞뒤 공백을 제거합니다.
  const apiKey = window.APP_CONFIG.apiKey.trim();
  // 키가 설정되지 않았으면 config.js 수정 방법을 안내합니다.
  if (!apiKey) {
    // 키 설정 파일과 예시 데이터 사용 가능 여부를 안내합니다.
    showStatus('config.js에 경기도 Open API 키를 설정해 주세요. 현재는 제공된 예시 데이터로 둘러볼 수 있습니다.', true);
    // 유효하지 않은 키로는 요청을 진행하지 않습니다.
    return;
  }
  // 요청 중 버튼을 잠그고 진행 상황을 표시합니다.
  const submitButton = pageElements.apiForm.querySelector('button[type="submit"]');
  // 요청이 끝날 때까지 중복 제출을 막습니다.
  submitButton.disabled = true;
  // 사용자가 현재 데이터 요청이 진행 중임을 알 수 있게 합니다.
  showStatus('경기도 Open API에서 관광지 정보를 불러오고 있습니다.');
  // 네트워크 실패가 숨겨지지 않도록 요청 결과를 명시적으로 처리합니다.
  try {
    // 입력한 키로 API 데이터를 불러옵니다.
    const apiData = await loadLiveTouristPlaces(apiKey);
    // 서버 응답에서 총 등록 건수를 찾아봅니다.
    const totalMatch = apiData.responseText.match(/<list_total_count>(\d+)<\/list_total_count>/);
    // JSON 응답에서 총 등록 건수를 찾아봅니다.
    const jsonHead = apiData.apiResponse && apiData.apiResponse.TouristResort && apiData.apiResponse.TouristResort[0] && apiData.apiResponse.TouristResort[0].head;
    // JSON 응답 헤더의 건수를 찾아봅니다.
    const jsonTotal = jsonHead && (jsonHead[0] && jsonHead[0].list_total_count || jsonHead[1] && jsonHead[1].list_total_count);
    // 응답한 관광지 정보를 공통 데이터 형식으로 변환합니다.
    const livePlaces = apiData.places.map(normalizePlace);
    // API 데이터가 비어 있으면 오류를 표시해 예시 데이터로 조용히 대체하지 않습니다.
    if (!livePlaces.length) throw new Error('API에서 관광지 정보를 받지 못했습니다. 키의 권한과 API 응답을 확인해 주세요.');
    // 예시 데이터를 실제 API 관광지 목록으로 교체합니다.
    appState.places = livePlaces;
    // 실제 API 데이터가 활성화되었음을 표시합니다.
    appState.isLiveData = true;
    // 첫 번째 데이터 항목을 기본 선택 장소로 설정합니다.
    appState.selectedPlace = livePlaces[0];
    // API 응답에서 받은 시군 목록으로 필터를 다시 구성합니다.
    populateCityFilter(livePlaces);
    // 전체 건수가 있으면 사용하고 없으면 현재 받은 개수를 표시합니다.
    pageElements.totalCount.textContent = String(totalMatch ? totalMatch[1] : jsonTotal || livePlaces.length);
    // 데이터 출처 안내를 실제 API 사용 상태로 갱신합니다.
    pageElements.dataSourceNote.textContent = `실시간 Open API 데이터 ${livePlaces.length}건 연결됨 · 경기도 관광지 현황`;
    // 목록 안내 문구를 최신 API 기준으로 변경합니다.
    pageElements.resultsSubtitle.textContent = '경기도 관광지 현황 Open API';
    // 데이터를 갱신한 결과 목록을 표시합니다.
    renderPlaceCards(getFilteredPlaces());
    // 첫 번째 관광지 좌표로 지도와 주소를 갱신합니다.
    selectPlace(livePlaces[0]);
    // 성공 상태를 사용자에게 알립니다.
    showStatus(`실시간 데이터 ${livePlaces.length}건을 불러왔습니다. API 키는 저장되지 않습니다.`);
  } catch (error) {
    // 요청 오류를 숨기지 않고 화면에 설명합니다.
    showStatus(`${error.message} 브라우저에서 직접 실행 중이라면 로컬 웹 서버로 열어 주세요.`, true);
  } finally {
    // 성공 또는 실패에 관계없이 제출 버튼을 다시 활성화합니다.
    submitButton.disabled = false;
  }
}
// API 연결 또는 검색 결과에 대한 상태 안내를 표시합니다.
function showStatus(message, isError) {
  // 안내 문장을 텍스트로 표시해 외부 문자열이 코드로 실행되지 않게 합니다.
  pageElements.statusMessage.textContent = message;
  // 오류 여부에 따라 알맞은 색상 클래스를 설정합니다.
  pageElements.statusMessage.classList.toggle('is-error', Boolean(isError));
}
// 현재 검색어와 필터에 맞는 관광지 목록을 화면에 반영합니다.
function updatePlaceList() {
  // 조건에 일치하는 목록을 계산해 카드 형태로 그립니다.
  renderPlaceCards(getFilteredPlaces());
}
// API 응답 전체에서 확인되는 데이터 건수를 찾아 표시합니다.
function initializePage() {
  // 예시 데이터의 시군 이름을 지역 필터에 넣습니다.
  populateCityFilter(appState.places);
  // 제공된 예시 관광지 다섯 건을 화면에 처음 표시합니다.
  updatePlaceList();
  // 기본 선택 장소의 좌표와 주소를 지도에 표시합니다.
  selectPlace(appState.selectedPlace);
}
// 검색어가 바뀌면 즉시 결과를 다시 계산합니다.
pageElements.searchInput.addEventListener('input', updatePlaceList);
// 시군 선택이 바뀌면 결과를 다시 계산합니다.
pageElements.cityFilter.addEventListener('change', updatePlaceList);
// 관광지 종류 선택이 바뀌면 결과를 다시 계산합니다.
pageElements.typeFilter.addEventListener('change', updatePlaceList);
// 정렬 기준이 바뀌면 결과를 다시 계산합니다.
pageElements.sortFilter.addEventListener('change', updatePlaceList);
// API 키 입력 양식을 제출하면 실시간 데이터 연결을 시작합니다.
pageElements.apiForm.addEventListener('submit', connectToTouristApi);
// Command/Ctrl+K 검색 단축키로 검색 입력에 포커스합니다.
document.addEventListener('keydown', (event) => {
  // 입력 필드에서 사용하는 단축키는 가로채지 않습니다.
  if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
  // 브라우저의 기본 검색 동작 대신 사이트 검색을 실행합니다.
  event.preventDefault();
  // 키보드 사용자가 바로 검색어를 입력할 수 있게 합니다.
  pageElements.searchInput.focus();
});
// 초기 화면을 예시 관광지 목록으로 그립니다.
initializePage();
