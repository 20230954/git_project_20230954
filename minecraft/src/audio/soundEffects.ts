// [NEW] Web Audio API만으로 블록 효과음과 발소리를 합성한다.
import { BlockId } from '../engine/constants'; // [NEW] 블록 종류에 맞는 소리 재질을 선택한다.

// [NEW] 소리의 파형과 재질별 배음을 한 프로필에 모은다.
type MaterialSoundName = 'grass' | 'dirt' | 'stone' | 'sand' | 'wood' | 'glass' | 'water' | 'snow'; // [NEW] 재질 프로필 키를 허용된 이름으로 제한한다.
interface MaterialSoundProfile { // [NEW] 픽셀 블록마다 합성 음색과 필터를 지정한다.
  readonly waveform: OscillatorType; // [NEW] 기본 음의 파형을 정한다.
  readonly baseFrequency: number; // [NEW] 재질을 구분할 기준 음높이다.
  readonly filterFrequency: number; // [NEW] 잡음층의 거친 정도를 조절한다.
  readonly noiseLevel: number; // [NEW] 잡음층의 상대 음량이다.
} // [NEW] 재질 소리 프로필 타입을 끝낸다.

// [NEW] 파괴·설치·발걸음별 길이와 음량 변화를 고정한다.
interface SoundActionProfile { // [NEW] 음의 종료 높이와 재생 envelope를 정의한다.
  readonly duration: number; // [NEW] 효과음의 길이를 초 단위로 정한다.
  readonly endFrequencyMultiplier: number; // [NEW] 시작 음높이에 곱할 종료 비율이다.
  readonly volume: number; // [NEW] 기본 발진기의 최대 음량이다.
  readonly noiseMultiplier: number; // [NEW] 재질 잡음층의 음량 배율이다.
} // [NEW] 소리 동작 프로필 타입을 끝낸다.

// [NEW] 잔디·흙·돌·모래·나무·유리와 물의 고유한 음색을 정의한다.
const MATERIAL_PROFILES: Readonly<Record<MaterialSoundName, MaterialSoundProfile>> = { // [NEW] 각 재질의 효과음 합성 파라미터를 보관한다.
  grass: { waveform: 'triangle', baseFrequency: 210, filterFrequency: 900, noiseLevel: 0.18 }, // [NEW] 풀은 둥글고 짧은 바스락 소리로 표현한다.
  dirt: { waveform: 'triangle', baseFrequency: 145, filterFrequency: 620, noiseLevel: 0.28 }, // [NEW] 흙은 낮고 부드러운 덩어리 소리로 표현한다.
  stone: { waveform: 'square', baseFrequency: 115, filterFrequency: 1250, noiseLevel: 0.2 }, // [NEW] 돌은 낮고 단단한 딱 소리로 표현한다.
  sand: { waveform: 'triangle', baseFrequency: 265, filterFrequency: 1550, noiseLevel: 0.32 }, // [NEW] 모래는 높은 입자성 사각거림으로 표현한다.
  wood: { waveform: 'sawtooth', baseFrequency: 175, filterFrequency: 780, noiseLevel: 0.16 }, // [NEW] 나무는 마른 나뭇결 타격음으로 표현한다.
  glass: { waveform: 'sine', baseFrequency: 680, filterFrequency: 2400, noiseLevel: 0.035 }, // [NEW] 유리는 맑은 고음과 약한 반짝임으로 표현한다.
  water: { waveform: 'sine', baseFrequency: 340, filterFrequency: 1300, noiseLevel: 0.08 }, // [NEW] 물은 유리와 구분되는 부드러운 물방울 음으로 표현한다.
  snow: { waveform: 'sine', baseFrequency: 440, filterFrequency: 1800, noiseLevel: 0.06 }, // [NEW] 눈은 부드럽고 가벼운 파삭 소리로 표현한다.
}; // [NEW] 재질 소리 프로필 구성을 끝낸다.

