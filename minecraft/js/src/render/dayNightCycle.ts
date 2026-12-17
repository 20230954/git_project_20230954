// [NEW] 시간에 따라 하늘·안개·환경광·태양광을 부드럽게 순환시킨다.
import { Color, DirectionalLight, Fog, HemisphereLight, Scene } from 'three'; // [NEW] 장면 색과 태양·환경 조명을 갱신한다.
import { DAY_CYCLE_DURATION_SECONDS, SKY_COLOR } from '../engine/constants'; // [NEW] 주야간 주기와 기본 낮 하늘색을 공유한다.

// [NEW] 0~1 범위를 넘지 않도록 색 보간 계수를 제한한다.
function clamp01(value: number): number { // [NEW] 주야간 전환에서 빛과 색이 튀지 않게 한다.
  return Math.max(0, Math.min(1, value)); // [NEW] 보간 계수를 유효 범위에 둔다.
} // [NEW] 보간 제한 함수를 끝낸다.

// [NEW] 장면 색과 조명 객체를 재사용하는 간단한 낮밤 시계다.
export class DayNightCycle { // [NEW] 시간 진행과 렌더링 조명 갱신을 캡슐화한다.
  private readonly nightColor = new Color(0x10182e); // [NEW] 밤의 짙은 남색 하늘이다.
  private readonly dayColor = new Color(SKY_COLOR); // [NEW] 기존 기본 하늘색을 낮 색으로 사용한다.
  private readonly twilightColor = new Color(0xe89569); // [NEW] 해 뜨고 질 때의 따뜻한 주황빛이다.
  private readonly sunColor = new Color(0xffffff); // [NEW] 매 프레임 태양광 색으로 갱신한다.
  private readonly whiteColor = new Color(0xffffff); // [NEW] 색상 보간에서 반복 사용할 낮 광원색이다.
  private readonly skyColor = new Color(SKY_COLOR); // [NEW] 장면과 안개가 공유할 색 버퍼다.
  private phase = 0.5; // [NEW] 월드는 한낮에 시작해 자연스럽게 저녁으로 흐른다.

  constructor(private readonly scene: Scene, private readonly fog: Fog, private readonly hemisphere: HemisphereLight, private readonly sun: DirectionalLight) { // [NEW] 기존 장면과 조명만 전달받아 갱신한다.
    this.scene.background = this.skyColor; // [NEW] 매 프레임 같은 색 객체를 수정하도록 장면에 연결한다.
    this.update(0); // [NEW] 첫 렌더부터 초기 시간대 색과 밝기를 적용한다.
  } // [NEW] 낮밤 시스템 초기화를 끝낸다.

  // [NEW] 장면을 초기 한낮에서 시작할 수 있도록 현재 시각을 제공한다.
  get timeOfDay(): number { // [NEW] 디버그나 UI가 필요할 때 0~1 위상을 읽는다.
    return this.phase; // [NEW] 하루 중 정규화된 위상을 돌려준다.
  } // [NEW] 하루 위상 조회를 끝낸다.

  // [NEW] 실제 프레임 시간만큼 시각을 진행하고 색·광량을 다시 계산한다.
  update(deltaSeconds: number): void { // [NEW] 렌더 루프에서 매 프레임 호출한다.
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) { // [NEW] 잘못된 프레임 시간이 순환 시각을 망치지 않게 검사한다.
      throw new RangeError(`하루 주기 프레임 시간이 유효하지 않습니다: ${deltaSeconds}`); // [NEW] 입력 오류를 명확히 알린다.
    } // [NEW] 낮밤 시간 검사를 끝낸다.
    this.phase = (this.phase + deltaSeconds / DAY_CYCLE_DURATION_SECONDS) % 1; // [NEW] 설정한 실시간 주기로 하루를 순환한다.
    const solarAngle = this.phase * Math.PI * 2 - Math.PI / 2; // [NEW] 0은 밤, 0.25는 해 뜰 무렵, 0.5는 한낮이 되도록 변환한다.
    const sunHeight = Math.sin(solarAngle); // [NEW] 태양 고도에 해당하는 수직 성분을 계산한다.
    const daylight = clamp01((sunHeight + 0.16) / 0.72); // [NEW] 밤과 낮 사이 밝기를 부드럽게 보간한다.
    const skyBlend = clamp01((sunHeight + 0.28) / 0.58); // [NEW] 하늘색이 밤에서 낮으로 바뀌는 비율이다.
    const horizonGlow = clamp01(1 - Math.abs(sunHeight) * 3.2); // [NEW] 해가 지평선 근처에 있을 때만 노을색을 더한다.
    this.skyColor.copy(this.nightColor).lerp(this.dayColor, skyBlend); // [NEW] 기본 하늘색을 밤과 낮 사이에서 보간한다.
    this.skyColor.lerp(this.twilightColor, horizonGlow * 0.62); // [NEW] 새벽과 저녁에 따뜻한 노을색을 섞는다.
    this.scene.background = this.skyColor; // [NEW] 장면 배경에 갱신된 하늘색 객체를 유지한다.
    this.fog.color.copy(this.skyColor); // [NEW] 원거리 안개를 같은 하늘색으로 맞춘다.
    this.hemisphere.intensity = 0.16 + daylight * 0.62; // [NEW] 환경광을 절제해 햇빛 방향과 블록 면 명암을 선명하게 만든다.
    this.sun.intensity = 0.08 + daylight * 2.18; // [NEW] 낮 햇빛을 강화해 지형의 고저와 그림자를 또렷하게 만든다.
    this.sunColor.set(0xff9a62).lerp(this.whiteColor, daylight); // [NEW] 지평선 태양은 따뜻하고 한낮에는 흰빛으로 바뀐다.
    this.sun.color.copy(this.sunColor); // [NEW] 방향광에 시간대별 색을 적용한다.
    this.sun.position.set(Math.cos(solarAngle) * 90, Math.max(2, sunHeight * 120), Math.sin(solarAngle) * 90); // [NEW] 태양 방향을 원형 궤도로 이동시킨다.
  } // [NEW] 주야간 프레임 갱신을 끝낸다.
} // [NEW] 낮밤 순환 클래스를 끝낸다.
