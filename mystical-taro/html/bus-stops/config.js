// 브라우저에서 사용하는 경기버스 API 설정을 한곳에 모읍니다.
window.BUS_API_CONFIG = Object.freeze({
  // 공공데이터포털에서 발급한 일반 인증키입니다.
  apiKey: "cf0aac0f4a140d89499bd85adb097682d1bca3b2b5edc225f46e523728260ca1",
  // 정류소 조회 API에서 발급받은 일반 인증키입니다.
  stationSearchApiKey: "cf0aac0f4a140d89499bd85adb097682d1bca3b2b5edc225f46e523728260ca1",
  // 경기도 버스 도착정보 API의 기본 주소입니다.
  arrivalEndpoint: "https://apis.data.go.kr/6410000/busarrivalservice/v2",
  // 정류소 이름 검색 API의 기본 주소입니다.
  stationSearchEndpoint: "https://apis.data.go.kr/6410000/busstationservice/v2",
  // 버스 도착 목록을 제공하는 API 메서드 이름입니다.
  arrivalMethod: "getBusArrivalListv2",
  // v2 정류소 이름 검색 API 메서드 이름입니다.
  stationSearchMethod: "getBusStationListv2"
});