// [NEW] 블록 작업 종류별 재생 envelope 설정을 고정한다.
const ACTION_PROFILES: Readonly<Record<'break' | 'place' | 'step', SoundActionProfile>> = { // [NEW] 각 이벤트마다 재질 음을 다르게 변형한다.
  break: { duration: 0.19, endFrequencyMultiplier: 0.48, volume: 0.16, noiseMultiplier: 1 }, // [NEW] 파괴는 짧고 아래로 떨어지는 타격음이다.
  place: { duration: 0.13, endFrequencyMultiplier: 1.38, volume: 0.12, noiseMultiplier: 0.58 }, // [NEW] 설치는 가볍게 올라가는 놓기 소리다.
  step: { duration: 0.085, endFrequencyMultiplier: 0.72, volume: 0.07, noiseMultiplier: 0.38 }, // [NEW] 발소리는 낮고 짧은 둔탁한 소리다.
}; // [NEW] 작업별 envelope 구성을 끝낸다.

// [NEW] 블록 ID를 듣기 쉬운 재질 음색으로 변환한다.
function getMaterialProfile(blockId: BlockId): MaterialSoundProfile { // [NEW] 여섯 핵심 재질과 물·잎·기반암을 구분한다.
  let material: MaterialSoundName | null = null; // [NEW] 블록별 프로필 이름을 저장한다.
  switch (blockId) { // [NEW] 모든 블록을 명시적인 재질에 연결한다.
    case BlockId.Grass: // [NEW] 풀은 잔디 재질 소리를 사용한다.
    case BlockId.Leaves: // [NEW] 잎사귀는 풀과 비슷한 부드러운 소리를 사용한다.
    case BlockId.Cactus: // [NEW] 선인장은 건조한 식물 계열 소리를 사용한다.
      material = 'grass'; // [NEW] 풀 계열 음색을 선택한다.
      break; // [NEW] 풀 계열 분기를 마친다.
    case BlockId.Dirt: // [NEW] 흙은 흙 재질 소리를 사용한다.
      material = 'dirt'; // [NEW] 흙 음색을 선택한다.
      break; // [NEW] 흙 분기를 마친다.
    case BlockId.Stone: // [NEW] 돌은 돌 재질 소리를 사용한다.
    case BlockId.Bedrock: // [NEW] 기반암은 돌 계열의 단단한 소리를 사용한다.
    case BlockId.CoalOre: // [NEW] 석탄 광석은 돌 계열 소리를 사용한다.
    case BlockId.IronOre: // [NEW] 철 광석은 돌 계열 소리를 사용한다.
    case BlockId.DiamondOre: // [NEW] 다이아몬드 광석은 돌 계열 소리를 사용한다.
      material = 'stone'; // [NEW] 돌 계열 음색을 선택한다.
      break; // [NEW] 돌 계열 분기를 마친다.
    case BlockId.Sand: // [NEW] 모래는 모래 재질 소리를 사용한다.
      material = 'sand'; // [NEW] 모래 음색을 선택한다.
      break; // [NEW] 모래 분기를 마친다.
    case BlockId.Wood: // [NEW] 원목은 나무 재질 소리를 사용한다.
    case BlockId.Planks: // [NEW] 판자는 원목과 같은 나무 재질 소리를 사용한다. // [NEW]
      material = 'wood'; // [NEW] 나무 음색을 선택한다.
      break; // [NEW] 나무 분기를 마친다.
    case BlockId.Glass: // [NEW] 유리는 맑은 유리 재질 소리를 사용한다.
      material = 'glass'; // [NEW] 유리 음색을 선택한다.
      break; // [NEW] 유리 분기를 마친다.
    case BlockId.Water: // [NEW] 물은 전용 물방울 음색을 사용한다.
      material = 'water'; // [NEW] 물 음색을 선택한다.
      break; // [NEW] 물 분기를 마친다.
    case BlockId.Snow: // [NEW] 눈은 전용 부드러운 발소리·효과음을 사용한다.
      material = 'snow'; // [NEW] 눈 음색을 선택한다.
      break; // [NEW] 눈 분기를 마친다.
    case BlockId.Air: // [NEW] 공기는 소리가 날 수 없는 잘못된 입력이다.
      throw new RangeError('공기 블록에는 재질 효과음을 재생할 수 없습니다.'); // [NEW] 잘못된 효과음 요청을 명확히 알린다.
    default: // [NEW] 컴파일 시점 밖의 임의 숫자 ID도 검증한다.
      throw new RangeError(`효과음이 정의되지 않은 블록 ID입니다: ${blockId}`); // [NEW] 잘못된 블록 ID를 무음 처리하지 않는다.
  } // [NEW] 블록 재질 분기를 끝낸다.
  if (!material) { // [NEW] 유효 블록이 어떤 재질에도 매핑되지 않았는지 확인한다.
    throw new Error(`블록 효과음 재질을 결정하지 못했습니다: ${blockId}`); // [NEW] 누락된 재질 매핑을 명확히 알린다.
  } // [NEW] 재질 선택 검사를 끝낸다.
  const profile = MATERIAL_PROFILES[material]; // [NEW] 선택한 이름의 음색 설정을 가져온다.
  if (!profile) { // [NEW] 프로필 테이블과 열거형이 불일치하는지 검사한다.
    throw new Error(`블록 효과음 프로필을 찾을 수 없습니다: ${material}`); // [NEW] 누락된 재질 설정을 숨기지 않는다.
  } // [NEW] 프로필 검사를 끝낸다.
  return profile; // [NEW] 유효한 재질 프로필을 돌려준다.
} // [NEW] 재질 프로필 조회를 끝낸다.

// [NEW] 게임 상호작용 안에서 오디오 컨텍스트를 열고 효과음을 재사용한다.
export class SoundEffects { // [NEW] 블록 소리 합성과 오디오 리소스 수명을 캡슐화한다.
  private context: AudioContext | null = null; // [NEW] 사용자 제스처에서 생성한 브라우저 오디오 컨텍스트다.
  private masterGain: GainNode | null = null; // [NEW] 모든 합성 효과음의 공통 음량 노드다.
  private noiseBuffer: AudioBuffer | null = null; // [NEW] 반복 재사용할 합성 잡음 파형이다.

  // [NEW] 첫 캔버스 입력에서 오디오 재생 권한을 브라우저에 알린다.
  unlock(): void { // [NEW] 자동재생 정책에 막히지 않도록 사용자 제스처와 연결한다.
    const context = this.getContext(); // [NEW] 필요한 오디오 노드를 최초 한 번 생성한다.
    if (context.state === 'suspended') { // [NEW] 아직 재생 허가가 활성화되지 않았는지 확인한다.
      void context.resume().catch((error: unknown) => console.error('게임 오디오를 시작하지 못했습니다.', error)); // [NEW] 브라우저 거부를 콘솔에 명시한다.
    } // [NEW] 오디오 잠금 해제를 끝낸다.
  } // [NEW] 오디오 활성화를 끝낸다.

  // [NEW] 블록 파괴에 재질별 합성음을 재생한다.
  playBreak(blockId: BlockId): void { // [NEW] 파괴 이벤트에서 현재 블록의 재질을 사용한다.
    this.play(blockId, 'break'); // [NEW] 파괴용 envelope로 소리를 합성한다.
  } // [NEW] 파괴 소리 재생을 끝낸다.

  // [NEW] 블록 설치에 재질별 합성음을 재생한다.
  playPlace(blockId: BlockId): void { // [NEW] 설치되는 블록의 재질을 사용한다.
    this.play(blockId, 'place'); // [NEW] 설치용 envelope로 소리를 합성한다.
  } // [NEW] 설치 소리 재생을 끝낸다.

  // [NEW] 걷는 위치의 블록 재질에 맞춰 발소리를 재생한다.
  playFootstep(blockId: BlockId): void { // [NEW] 플레이어가 실제 발판 위를 이동할 때 호출한다.
    this.play(blockId, 'step'); // [NEW] 발소리용 짧은 envelope로 소리를 합성한다.
  } // [NEW] 발소리 재생을 끝낸다.

  // [NEW] 페이지를 떠날 때 Web Audio 리소스를 정리한다.
  dispose(): void { // [NEW] 오디오 컨텍스트와 보관 중인 참조를 닫는다.
    if (this.context && this.context.state !== 'closed') { // [NEW] 이미 닫힌 컨텍스트에 중복 종료를 요청하지 않는다.
      void this.context.close().catch((error: unknown) => console.error('게임 오디오를 종료하지 못했습니다.', error)); // [NEW] 종료 실패를 명시적으로 기록한다.
    } // [NEW] 오디오 컨텍스트 종료를 끝낸다.
    this.context = null; // [NEW] 컨텍스트 참조를 해제한다.
    this.masterGain = null; // [NEW] 공통 음량 노드 참조를 해제한다.
    this.noiseBuffer = null; // [NEW] 잡음 파형 참조를 해제한다.
  } // [NEW] 오디오 정리를 끝낸다.

  // [NEW] 컨텍스트·마스터 음량·잡음 버퍼를 필요할 때 한 번 생성한다.
  private getContext(): AudioContext { // [NEW] 첫 사용자 입력 이후에만 오디오 그래프를 만든다.
    if (this.context && this.masterGain && this.noiseBuffer) { // [NEW] 이미 초기화된 노드를 재사용한다.
      return this.context; // [NEW] 기존 오디오 컨텍스트를 반환한다.
    } // [NEW] 최초 초기화 여부를 확인한다.
    if (typeof AudioContext === 'undefined') { // [NEW] 브라우저가 Web Audio API를 제공하는지 검사한다.
      throw new Error('이 브라우저에서는 Web Audio API를 사용할 수 없습니다.'); // [NEW] 미지원 환경을 명확히 알린다.
    } // [NEW] Web Audio 지원 검사를 끝낸다.
    const context = new AudioContext(); // [NEW] 사용자 입력 중 오디오 컨텍스트를 생성한다.
    const masterGain = context.createGain(); // [NEW] 합성 음량을 조절할 마스터 노드를 만든다.
    masterGain.gain.value = 0.32; // [NEW] 효과음이 월드 소리처럼 과하게 크지 않게 제한한다.
    masterGain.connect(context.destination); // [NEW] 마스터 출력을 브라우저 오디오 장치에 연결한다.
    const sampleCount = context.sampleRate; // [NEW] 1초 길이의 반복 잡음 파형 샘플 수다.
    const noiseBuffer = context.createBuffer(1, sampleCount, context.sampleRate); // [NEW] 잡음 파형을 한 번 만들어 재사용한다.
    const samples = noiseBuffer.getChannelData(0); // [NEW] 잡음 샘플 배열을 가져온다.
    for (let index = 0; index < samples.length; index += 1) { // [NEW] 짧은 합성 잡음 파형을 채운다.
      samples[index] = Math.random() * 2 - 1; // [NEW] 필터링할 백색 잡음을 생성한다.
    } // [NEW] 잡음 샘플 생성을 끝낸다.
    this.context = context; // [NEW] 재사용할 컨텍스트를 저장한다.
    this.masterGain = masterGain; // [NEW] 마스터 출력 노드를 저장한다.
    this.noiseBuffer = noiseBuffer; // [NEW] 모든 효과음에서 쓸 파형을 저장한다.
    return context; // [NEW] 준비된 컨텍스트를 반환한다.
  } // [NEW] 오디오 그래프 초기화를 끝낸다.

  // [NEW] 재질 음과 필터 잡음을 겹쳐 동작별 효과음을 만든다.
  private play(blockId: BlockId, actionName: keyof typeof ACTION_PROFILES): void { // [NEW] 매 효과음은 기존 컨텍스트와 잡음 버퍼를 공유한다.
    const context = this.getContext(); // [NEW] 사용자 입력으로 생성된 오디오 컨텍스트를 가져온다.
    const masterGain = this.masterGain; // [NEW] 재사용 마스터 노드를 지역 변수에 담는다.
    const noiseBuffer = this.noiseBuffer; // [NEW] 재사용 잡음 파형을 지역 변수에 담는다.
    if (!masterGain || !noiseBuffer) { // [NEW] 초기화 상태가 깨진 경우를 숨기지 않는다.
      throw new Error('게임 오디오 그래프가 완전히 초기화되지 않았습니다.'); // [NEW] 내부 상태 오류를 명확히 알린다.
    } // [NEW] 오디오 그래프 검사를 끝낸다.
    if (context.state === 'suspended') { // [NEW] 탭 복귀 등으로 컨텍스트가 멈춘 상태인지 확인한다.
      void context.resume().catch((error: unknown) => console.error('게임 오디오를 재개하지 못했습니다.', error)); // [NEW] 재개 실패를 콘솔에 기록한다.
    } // [NEW] 일시 중지된 오디오 재개를 끝낸다.
    const material = getMaterialProfile(blockId); // [NEW] 블록 재질의 발진기와 필터 값을 찾는다.
    const action = ACTION_PROFILES[actionName]; // [NEW] 파괴·설치·발걸음별 길이와 음량을 읽는다.
    const now = context.currentTime; // [NEW] 오디오 스케줄 기준 시각을 한 번 읽는다.
    const endTime = now + action.duration; // [NEW] 발진기와 필터의 종료 시각을 계산한다.
    const oscillator = context.createOscillator(); // [NEW] 재질 음을 생성할 발진기를 만든다.
    const toneGain = context.createGain(); // [NEW] 기본 음의 envelope 노드를 만든다.
    oscillator.type = material.waveform; // [NEW] 재질에 어울리는 파형을 선택한다.
    oscillator.frequency.setValueAtTime(material.baseFrequency, now); // [NEW] 재질 기준 음높이에서 시작한다.
    oscillator.frequency.exponentialRampToValueAtTime(material.baseFrequency * action.endFrequencyMultiplier, endTime); // [NEW] 동작에 맞춰 음높이를 부드럽게 움직인다.
    toneGain.gain.setValueAtTime(0.0001, now); // [NEW] 지직거림 없이 아주 작은 값에서 시작한다.
    toneGain.gain.exponentialRampToValueAtTime(action.volume, now + 0.008); // [NEW] 빠르게 타격 음량까지 올라간다.
    toneGain.gain.exponentialRampToValueAtTime(0.0001, endTime); // [NEW] 효과음 끝에 자연스럽게 사라진다.
    oscillator.connect(toneGain); // [NEW] 발진기를 envelope에 연결한다.
    toneGain.connect(masterGain); // [NEW] 조절된 음을 마스터 출력에 연결한다.
    oscillator.start(now); // [NEW] 기본 음을 예약된 시각에 시작한다.
    oscillator.stop(endTime + 0.01); // [NEW] envelope가 끝난 직후 발진기를 멈춘다.
    oscillator.addEventListener('ended', () => { // [NEW] 재생이 끝난 Web Audio 노드를 정리한다.
      oscillator.disconnect(); // [NEW] 발진기 연결을 해제한다.
      toneGain.disconnect(); // [NEW] 기본 음 envelope 연결을 해제한다.
    }, { once: true }); // [NEW] 종료 리스너가 한 번만 실행되게 한다.
    const noiseSource = context.createBufferSource(); // [NEW] 질감 층에 재사용 잡음 버퍼를 연결한다.
    const noiseFilter = context.createBiquadFilter(); // [NEW] 재질에 맞춰 잡음의 밝기를 제한한다.
    const noiseGain = context.createGain(); // [NEW] 거친 질감의 음량 envelope를 만든다.
    noiseSource.buffer = noiseBuffer; // [NEW] 새 샘플을 생성하지 않고 공통 버퍼를 사용한다.
    noiseFilter.type = 'lowpass'; // [NEW] 날카로운 고주파를 줄여 재질감을 부드럽게 한다.
    noiseFilter.frequency.setValueAtTime(material.filterFrequency, now); // [NEW] 재질별 필터 차단 주파수를 설정한다.
    noiseGain.gain.setValueAtTime(0.0001, now); // [NEW] 잡음도 작은 값에서 시작해 클릭음을 막는다.
    noiseGain.gain.exponentialRampToValueAtTime(Math.max(0.001, material.noiseLevel * action.noiseMultiplier), now + 0.006); // [NEW] 재질의 입자감과 동작 음량을 반영한다.
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, endTime); // [NEW] 잡음층도 기본 음과 함께 감쇠한다.
    noiseSource.connect(noiseFilter); // [NEW] 잡음을 재질 필터에 연결한다.
    noiseFilter.connect(noiseGain); // [NEW] 필터링된 잡음을 음량 envelope에 연결한다.
    noiseGain.connect(masterGain); // [NEW] 질감 층을 마스터 출력에 연결한다.
    noiseSource.start(now); // [NEW] 잡음 질감 층을 같은 시각에 시작한다.
    noiseSource.stop(endTime); // [NEW] 효과음 길이에 맞춰 잡음을 멈춘다.
    noiseSource.addEventListener('ended', () => { // [NEW] 잡음 노드도 재생 종료 뒤 정리한다.
      noiseSource.disconnect(); // [NEW] 버퍼 소스 연결을 해제한다.
      noiseFilter.disconnect(); // [NEW] 필터 연결을 해제한다.
      noiseGain.disconnect(); // [NEW] 잡음 envelope 연결을 해제한다.
    }, { once: true }); // [NEW] 정리 리스너가 한 번만 실행되게 한다.
  } // [NEW] 합성 재생 함수를 끝낸다.
} // [NEW] 효과음 시스템을 끝낸다.
