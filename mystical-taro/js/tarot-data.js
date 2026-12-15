/* ==================== TAROT DECK DATA (78장 전체: 메이저 22 + 마이너 56) ====================
 * 각 카드: id, nameKo, nameEn, arcana(major/minor), suit, imgUrl(위키미디어 공용 RWS 덱, 퍼블릭 도메인),
 * keywordsUp/keywordsRev, upright/reversed { general, love, career, wealth, advice }, tone [정방향, 역방향] (-2 ~ +2)
 */
const TAROT_DECK = [
  {
    "id": "major-0",
    "nameKo": "0. 바보 (The Fool)",
    "nameEn": "The Fool",
    "number": "0",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/9/90/RWS_Tarot_00_Fool.jpg",
    "keywordsUp": [
      "새로운 시작",
      "순수함",
      "자유",
      "모험",
      "직관"
    ],
    "keywordsRev": [
      "경솔함",
      "무모함",
      "위험한 모험",
      "주저함"
    ],
    "upright": {
      "general": "새로운 시작의 기운이 감돕니다. 두려움을 내려놓고 순수한 직관을 믿고 모험을 시작할 때입니다.",
      "love": "새로운 인연과의 설레는 만남이나 자유롭고 열린 마음의 연애가 펼쳐집니다.",
      "career": "새로운 프로젝트나 과감한 도전에 정면으로 나설 타이밍입니다. 자유로운 사고가 열쇠입니다.",
      "wealth": "새로운 투자 기회나 수입원이 생깁니다. 유연하게 탐색해 보세요.",
      "advice": "선입견 없이 마음을 열고 가벼운 발걸음으로 첫 도전을 내딛으세요."
    },
    "reversed": {
      "general": "대책 없는 경솔함이나 준비 부족으로 인한 시행착오가 우려됩니다. 신중함이 필요합니다.",
      "love": "무책임한 태도나 일시적인 충동으로 상대를 혼란스럽게 할 수 있습니다.",
      "career": "충동적인 결정이나 퇴사는 자제하고 계획을 다시 점검하세요.",
      "wealth": "무모한 지출이나 검증되지 않은 투자에 주의가 필요합니다.",
      "advice": "자유를 추구하되 최소한의 준비와 안전장치를 갖추는 신중함을 보이세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "major-1",
    "nameKo": "I. 마법사 (The Magician)",
    "nameEn": "The Magician",
    "number": "I",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/de/RWS_Tarot_01_Magician.jpg",
    "keywordsUp": [
      "창조력",
      "능숙함",
      "자신감",
      "의지력",
      "실현"
    ],
    "keywordsRev": [
      "속임수",
      "재능 묵힘",
      "자만심",
      "의욕 저하"
    ],
    "upright": {
      "general": "원하는 것을 성취할 모든 재능과 도구가 준비되어 있습니다. 자신감을 가지고 구체화하세요.",
      "love": "당신의 매력이 최고조에 달하는 시기입니다. 적극적인 대화와 표현이 인연을 이끕니다.",
      "career": "탁월한 기획력과 실행력으로 인정을 받고 주도권을 잡게 됩니다.",
      "wealth": "당신의 재능과 아이디어가 직접적인 재정적 이익으로 연결됩니다.",
      "advice": "자신의 능력을 믿고 머릿속 구상을 적극적으로 실행에 옮기세요."
    },
    "reversed": {
      "general": "능력은 있으나 자신감이 부족하거나, 의도가 불명확하여 혼란을 겪을 수 있습니다.",
      "love": "겉모습에 치중하거나 진실되지 못한 언행으로 신뢰를 잃을 수 있습니다.",
      "career": "말로만 그치고 실천이 부족할 수 있으니 실속을 챙기세요.",
      "wealth": "감언이설이나 불확실한 제안에 넘어가 손실을 보지 않도록 주의하세요.",
      "advice": "허세나 과장을 버리고 잔재주보다는 진정성 있는 태도를 보이세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-2",
    "nameKo": "II. 여사제 (The High Priestess)",
    "nameEn": "The High Priestess",
    "number": "II",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/8/88/RWS_Tarot_02_High_Priestess.jpg",
    "keywordsUp": [
      "통찰력",
      "직관",
      "비밀",
      "내면의 지혜",
      "신중함"
    ],
    "keywordsRev": [
      "감정 기복",
      "비밀 폭로",
      "비현실적",
      "폐쇄성"
    ],
    "upright": {
      "general": "외부의 소음에서 벗어나 내면의 직관과 목소리에 귀를 기울여야 하는 때입니다.",
      "love": "깊은 정신적 교감이 일어납니다. 조용히 서로를 차분하게 알아가는 시기입니다.",
      "career": "학업, 연구, 비밀 유지, 데이터 분석 등에 깊은 성과가 따릅니다.",
      "wealth": "무모한 행보보다는 상황을 관망하며 신중하게 자금을 유지하는 것이 길합니다.",
      "advice": "서두르지 말고 자신의 내면 깊은 곳에서 나오는 감정과 직관을 신뢰하세요."
    },
    "reversed": {
      "general": "내면의 균형이 깨지거나 예민함으로 인해 냉정한 판단력을 잃을 수 있습니다.",
      "love": "속마음을 꽁꽁 숨기거나 오해로 인해 관계에 벽이 생길 수 있습니다.",
      "career": "정보가 부족하거나 타인과의 소통 거부로 차질이 생길 수 있습니다.",
      "wealth": "지나치게 보수적인 태도로 좋은 기회를 놓칠 수 있습니다.",
      "advice": "혼자 고립되기보다 마음을 조금 열고 필요한 정보를 유연하게 수용하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "major-3",
    "nameKo": "III. 여황제 (The Empress)",
    "nameEn": "The Empress",
    "number": "III",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d2/RWS_Tarot_03_Empress.jpg",
    "keywordsUp": [
      "풍요",
      "결실",
      "포용력",
      "편안함",
      "번영"
    ],
    "keywordsRev": [
      "낭비",
      "지나친 집착",
      "게으름",
      "정체"
    ],
    "upright": {
      "general": "풍요로움과 행복이 찾아오는 시기입니다. 당신의 노력이 성과와 결실을 맺습니다.",
      "love": "따뜻하고 헌신적인 사랑이 결실을 맺어 더욱 깊은 연대감과 편안함을 선사합니다.",
      "career": "창의적인 프로젝트가 빛을 발하고 주변의 인정과 협력을 한몸에 받습니다.",
      "wealth": "재물운이 매우 좋으며 금전적인 만족과 따뜻한 풍요를 누립니다.",
      "advice": "주변 사람들에게 따뜻한 베풂과 포용을 보여주고 지금의 풍요를 누리세요."
    },
    "reversed": {
      "general": "지나친 과소비나 과도한 감정적 집착으로 안정이 흔들릴 수 있습니다.",
      "love": "상대방을 지나치게 구속하거나 과도한 기대감으로 부담을 줄 수 있습니다.",
      "career": "나태함이나 일의 미루기로 인해 성과가 지연될 수 있습니다.",
      "wealth": "불필요한 과소비와 사치에 주의가 필요합니다.",
      "advice": "감정적 조절과 절제를 통해 자기 자율성을 회복하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-4",
    "nameKo": "IV. 황제 (The Emperor)",
    "nameEn": "The Emperor",
    "number": "IV",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c3/RWS_Tarot_04_Emperor.jpg",
    "keywordsUp": [
      "권위",
      "리더십",
      "안정성",
      "체계",
      "책임감"
    ],
    "keywordsRev": [
      "독선",
      "권위주의",
      "통제 불능",
      "고집"
    ],
    "upright": {
      "general": "체계와 질서를 바로잡을 때입니다. 강한 리더십과 책임감으로 상황을 주도하세요.",
      "love": "든든하고 책임감 있는 신뢰의 관계를 형성합니다.",
      "career": "조직이나 사업에서 견고한 위치를 확립하고 목표를 달성해 냅니다.",
      "wealth": "체계적인 자산 관리와 규율 있는 지출로 재정이 탄탄해집니다.",
      "advice": "명확한 원칙을 세우고 흔들림 없이 과감하게 추진하세요."
    },
    "reversed": {
      "general": "고집이나 완고함으로 주변과의 마찰이 생기거나 상황이 경직될 수 있습니다.",
      "love": "지배하려 하거나 권위적인 태도로 인해 갈등이 심화됩니다.",
      "career": "독단적인 판단으로 팀워크가 깨지거나 리더십에 타격을 입을 수 있습니다.",
      "wealth": "경직된 자금 운용으로 유동성 위기가 생길 수 있습니다.",
      "advice": "타인의 의견에 귀를 기울이고 완고함보다는 유연함을 발휘하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "major-5",
    "nameKo": "V. 교황 (The Hierophant)",
    "nameEn": "The Hierophant",
    "number": "V",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/8/8d/RWS_Tarot_05_Hierophant.jpg",
    "keywordsUp": [
      "전통",
      "조언",
      "멘토",
      "신념",
      "협력"
    ],
    "keywordsRev": [
      "편협함",
      "잘못된 조언",
      "속박",
      "독단"
    ],
    "upright": {
      "general": "귀인이나 연륜 있는 멘토의 조언이 최선의 해결책이 되어 줄 것입니다.",
      "love": "주변의 축복을 받는 진중하고 예의 바른 관계가 형성됩니다.",
      "career": "규칙과 원칙을 지키고 전문가나 선배의 가르침을 수용하는 것이 유익합니다.",
      "wealth": "안정적이고 검증된 기관/방법을 통한 자산 보존이 안전합니다.",
      "advice": "혼자 고민하지 말고 경험자의 지혜와 자문을 구하세요."
    },
    "reversed": {
      "general": "고리타분한 형식을 강요받거나 잘못된 선입견으로 판단이 흐려질 수 있습니다.",
      "love": "타인의 참견이나 주변의 시선 때문에 스트레스를 받습니다.",
      "career": "비효율적인 절차나 융통성 없는 규정에 답답함을 느낍니다.",
      "wealth": "잘못된 자문이나 검증되지 않은 소문에 유의하세요.",
      "advice": "맹목적인 관습에 얽매이지 말고 독립적인 사고를 하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      1,
      -1
    ]
  },
{
    "id": "major-6",
    "nameKo": "VI. 연인 (The Lovers)",
    "nameEn": "The Lovers",
    "number": "VI",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3a/RWS_Tarot_06_Lovers.jpg",
    "keywordsUp": [
      "사랑",
      "조화",
      "현명한 선택",
      "파트너십",
      "결합"
    ],
    "keywordsRev": [
      "불화",
      "우유부단",
      "유혹",
      "선택 장애"
    ],
    "upright": {
      "general": "마음이 이끄는 중요한 선택의 순간이자 깊은 조화와 결합을 경험하게 됩니다.",
      "love": "운명 같은 애정과 끌림이 생기며 관계가 극적으로 진전됩니다.",
      "career": "최고의 파트너십을 맺거나 만족스러운 협상이 타결됩니다.",
      "wealth": "올바른 협력 관계를 통해 서로에게 이득이 되는 기회가 생깁니다.",
      "advice": "자신의 본심과 진정한 가치관에 충실한 선택을 하세요."
    },
    "reversed": {
      "general": "마음의 불일치나 유혹으로 인해 올바른 선택을 내리기 어려울 수 있습니다.",
      "love": "사소한 섭섭함이나 소통 불능으로 관계의 균열이 생길 수 있습니다.",
      "career": "동업자와의 의견 충돌이나 무책임한 결정을 유의하세요.",
      "wealth": "단기적인 유혹이나 순간의 기분에 이끌린 지출을 삼가세요.",
      "advice": "유혹에 휘둘리지 말고 관계의 신뢰를 복원하는 데 집중하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-7",
    "nameKo": "VII. 전차 (The Chariot)",
    "nameEn": "The Chariot",
    "number": "VII",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9b/RWS_Tarot_07_Chariot.jpg",
    "keywordsUp": [
      "승리",
      "돌파",
      "강한 의지",
      "전진",
      "자제력"
    ],
    "keywordsRev": [
      "통제 상실",
      "조급함",
      "좌절",
      "방향 상실"
    ],
    "upright": {
      "general": "강력한 추진력과 의지력으로 상충되는 장애물을 기어코 극복해 냅니다.",
      "love": "적극적인 주도권과 직진 행보로 원하는 사랑을 얻어냅니다.",
      "career": "경쟁을 뚫고 승진, 합격, 계약 등 확실한 성과를 취하게 됩니다.",
      "wealth": "과감하고 신속한 결정이 경제적 이익과 승리로 이어집니다.",
      "advice": "목표를 향해 두려움 없이 매진하되 통제력을 유지하세요."
    },
    "reversed": {
      "general": "너무 조급하게 서두르다 자멸하거나 제어 능력을 잃을 위험이 있습니다.",
      "love": "상대를 고려하지 않은 일방적인 밀어붙이기식 태도로 반발을 부릅니다.",
      "career": "목표 의식 없이 무리한 강행군을 하다가 번아웃이 올 수 있습니다.",
      "wealth": "무리한 확장이나 무분별한 조급한 투자는 금물입니다.",
      "advice": "속도를 잠시 줄이고 방향성을 재점검하며 정돈하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-8",
    "nameKo": "VIII. 힘 (Strength)",
    "nameEn": "Strength",
    "number": "VIII",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f5/RWS_Tarot_08_Strength.jpg",
    "keywordsUp": [
      "인내",
      "부드러운 조율",
      "용기",
      "자제력",
      "포용"
    ],
    "keywordsRev": [
      "자신감 결여",
      "자제력 상실",
      "무력감",
      "타협"
    ],
    "upright": {
      "general": "강압이 아닌 부드러운 포용과 끊임없는 인내심으로 난관을 유연하게 해결합니다.",
      "love": "서로의 다름을 차분하게 보듬어주는 성숙하고 견고한 사랑입니다.",
      "career": "갈등을 온화하게 중재하고 장기적인 인내로 값진 성과를 냅니다.",
      "wealth": "감정적인 충동을 다스리고 차분하게 지출을 제어합니다.",
      "advice": "유연하고 따뜻한 태도가 거친 강함보다 훨씬 힘이 셉니다."
    },
    "reversed": {
      "general": "스스로에 대한 믿음이 흔들리거나 상황을 감당하지 못해 무력감을 느낍니다.",
      "love": "감정이 폭발하거나 우유부단한 태도로 상대의 신뢰를 잃습니다.",
      "career": "어려움 앞에서 쉽게 무너지거나 스트레스를 견디지 못할 수 있습니다.",
      "wealth": "충동적인 쇼핑이나 절제력 상실로 자금이 샐 수 있습니다.",
      "advice": "자신의 내면의 가치를 다시 되새기며 용기를 북돋우세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-9",
    "nameKo": "IX. 은둔자 (The Hermit)",
    "nameEn": "The Hermit",
    "number": "IX",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/4/4d/RWS_Tarot_09_Hermit.jpg",
    "keywordsUp": [
      "성찰",
      "탐구",
      "조용한 침묵",
      "진리",
      "고독"
    ],
    "keywordsRev": [
      "외로움",
      "고립",
      "고집",
      "소통 거부"
    ],
    "upright": {
      "general": "소음에서 잠시 떨어져 진정한 나 자신과 지혜를 찾는 성찰의 시간입니다.",
      "love": "혼자만의 충전 시간이 필요하거나 사랑의 내면적 의미를 깊게 헤아립니다.",
      "career": "전문적인 학문, 연구, 내실 다지기에 최고의 성과가 따릅니다.",
      "wealth": "지출을 극도로 아끼고 내실을 기하는 보수적인 운용이 요구됩니다.",
      "advice": "조용히 자신을 돌아보고 내면의 등불을 밝히는 시간을 가지세요."
    },
    "reversed": {
      "general": "지나친 고립이나 고집으로 주변 사람들과의 소통이 단절될 수 있습니다.",
      "love": "마음의 문을 닫아 상대를 답답하게 하거나 외로움에 빠집니다.",
      "career": "팀워크를 외면하고 독단적으로 행동하다 손실을 볼 수 있습니다.",
      "wealth": "너무 움켜쥐려다 오히려 필요한 유동성을 잃을 수 있습니다.",
      "advice": "자신의 세계에 갇히지 말고 적절히 세상과 교류하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "major-10",
    "nameKo": "X. 운명의 수레바퀴 (Wheel of Fortune)",
    "nameEn": "Wheel of Fortune",
    "number": "X",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3c/RWS_Tarot_10_Wheel_of_Fortune.jpg",
    "keywordsUp": [
      "행운",
      "터닝포인트",
      "변화",
      "순환",
      "기회"
    ],
    "keywordsRev": [
      "불운",
      "변화에 저항",
      "악순환",
      "지연"
    ],
    "upright": {
      "general": "삶의 커다란 변화와 호운의 물결이 들어오는 결정적 전환점입니다.",
      "love": "우연한 계기로 거부할 수 없는 운명적인 인연을 만나게 됩니다.",
      "career": "예기치 못한 긍정적인 기회나 환경 변화로 정체되었던 일들이 풀립니다.",
      "wealth": "뜻밖의 재물운이나 유용한 경제적 전화위복이 기다립니다.",
      "advice": "다가오는 운명의 흐름을 기꺼이 타고 기회를 적극 잡으세요."
    },
    "reversed": {
      "general": "흐름이 나쁘게 바뀌거나 피할 수 없는 정체기를 만날 수 있습니다.",
      "love": "과거의 안 좋은 패턴이 반복되거나 타이밍이 어긋날 수 있습니다.",
      "career": "예상치 못한 외부 변수로 진행되던 일이 일시 지연될 수 있습니다.",
      "wealth": "자금 순환의 막힘이 생길 수 있으므로 미리 대비하세요.",
      "advice": "억지로 흐름을 바꾸려 하지 말고 잠시 대기하며 때를 기다리세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-11",
    "nameKo": "XI. 정의 (Justice)",
    "nameEn": "Justice",
    "number": "XI",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e0/RWS_Tarot_11_Justice.jpg",
    "keywordsUp": [
      "공정함",
      "균형",
      "원인과 결과",
      "결단",
      "진실"
    ],
    "keywordsRev": [
      "불공정",
      "편견",
      "법적 문제",
      "책임 회피"
    ],
    "upright": {
      "general": "감정에 치우치지 않고 객관적이고 냉철한 균형 감각을 발휘해야 할 때입니다.",
      "love": "서로에 대한 존중과 평등한 기브 앤 테이크가 요구되는 명확한 관계입니다.",
      "career": "공정한 평가, 계약 완수, 합리적인 조율에서 좋은 결실을 맺습니다.",
      "wealth": "정직한 자금 흐름과 원칙에 맞는 투자가 이익을 가져옵니다.",
      "advice": "모든 결정에서 주관을 빼고 명확한 사실과 원칙에 기반하세요."
    },
    "reversed": {
      "general": "치우친 판단이나 편견으로 불이익을 당하거나 그릇된 결정을 내릴 수 있습니다.",
      "love": "서로 탓을 하거나 공평하지 못한 희생으로 갈등이 발생합니다.",
      "career": "불합리한 대우를 받거나 계약상의 실수가 발생할 수 있습니다.",
      "wealth": "금전적 서류나 계약을 꼼꼼히 확인하여 손실을 막으세요.",
      "advice": "감정적인 변명보다는 상황을 정직하게 바라보는 용기를 가지세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "major-12",
    "nameKo": "XII. 매달린 사람 (The Hanged Man)",
    "nameEn": "The Hanged Man",
    "number": "XII",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/2/2b/RWS_Tarot_12_Hanged_Man.jpg",
    "keywordsUp": [
      "희생",
      "관점 전환",
      "인내",
      "정체 속 성찰",
      "수용"
    ],
    "keywordsRev": [
      "무의미한 고통",
      "지체",
      "이기심",
      "변화 거부"
    ],
    "upright": {
      "general": "잠시 멈추어 세상을 다른 각도로 바라보아야 하는 지혜로운 정체기입니다.",
      "love": "상대를 위해 양보하고 기다려주는 인내의 사랑이 요구됩니다.",
      "career": "당장의 성과보다는 내실을 다지고 관점을 바꾸는 준비의 시간입니다.",
      "wealth": "적극적인 투자보다는 지출을 멈추고 현상을 유지하세요.",
      "advice": "억지로 상황을 돌파하려 하지 말고 다른 관점으로 재해석하세요."
    },
    "reversed": {
      "general": "아무런 보상 없는 쓸데없는 희생을 치르거나 자포자기에 빠질 수 있습니다.",
      "love": "한쪽만 일방적으로 희생하는 불균형한 관계에 지칠 수 있습니다.",
      "career": "방향성 없는 무기력함으로 발전 없이 시간만 허비할 수 있습니다.",
      "wealth": "헛된 곳에 자금이 묶여 답답한 상황이 계속됩니다.",
      "advice": "더 이상의 무의미한 희생을 멈추고 자신을 위한 결단을 내리세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "major-13",
    "nameKo": "XIII. 죽음 (Death)",
    "nameEn": "Death",
    "number": "XIII",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d7/RWS_Tarot_13_Death.jpg",
    "keywordsUp": [
      "종결",
      "새로운 시작",
      "변화",
      "과거 청산",
      "재생"
    ],
    "keywordsRev": [
      "변화 미련",
      "정체",
      "과거 집착",
      "지연"
    ],
    "upright": {
      "general": "낡은 것은 끝나고 완전히 새로운 단계가 시작되는 필연적인 변혁입니다.",
      "love": "소모적인 관계의 종식 혹은 미련을 털고 새 출발을 하게 됩니다.",
      "career": "기존 방식을 과감히 폐기하고 새로운 분야나 구조로 탈바꿈합니다.",
      "wealth": "손실 나는 투자를 깔끔하게 정리하고 새로운 자산 기반을 만듭니다.",
      "advice": "과거에 집착하지 말고 미련 없이 문을 닫아야 새 문이 열립니다."
    },
    "reversed": {
      "general": "이미 끝난 일에 미련을 버리지 못해 괴로움과 정체가 길어집니다.",
      "love": "끝난 인연을 붙잡거나 나쁜 관계를 끊어내지 못해 지칩니다.",
      "career": "비효율적인 일이나 사업을 정리하지 못해 끌려다닙니다.",
      "wealth": "손절매 타이밍을 놓쳐 손실이 늘어날 위험이 있습니다.",
      "advice": "더 이상 미루지 말고 필요 없는 것들을 과감히 정리하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "major-14",
    "nameKo": "XIV. 절제 (Temperance)",
    "nameEn": "Temperance",
    "number": "XIV",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f8/RWS_Tarot_14_Temperance.jpg",
    "keywordsUp": [
      "절제",
      "조화",
      "균형",
      "중용",
      "치유"
    ],
    "keywordsRev": [
      "불균형",
      "과도함",
      "자제력 상실",
      "마찰"
    ],
    "upright": {
      "general": "양극단의 감정과 상황을 유연하게 조율하여 평온을 유지하는 절묘한 균형입니다.",
      "love": "서로에게 자극적이지 않지만 온화하고 조화로운 안정을 줍니다.",
      "career": "타협과 협상을 통해 최선의 합의점을 찾아 일의 완성도를 높입니다.",
      "wealth": "지출과 수입의 균형이 잘 맞고 자금이 유연하게 순환합니다.",
      "advice": "감정을 극단으로 몰고 가지 말고 차분하게 가운데 길을 택하세요."
    },
    "reversed": {
      "general": "감정 컨트롤이나 절제력이 무너져 유흥, 과소비, 과식 등에 빠질 수 있습니다.",
      "love": "사소한 일로 소통이 엇갈리고 극단적인 언행으로 상처를 줍니다.",
      "career": "협상이 결렬되거나 무리한 계획 추진으로 조화를 깹니다.",
      "wealth": "절제 없는 지출로 자금 흐름에 빨간불이 켜집니다.",
      "advice": "생활 습관과 감정의 수위를 낮추고 자제력을 회복하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "major-15",
    "nameKo": "XV. 악마 (The Devil)",
    "nameEn": "The Devil",
    "number": "XV",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/5/55/RWS_Tarot_15_Devil.jpg",
    "keywordsUp": [
      "유혹",
      "집착",
      "속박",
      "중독",
      "물질주의"
    ],
    "keywordsRev": [
      "속박 벗어남",
      "자유",
      "집착 청산",
      "자각"
    ],
    "upright": {
      "general": "강렬한 유혹이나 끊어내기 힘든 집착에 사로잡혀 자율성을 잃기 쉽습니다.",
      "love": "치명적인 끌림이지만 위험하거나 중독적인 관계일 수 있습니다.",
      "career": "눈앞의 단기 이익이나 물질적 욕심에 혹해 잘못된 계약을 맺지 않도록 하세요.",
      "wealth": "일시적인 욕심이나 일확천금을 노린 위험한 투자를 경계하세요.",
      "advice": "달콤한 유혹 뒤에 숨겨진 속박을 경계하고 이성을 되찾으세요."
    },
    "reversed": {
      "general": "나를 구속하던 나쁜 습관, 집착, 악연으로부터 드디어 탈출하게 됩니다.",
      "love": "유해했던 관계를 깔끔히 정리하고 스스로의 존엄을 되찾습니다.",
      "career": "부당한 억압이나 스트레스 받는 환경에서 벗어날 기회가 생깁니다.",
      "wealth": "낭비 벽을 바로잡고 안정을 찾기 시작합니다.",
      "advice": "자유를 얻은 만큼 다시 유혹에 빠지지 않도록 경계하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "major-16",
    "nameKo": "XVI. 탑 (The Tower)",
    "nameEn": "The Tower",
    "number": "XVI",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/5/53/RWS_Tarot_16_Tower.jpg",
    "keywordsUp": [
      "갑작스러운 변화",
      "붕괴",
      "충격",
      "진실 규명",
      "해방"
    ],
    "keywordsRev": [
      "긴장 고조",
      "지연된 위기",
      "불안",
      "파국 회피"
    ],
    "upright": {
      "general": "거짓된 자만이나 위선이 갑작스러운 충격과 함께 일시에 무너져 내립니다.",
      "love": "숨겨진 비밀이 드러나거나 갑작스러운 다툼으로 관계가 급변합니다.",
      "career": "진행 중인 일의 전면 수정이나 예상치 못한 구조조정이 일어납니다.",
      "wealth": "갑작스러운 지출이나 손실에 대비한 비상금이 필요합니다.",
      "advice": "충격을 겸허히 수용하고 나쁜 기반을 기초부터 다시 차근차근 쌓으세요."
    },
    "reversed": {
      "general": "위기를 아슬아슬하게 피하지만 여전히 불안한 긴장감이 감돕니다.",
      "love": "갈등의 근본적인 원인을 해결하지 못하고 억지로 덮어두고 있습니다.",
      "career": "피할 수 없는 변화에 저항하다 스트레스가 더 커집니다.",
      "wealth": "리스크가 계속 누적되고 있으니 점검이 시급합니다.",
      "advice": "임시방편으로 때우려 하지 말고 근본 원인을 수술하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      -2,
      -1
    ]
  },
  {
    "id": "major-17",
    "nameKo": "XVII. 별 (The Star)",
    "nameEn": "The Star",
    "number": "XVII",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/db/RWS_Tarot_17_Star.jpg",
    "keywordsUp": [
      "희망",
      "영감",
      "치유",
      "긍정적 비전",
      "평화"
    ],
    "keywordsRev": [
      "절망감",
      "비관적 판단",
      "실망",
      "비현실적"
    ],
    "upright": {
      "general": "어둠을 걷어내는 밝은 희망과 평화가 찾아옵니다. 마음의 치유를 경험합니다.",
      "love": "순수하고 이상적인 교류가 이어지며 서로에게 치유가 되는 인연입니다.",
      "career": "창의적 영감이 샘솟고 원하던 비전이 선명하게 눈앞에 구현됩니다.",
      "wealth": "장기적으로 재정 상황이 차츰 투명하고 건강하게 회복됩니다.",
      "advice": "긍정적인 비전을 마음에 품고 희망의 빛을 따라가세요."
    },
    "reversed": {
      "general": "헛된 기대에 과도하게 매달리거나 무기력감에 빠져 낙담할 수 있습니다.",
      "love": "상대에게 비현실적인 기대를 갖다가 실망할 수 있습니다.",
      "career": "목표가 아득하게 느껴져 의욕을 잃을 수 있습니다.",
      "wealth": "기대에 못 미치는 성과로 막막함을 느낄 수 있습니다.",
      "advice": "막연한 환상을 버리고 현실적인 소소한 과제부터 해결하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-18",
    "nameKo": "XVIII. 달 (The Moon)",
    "nameEn": "The Moon",
    "number": "XVIII",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/7/7f/RWS_Tarot_18_Moon.jpg",
    "keywordsUp": [
      "불안",
      "모호함",
      "환상",
      "무의식",
      "혼란"
    ],
    "keywordsRev": [
      "오해 해소",
      "진실 드러남",
      "두려움 극복",
      "명확함"
    ],
    "upright": {
      "general": "상황이 불투명하여 앞이 잘 보이지 않고 마음속 두려움과 불안이 피어납니다.",
      "love": "상대의 속마음을 알 수 없거나 비밀과 오해 때문에 머리가 아픕니다.",
      "career": "정보가 불확실하므로 중요한 계약이나 즉흥적 결정은 뒤로 미루세요.",
      "wealth": "금융 보이스피싱이나 불투명한 투자 상품에 각별히 주의하세요.",
      "advice": "보이지 않는 두려움에 왜곡되지 말고 상황이 명확해질 때까지 관망하세요."
    },
    "reversed": {
      "general": "나를 괴롭히던 안개가 걷히고 거짓과 오해가 명백히 밝혀집니다.",
      "love": "서로 간의 오해가 풀리고 솔직한 대화의 문이 열립니다.",
      "career": "숨겨졌던 악재나 비리가 드러나 대처할 수 있게 됩니다.",
      "wealth": "재정적 안개 속에서 벗어나 합리적인 계획을 세웁니다.",
      "advice": "마침내 드러난 진실을 인지하고 안도하며 앞으로 나아가세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      -1,
      1
    ]
  },
  {
    "id": "major-19",
    "nameKo": "XIX. 태양 (The Sun)",
    "nameEn": "The Sun",
    "number": "XIX",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/1/17/RWS_Tarot_19_Sun.jpg",
    "keywordsUp": [
      "성공",
      "기쁨",
      "명확함",
      "활력",
      "축복"
    ],
    "keywordsRev": [
      "일시적 먹구름",
      "자만심",
      "과열",
      "지연"
    ],
    "upright": {
      "general": "밝은 태양빛처럼 순수한 기쁨과 성공, 활력이 삶 전반을 환히 비춥니다.",
      "love": "숨김없이 솔직하며 축복 속에서 더욱 환하게 밝아지는 사랑입니다.",
      "career": "모든 오해와 장애물이 사라지고 커다란 성과와 명예를 얻습니다.",
      "wealth": "금전적 풍요로움과 만족스러운 결실이 가득한 시기입니다.",
      "advice": "매사를 긍정하고 당신의 활기찬 에너지를 마음껏 펼치세요."
    },
    "reversed": {
      "general": "기쁨이 다소 반감되거나 일시적인 걱정 구름이 햇살을 가릴 수 있습니다.",
      "love": "소소한 다툼이나 과도한 자존심으로 햇살 같은 관계가 서먹해집니다.",
      "career": "성과가 나쁜 것은 아니나 기대보다 조금 지연될 수 있습니다.",
      "wealth": "과도한 낙관주의로 지출이 커지는 것을 주의하세요.",
      "advice": "지나친 낙관을 경계하되, 희망을 잃지 말고 페이스를 유지하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      0
    ]
  },
  {
    "id": "major-20",
    "nameKo": "XX. 심판 (Judgement)",
    "nameEn": "Judgement",
    "number": "XX",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/dd/RWS_Tarot_20_Judgement.jpg",
    "keywordsUp": [
      "부활",
      "보상",
      "결단",
      "소명",
      "새 출발"
    ],
    "keywordsRev": [
      "자기 비난",
      "기회 놓침",
      "망설임",
      "지연"
    ],
    "upright": {
      "general": "그간의 노력에 대해 정당한 평가와 보상이 내려지는 부활의 때입니다.",
      "love": "헤어졌던 인연과의 재회나 오랜 진심이 결실을 맺게 됩니다.",
      "career": "합격 통지, 승진, 재기 기회 등 기다리던 반가운 소식이 찾아옵니다.",
      "wealth": "동결되었던 자금이 풀리거나 보상금을 받게 됩니다.",
      "advice": "운명의 호출에 망설이지 말고 기회를 꽉 잡으세요."
    },
    "reversed": {
      "general": "스스로를 자책하거나 결단을 미루다 결정적인 기회를 놓칠 수 있습니다.",
      "love": "과거의 상처에 갇혀 새 출발이나 재회의 기회를 날려버립니다.",
      "career": "과거의 실패 경험 때문에 도전하기를 주저합니다.",
      "wealth": "자금 손실에 대한 두려움으로 필요한 투자를 못 합니다.",
      "advice": "지나간 일에 대한 자책을 멈추고 용기를 가지고 결단하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "major-21",
    "nameKo": "XXI. 세계 (The World)",
    "nameEn": "The World",
    "number": "XXI",
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/ff/RWS_Tarot_21_World.jpg",
    "keywordsUp": [
      "완성",
      "성취",
      "해피엔딩",
      "통합",
      "새 원동력"
    ],
    "keywordsRev": [
      "미완성",
      "지연",
      "마무리 부족",
      "정체"
    ],
    "upright": {
      "general": "긴 여정이 성공적으로 완성되었습니다. 완벽한 결실과 축복을 누릴 때입니다.",
      "love": "완벽한 이해와 결실을 맺는 안정적이고 해피엔딩에 도달한 관계입니다.",
      "career": "프로젝트를 완벽하게 완수하고 최고의 보상과 호평을 받습니다.",
      "wealth": "안정적이고 수확이 가득한 재정적 기쁨과 보상이 주어집니다.",
      "advice": "하나의 커다란 성공을 축하하고 그 성취 위에서 새 목표를 꿈꾸세요."
    },
    "reversed": {
      "general": "거의 다 이루었으나 2%의 부족함으로 완성이 미뤄질 수 있습니다.",
      "love": "매듭짓지 못한 과거의 문제나 미련으로 마무리가 깔끔하지 못합니다.",
      "career": "마지막 디테일 점검을 소홀히 하여 마무리가 지연됩니다.",
      "wealth": "목표했던 재정 성과에 약간 못 미쳐 아쉬움이 남을 수 있습니다.",
      "advice": "끝까지 방심하지 말고 디테일을 꼼꼼하게 메워 완결짓도록 하세요."
    },
    "arcana": "major",
    "suit": "major",
    "tone": [
      2,
      0
    ]
  },
  {
    "id": "wands-1",
    "nameKo": "완드 에이스 (Ace of Wands)",
    "nameEn": "Ace of Wands",
    "number": "1",
    "arcana": "minor",
    "suit": "wands",
    "rank": 1,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/1/11/Wands01.jpg",
    "keywordsUp": [
      "새로운 열정",
      "영감",
      "시작",
      "잠재력",
      "창조"
    ],
    "keywordsRev": [
      "의욕 저하",
      "지연",
      "방향 상실",
      "미루기"
    ],
    "upright": {
      "general": "가슴을 뛰게 하는 새로운 열정과 영감이 불꽃처럼 피어오릅니다. 시작하기에 좋은 때입니다.",
      "love": "설레는 끌림이 시작되거나 관계에 새로운 활력이 불어옵니다.",
      "career": "새로운 프로젝트나 아이디어가 힘차게 출발합니다. 먼저 손을 들어보세요.",
      "wealth": "새로운 수입원이나 사업 아이디어의 씨앗이 보입니다.",
      "advice": "떠오른 영감을 망설이지 말고 작은 행동으로 바로 옮기세요."
    },
    "reversed": {
      "general": "의욕은 있지만 불씨가 잘 붙지 않아 시작이 늦어지고 있습니다.",
      "love": "기대만큼 감정이 타오르지 않거나 타이밍이 엇갈립니다.",
      "career": "계획이 자꾸 미뤄지거나 동기가 떨어져 추진력이 약해집니다.",
      "wealth": "섣부른 시작보다는 준비를 더 다지는 것이 손실을 막습니다.",
      "advice": "열정이 식은 이유를 돌아보고 진짜 원하는 방향을 다시 정하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "wands-2",
    "nameKo": "완드 2 (Two of Wands)",
    "nameEn": "Two of Wands",
    "number": "2",
    "arcana": "minor",
    "suit": "wands",
    "rank": 2,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0f/Wands02.jpg",
    "keywordsUp": [
      "계획",
      "비전",
      "결정",
      "확장",
      "전망"
    ],
    "keywordsRev": [
      "두려움",
      "망설임",
      "계획 부족",
      "안주"
    ],
    "upright": {
      "general": "더 넓은 세계를 바라보며 미래를 설계하는 시기입니다. 다음 발걸음을 정할 때입니다.",
      "love": "관계의 미래를 함께 그려보거나 새로운 만남을 향해 시야를 넓힙니다.",
      "career": "장기 계획을 세우고 진로나 확장을 결정하기 좋은 때입니다.",
      "wealth": "멀리 내다보는 재정 계획이 안정적인 성장을 이끕니다.",
      "advice": "안전지대에 머물지 말고 큰 그림을 그린 뒤 첫 결정을 내리세요."
    },
    "reversed": {
      "general": "익숙함에 안주하거나 미지에 대한 두려움으로 결정을 미루고 있습니다.",
      "love": "관계의 방향에 대해 서로 다른 그림을 그리고 있을 수 있습니다.",
      "career": "계획 없이 움직이거나 기회를 앞에 두고 머뭇거립니다.",
      "wealth": "목표가 불분명한 자금 운용은 효율이 떨어집니다.",
      "advice": "완벽한 계획을 기다리기보다 작은 범위에서 먼저 시도해 보세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "wands-3",
    "nameKo": "완드 3 (Three of Wands)",
    "nameEn": "Three of Wands",
    "number": "3",
    "arcana": "minor",
    "suit": "wands",
    "rank": 3,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/ff/Wands03.jpg",
    "keywordsUp": [
      "확장",
      "기다림의 결실",
      "해외",
      "전진",
      "선견지명"
    ],
    "keywordsRev": [
      "지연",
      "좌절",
      "좁은 시야",
      "예상 밖 장애"
    ],
    "upright": {
      "general": "뿌려둔 노력이 결실을 향해 나아가고 있습니다. 더 넓은 무대가 기다립니다.",
      "love": "장거리 인연이나 관계의 다음 단계를 기대해도 좋습니다.",
      "career": "사업 확장, 해외 관련 일, 새로운 협력에서 좋은 소식이 옵니다.",
      "wealth": "투자한 것이 서서히 돌아오며 수익 구조가 넓어집니다.",
      "advice": "지금까지의 성과를 발판으로 한 걸음 더 멀리 내다보세요."
    },
    "reversed": {
      "general": "기대했던 진전이 늦어지거나 예상치 못한 변수로 계획이 틀어집니다.",
      "love": "기다림이 길어지며 관계에 대한 확신이 흔들릴 수 있습니다.",
      "career": "준비 부족으로 확장이 지연되거나 협력이 원활하지 않습니다.",
      "wealth": "수익 회수가 늦어지니 무리한 추가 투자는 피하세요.",
      "advice": "지연에 조급해하지 말고 놓친 부분을 점검하며 다시 정비하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "wands-4",
    "nameKo": "완드 4 (Four of Wands)",
    "nameEn": "Four of Wands",
    "number": "4",
    "arcana": "minor",
    "suit": "wands",
    "rank": 4,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a4/Wands04.jpg",
    "keywordsUp": [
      "축하",
      "안정",
      "화합",
      "귀향",
      "기념"
    ],
    "keywordsRev": [
      "불안정",
      "갈등",
      "축하 취소",
      "소속감 부족"
    ],
    "upright": {
      "general": "기쁜 축하와 안정의 기운이 가득합니다. 이룬 것을 함께 나눌 때입니다.",
      "love": "약혼, 결혼, 동거 등 관계가 안정적인 단계로 들어섭니다.",
      "career": "프로젝트의 중간 성과를 축하하고 팀워크가 단단해집니다.",
      "wealth": "생활 기반이 안정되고 가정 관련 지출에서도 만족을 얻습니다.",
      "advice": "작은 성공이라도 소중한 사람들과 함께 기념하세요."
    },
    "reversed": {
      "general": "기대했던 안정감이 흔들리거나 가까운 사람과 사소한 마찰이 생깁니다.",
      "love": "관계의 다음 단계를 두고 생각 차이가 드러납니다.",
      "career": "팀 내 화합이 깨지거나 성과가 제대로 인정받지 못합니다.",
      "wealth": "집이나 행사 관련 예상 밖 지출에 주의하세요.",
      "advice": "형식보다 서로의 마음을 먼저 맞추는 데 집중하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "wands-5",
    "nameKo": "완드 5 (Five of Wands)",
    "nameEn": "Five of Wands",
    "number": "5",
    "arcana": "minor",
    "suit": "wands",
    "rank": 5,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9d/Wands05.jpg",
    "keywordsUp": [
      "경쟁",
      "갈등",
      "의견 충돌",
      "도전",
      "혼란"
    ],
    "keywordsRev": [
      "갈등 회피",
      "화해",
      "긴장 완화",
      "내적 갈등"
    ],
    "upright": {
      "general": "여러 의견과 경쟁이 부딪치는 혼란스러운 상황입니다. 건강한 경쟁은 성장의 기회가 됩니다.",
      "love": "사소한 말다툼이나 경쟁자로 인해 신경이 곤두설 수 있습니다.",
      "career": "치열한 경쟁 속에서 실력을 증명해야 하는 시기입니다.",
      "wealth": "돈 문제로 의견이 엇갈리거나 경쟁적인 지출이 생길 수 있습니다.",
      "advice": "이기려 하기보다 서로의 의견을 조율하는 방법을 찾으세요."
    },
    "reversed": {
      "general": "소모적인 다툼이 잦아들고 긴장이 서서히 풀려갑니다.",
      "love": "갈등을 피하기만 하면 속앓이가 쌓이니 솔직한 대화가 필요합니다.",
      "career": "경쟁 구도가 정리되고 협력의 길이 열립니다.",
      "wealth": "금전 분쟁이 원만하게 정리될 가능성이 있습니다.",
      "advice": "불필요한 싸움은 내려놓되 꼭 필요한 말은 부드럽게 전하세요."
    },
    "tone": [
      -1,
      1
    ]
  },
  {
    "id": "wands-6",
    "nameKo": "완드 6 (Six of Wands)",
    "nameEn": "Six of Wands",
    "number": "6",
    "arcana": "minor",
    "suit": "wands",
    "rank": 6,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/3b/Wands06.jpg",
    "keywordsUp": [
      "승리",
      "인정",
      "자신감",
      "성공",
      "명예"
    ],
    "keywordsRev": [
      "자만",
      "인정 부족",
      "추락",
      "자신감 하락"
    ],
    "upright": {
      "general": "노력이 인정받고 승리의 소식이 찾아옵니다. 당당하게 앞으로 나아가세요.",
      "love": "매력이 빛나 주변의 관심을 받거나 관계가 자랑스럽게 공개됩니다.",
      "career": "승진, 합격, 수상 등 공식적인 인정과 성과를 얻습니다.",
      "wealth": "성과에 따른 보상이나 보너스를 기대할 수 있습니다.",
      "advice": "자신감을 갖되 함께해 준 사람들에게 공을 나누세요."
    },
    "reversed": {
      "general": "기대만큼 인정받지 못하거나 자만으로 인해 평판이 흔들릴 수 있습니다.",
      "love": "상대의 반응에 지나치게 의존해 자존감이 흔들립니다.",
      "career": "성과가 다른 사람에게 돌아가거나 평가가 기대에 못 미칩니다.",
      "wealth": "과시용 지출이 재정을 압박할 수 있습니다.",
      "advice": "타인의 박수보다 스스로의 기준으로 자신을 평가하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "wands-7",
    "nameKo": "완드 7 (Seven of Wands)",
    "nameEn": "Seven of Wands",
    "number": "7",
    "arcana": "minor",
    "suit": "wands",
    "rank": 7,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e4/Wands07.jpg",
    "keywordsUp": [
      "방어",
      "신념",
      "버팀",
      "도전 대응",
      "용기"
    ],
    "keywordsRev": [
      "지침",
      "포기",
      "압도됨",
      "방어 실패"
    ],
    "upright": {
      "general": "도전과 압박 속에서도 자신의 자리를 지켜내는 용기가 필요한 때입니다.",
      "love": "관계를 지키기 위해 주변의 반대나 오해에 맞서야 할 수 있습니다.",
      "career": "경쟁자들 사이에서 자신의 입장과 성과를 당당히 지켜냅니다.",
      "wealth": "자산을 지키는 방어적인 전략이 효과적입니다.",
      "advice": "흔들리지 말고 자신의 신념과 원칙을 굳게 지키세요."
    },
    "reversed": {
      "general": "계속되는 압박에 지쳐 포기하고 싶은 마음이 듭니다.",
      "love": "관계를 지키려는 노력에 지쳐 마음이 약해질 수 있습니다.",
      "career": "너무 많은 일을 혼자 막아내다 번아웃이 올 수 있습니다.",
      "wealth": "방어가 느슨해져 예상치 못한 지출이 생길 수 있습니다.",
      "advice": "모든 싸움에 응하지 말고 지켜야 할 것만 선택하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "wands-8",
    "nameKo": "완드 8 (Eight of Wands)",
    "nameEn": "Eight of Wands",
    "number": "8",
    "arcana": "minor",
    "suit": "wands",
    "rank": 8,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6b/Wands08.jpg",
    "keywordsUp": [
      "빠른 진행",
      "소식",
      "속도",
      "이동",
      "추진"
    ],
    "keywordsRev": [
      "지연",
      "성급함",
      "혼선",
      "소식 지체"
    ],
    "upright": {
      "general": "멈춰 있던 일들이 빠르게 진행되며 반가운 소식이 연달아 들어옵니다.",
      "love": "연락이 잦아지고 관계가 빠르게 진전됩니다.",
      "career": "일의 속도가 붙고 결과가 신속하게 나옵니다. 출장이나 이동도 활발합니다.",
      "wealth": "돈의 흐름이 빨라지며 빠른 결정이 이득을 줍니다.",
      "advice": "흐름이 왔을 때 망설이지 말고 속도를 타세요."
    },
    "reversed": {
      "general": "일이 지연되거나 너무 서두르다 혼선이 생깁니다.",
      "love": "연락이 뜸해지거나 감정의 속도가 서로 맞지 않습니다.",
      "career": "일정이 밀리거나 소통 오류로 다시 해야 할 일이 생깁니다.",
      "wealth": "충동적인 빠른 결정이 손실로 이어질 수 있습니다.",
      "advice": "속도보다 방향을 확인하고, 중요한 연락은 한 번 더 점검하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "wands-9",
    "nameKo": "완드 9 (Nine of Wands)",
    "nameEn": "Nine of Wands",
    "number": "9",
    "arcana": "minor",
    "suit": "wands",
    "rank": 9,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/e/e7/Wands09.jpg",
    "keywordsUp": [
      "인내",
      "끈기",
      "경계",
      "마지막 고비",
      "회복력"
    ],
    "keywordsRev": [
      "탈진",
      "의심",
      "방어적 태도",
      "포기 직전"
    ],
    "upright": {
      "general": "지쳤지만 거의 다 왔습니다. 마지막 고비를 넘기면 결실이 보입니다.",
      "love": "과거의 상처로 경계심이 있지만 조금씩 마음을 열 수 있습니다.",
      "career": "힘든 과정이지만 끈기를 발휘하면 끝까지 해낼 수 있습니다.",
      "wealth": "비상금을 지키며 버티는 인내가 결국 안정을 가져옵니다.",
      "advice": "조금만 더 버티되, 스스로를 돌보는 휴식도 잊지 마세요."
    },
    "reversed": {
      "general": "지나친 경계심과 피로로 더 이상 버틸 힘이 없다고 느낍니다.",
      "love": "상처받을까 두려워 마음의 문을 너무 굳게 닫고 있습니다.",
      "career": "과로로 지쳐 의욕이 바닥나기 직전입니다.",
      "wealth": "버티는 데만 집중하다 기회를 놓칠 수 있습니다.",
      "advice": "혼자 짊어지지 말고 도움을 요청하는 것도 용기입니다."
    },
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "wands-10",
    "nameKo": "완드 10 (Ten of Wands)",
    "nameEn": "Ten of Wands",
    "number": "10",
    "arcana": "minor",
    "suit": "wands",
    "rank": 10,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0b/Wands10.jpg",
    "keywordsUp": [
      "부담",
      "책임",
      "과로",
      "무거운 짐",
      "완수 직전"
    ],
    "keywordsRev": [
      "짐 내려놓기",
      "위임",
      "해방",
      "번아웃"
    ],
    "upright": {
      "general": "너무 많은 책임을 혼자 짊어지고 있습니다. 끝은 가깝지만 무게가 버겁습니다.",
      "love": "관계에서 한쪽이 지나치게 많은 부담을 지고 있을 수 있습니다.",
      "career": "업무 과부하 상태입니다. 우선순위 정리가 시급합니다.",
      "wealth": "고정 지출과 부채 부담이 무겁게 느껴질 수 있습니다.",
      "advice": "모든 것을 혼자 하려 하지 말고 덜어낼 짐을 고르세요."
    },
    "reversed": {
      "general": "짊어진 짐을 내려놓거나 나눌 수 있는 기회가 생깁니다.",
      "love": "서로의 부담을 솔직하게 나누며 관계가 가벼워집니다.",
      "career": "업무를 위임하거나 정리하면서 숨통이 트입니다. 다만 번아웃에는 주의하세요.",
      "wealth": "불필요한 지출과 책임을 정리하며 재정이 가벼워집니다.",
      "advice": "거절하는 연습을 하고, 꼭 필요한 일에만 에너지를 쓰세요."
    },
    "tone": [
      -1,
      1
    ]
  },
  {
    "id": "wands-11",
    "nameKo": "완드 시종 (Page of Wands)",
    "nameEn": "Page of Wands",
    "number": "11",
    "arcana": "minor",
    "suit": "wands",
    "rank": 11,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6a/Wands11.jpg",
    "keywordsUp": [
      "호기심",
      "탐험",
      "열정적 소식",
      "새 아이디어",
      "자유로운 영혼"
    ],
    "keywordsRev": [
      "산만함",
      "변덕",
      "미성숙",
      "실망스러운 소식"
    ],
    "upright": {
      "general": "새로운 것에 대한 호기심과 설렘이 가득합니다. 흥미로운 소식이 들려옵니다.",
      "love": "풋풋하고 열정적인 고백이나 새로운 만남의 기회가 생깁니다.",
      "career": "새로운 분야를 배우거나 아이디어를 시험해 보기 좋은 때입니다.",
      "wealth": "작은 부업이나 새로운 수입 아이디어를 탐색해 보세요.",
      "advice": "아이처럼 호기심을 따라가 보되 시작한 것은 끝까지 해보세요."
    },
    "reversed": {
      "general": "흥미가 금방 식거나 이것저것 손대다 아무것도 마무리하지 못합니다.",
      "love": "가벼운 마음이나 변덕으로 상대를 혼란스럽게 할 수 있습니다.",
      "career": "아이디어만 많고 실행이 부족합니다.",
      "wealth": "충동적인 소비나 계획 없는 지출을 조심하세요.",
      "advice": "관심사를 하나로 좁히고 작은 목표부터 완성하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "wands-12",
    "nameKo": "완드 기사 (Knight of Wands)",
    "nameEn": "Knight of Wands",
    "number": "12",
    "arcana": "minor",
    "suit": "wands",
    "rank": 12,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/1/16/Wands12.jpg",
    "keywordsUp": [
      "모험",
      "열정",
      "대담함",
      "추진력",
      "이동"
    ],
    "keywordsRev": [
      "성급함",
      "무모함",
      "충동",
      "공격성"
    ],
    "upright": {
      "general": "열정과 행동력이 넘쳐 대담하게 돌진하는 시기입니다. 변화와 이동이 많습니다.",
      "love": "뜨겁고 열정적인 만남이 찾아오지만 속도가 매우 빠릅니다.",
      "career": "과감한 도전과 추진력으로 일을 밀어붙여 성과를 냅니다.",
      "wealth": "과감한 투자가 기회가 될 수 있지만 리스크도 함께 큽니다.",
      "advice": "열정을 따르되 출발 전에 목적지는 확인하세요."
    },
    "reversed": {
      "general": "성급하고 충동적인 행동이 일을 그르칠 수 있습니다.",
      "love": "금방 타오르고 금방 식는 관계이거나 감정 기복이 큽니다.",
      "career": "준비 없는 추진이나 다툼으로 일이 꼬일 수 있습니다.",
      "wealth": "충동적인 투자나 지출로 손실을 볼 위험이 있습니다.",
      "advice": "한 템포 쉬고 행동의 결과를 미리 생각해 보세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "wands-13",
    "nameKo": "완드 여왕 (Queen of Wands)",
    "nameEn": "Queen of Wands",
    "number": "13",
    "arcana": "minor",
    "suit": "wands",
    "rank": 13,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/0/0d/Wands13.jpg",
    "keywordsUp": [
      "자신감",
      "카리스마",
      "따뜻함",
      "독립심",
      "매력"
    ],
    "keywordsRev": [
      "질투",
      "자기 의심",
      "고집",
      "소진"
    ],
    "upright": {
      "general": "자신감과 카리스마로 주변을 환하게 밝히는 시기입니다. 당신의 존재감이 빛납니다.",
      "love": "당당하고 매력적인 모습이 상대를 사로잡습니다.",
      "career": "리더십과 사교성으로 사람들을 이끌고 좋은 평가를 받습니다.",
      "wealth": "자신의 재능과 인맥을 활용해 수입을 늘릴 수 있습니다.",
      "advice": "자신을 믿고 당신만의 색깔을 당당하게 드러내세요."
    },
    "reversed": {
      "general": "자신감이 흔들리거나 질투와 비교로 마음이 지칩니다.",
      "love": "질투나 소유욕이 관계에 그림자를 드리울 수 있습니다.",
      "career": "지나치게 많은 역할을 맡아 에너지가 소진됩니다.",
      "wealth": "보여주기 위한 지출이 늘어나지 않도록 주의하세요.",
      "advice": "남과 비교하지 말고 자신의 속도와 장점에 집중하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "wands-14",
    "nameKo": "완드 왕 (King of Wands)",
    "nameEn": "King of Wands",
    "number": "14",
    "arcana": "minor",
    "suit": "wands",
    "rank": 14,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/c/ce/Wands14.jpg",
    "keywordsUp": [
      "리더십",
      "비전",
      "결단력",
      "기업가 정신",
      "영향력"
    ],
    "keywordsRev": [
      "독단",
      "성급한 결정",
      "오만",
      "무리한 기대"
    ],
    "upright": {
      "general": "큰 비전과 결단력으로 상황을 주도하는 리더의 기운입니다.",
      "love": "든든하고 열정적인 리더형 상대이거나 관계를 주도적으로 이끌게 됩니다.",
      "career": "사업, 창업, 팀 리딩에서 탁월한 역량을 발휘합니다.",
      "wealth": "장기적인 비전을 가진 사업과 투자에서 성과를 거둡니다.",
      "advice": "비전을 명확히 제시하고 사람들이 따라올 수 있게 앞장서세요."
    },
    "reversed": {
      "general": "독단적인 결정이나 지나친 기대로 주변과 마찰이 생깁니다.",
      "love": "상대를 통제하려 하거나 자기 뜻만 고집할 수 있습니다.",
      "career": "성급한 결정이나 강압적인 리더십이 팀의 반발을 부릅니다.",
      "wealth": "과도한 자신감으로 무리한 사업 확장을 하지 않도록 하세요.",
      "advice": "리더일수록 귀를 열고, 결정 전에 한 번 더 숙고하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-1",
    "nameKo": "컵 에이스 (Ace of Cups)",
    "nameEn": "Ace of Cups",
    "number": "1",
    "arcana": "minor",
    "suit": "cups",
    "rank": 1,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/36/Cups01.jpg",
    "keywordsUp": [
      "새로운 사랑",
      "감정의 충만",
      "직관",
      "치유",
      "기쁨"
    ],
    "keywordsRev": [
      "감정 억압",
      "공허함",
      "막힌 감정",
      "실망"
    ],
    "upright": {
      "general": "마음이 사랑과 기쁨으로 차오르는 새로운 감정의 시작입니다.",
      "love": "새로운 사랑이 시작되거나 관계에 깊은 감정이 흘러넘칩니다.",
      "career": "좋아하는 일에서 보람을 느끼고 창의적인 영감이 샘솟습니다.",
      "wealth": "마음이 넉넉해지는 선물이나 뜻밖의 기쁜 소식이 있습니다.",
      "advice": "마음을 열고 받는 사랑과 주는 사랑을 모두 허락하세요."
    },
    "reversed": {
      "general": "감정을 억누르거나 마음이 공허하게 느껴지는 시기입니다.",
      "love": "표현하지 못한 감정이 쌓여 관계가 메마를 수 있습니다.",
      "career": "일에서 즐거움을 잃고 의미를 찾지 못하고 있습니다.",
      "wealth": "감정적인 보상 심리로 지출이 늘 수 있습니다.",
      "advice": "자신의 감정을 먼저 인정하고 스스로를 다정하게 돌보세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-2",
    "nameKo": "컵 2 (Two of Cups)",
    "nameEn": "Two of Cups",
    "number": "2",
    "arcana": "minor",
    "suit": "cups",
    "rank": 2,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f8/Cups02.jpg",
    "keywordsUp": [
      "결합",
      "상호 끌림",
      "파트너십",
      "화해",
      "교감"
    ],
    "keywordsRev": [
      "불균형",
      "오해",
      "엇갈림",
      "신뢰 균열"
    ],
    "upright": {
      "general": "마음이 통하는 사람과의 조화로운 연결이 이루어집니다.",
      "love": "서로에게 끌리는 강한 교감과 연애의 시작, 혹은 화해가 이뤄집니다.",
      "career": "마음이 맞는 파트너와 협력하여 좋은 성과를 냅니다.",
      "wealth": "신뢰할 수 있는 동업이나 공동 투자가 이익을 줍니다.",
      "advice": "상대와 동등한 마음으로 진심을 주고받으세요."
    },
    "reversed": {
      "general": "관계의 균형이 깨지거나 서로의 마음이 엇갈립니다.",
      "love": "오해나 감정의 온도 차이로 관계가 서먹해집니다.",
      "career": "협업에서 의견 차이로 신뢰가 흔들릴 수 있습니다.",
      "wealth": "공동 자금이나 동업 관계에서 분쟁에 주의하세요.",
      "advice": "먼저 오해의 원인을 짚고 솔직하게 대화를 시도하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-3",
    "nameKo": "컵 3 (Three of Cups)",
    "nameEn": "Three of Cups",
    "number": "3",
    "arcana": "minor",
    "suit": "cups",
    "rank": 3,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/7/7a/Cups03.jpg",
    "keywordsUp": [
      "우정",
      "축하",
      "모임",
      "공동체",
      "즐거움"
    ],
    "keywordsRev": [
      "과잉",
      "소외",
      "제3자 개입",
      "가십"
    ],
    "upright": {
      "general": "친구들과 함께 기쁨을 나누는 축하와 즐거운 모임의 시기입니다.",
      "love": "즐거운 모임에서 인연을 만나거나 주변의 축하를 받는 관계입니다.",
      "career": "팀워크가 좋아 함께 성과를 축하할 일이 생깁니다.",
      "wealth": "모임과 축하 자리로 지출이 있지만 그만큼 즐거움도 큽니다.",
      "advice": "소중한 사람들과 기쁨을 나누며 에너지를 충전하세요."
    },
    "reversed": {
      "general": "지나친 놀이나 과잉으로 균형이 무너지거나 소외감을 느낍니다.",
      "love": "제3자의 개입이나 소문이 관계를 흔들 수 있습니다.",
      "career": "사내 가십이나 파벌에 휘말리지 않도록 주의하세요.",
      "wealth": "유흥과 모임 비용이 과해지지 않도록 조절하세요.",
      "advice": "어울림도 좋지만 나만의 경계와 절제를 지키세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-4",
    "nameKo": "컵 4 (Four of Cups)",
    "nameEn": "Four of Cups",
    "number": "4",
    "arcana": "minor",
    "suit": "cups",
    "rank": 4,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/35/Cups04.jpg",
    "keywordsUp": [
      "권태",
      "무관심",
      "성찰",
      "놓친 기회",
      "불만"
    ],
    "keywordsRev": [
      "새로운 관심",
      "깨달음",
      "기회 수용",
      "무기력 탈출"
    ],
    "upright": {
      "general": "주어진 것에 만족하지 못하고 권태로움에 빠져 기회를 놓치고 있습니다.",
      "love": "관계가 지루하게 느껴지거나 다가오는 마음을 알아채지 못합니다.",
      "career": "일에 흥미를 잃어 새로운 제안도 시큰둥하게 느껴집니다.",
      "wealth": "새로운 기회에 무관심해 이익을 놓칠 수 있습니다.",
      "advice": "잠시 멈춰 성찰하되, 눈앞에 내밀어진 기회도 살펴보세요."
    },
    "reversed": {
      "general": "무기력함에서 벗어나 새로운 관심과 의욕이 되살아납니다.",
      "love": "다시 마음이 움직이며 새로운 인연이나 관계 회복에 열립니다.",
      "career": "새로운 목표를 찾고 다시 움직일 동기가 생깁니다.",
      "wealth": "놓쳤던 기회를 다시 잡을 수 있습니다.",
      "advice": "다가온 새 기회를 열린 마음으로 받아들이세요."
    },
    "tone": [
      -1,
      1
    ]
  },
  {
    "id": "cups-5",
    "nameKo": "컵 5 (Five of Cups)",
    "nameEn": "Five of Cups",
    "number": "5",
    "arcana": "minor",
    "suit": "cups",
    "rank": 5,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d7/Cups05.jpg",
    "keywordsUp": [
      "상실",
      "후회",
      "슬픔",
      "실망",
      "미련"
    ],
    "keywordsRev": [
      "회복",
      "용서",
      "수용",
      "다시 일어섬"
    ],
    "upright": {
      "general": "잃은 것에 대한 슬픔과 후회가 큽니다. 하지만 아직 남아있는 것도 있습니다.",
      "love": "이별이나 실망으로 마음이 아프고 지난 일에 미련이 남습니다.",
      "career": "실패나 기대에 못 미친 결과로 낙담할 수 있습니다.",
      "wealth": "손실이 발생할 수 있으나 전부를 잃은 것은 아닙니다.",
      "advice": "쓰러진 컵만 보지 말고 뒤에 남아있는 두 개의 컵을 보세요."
    },
    "reversed": {
      "general": "상실의 아픔을 받아들이고 서서히 회복의 길로 들어섭니다.",
      "love": "과거의 상처를 용서하고 새로운 시작을 준비합니다.",
      "career": "실패에서 교훈을 얻고 다시 도전할 힘을 얻습니다.",
      "wealth": "손실을 정리하고 재정을 회복할 계획을 세웁니다.",
      "advice": "지난 일을 놓아주고 남아있는 가능성에 집중하세요."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "cups-6",
    "nameKo": "컵 6 (Six of Cups)",
    "nameEn": "Six of Cups",
    "number": "6",
    "arcana": "minor",
    "suit": "cups",
    "rank": 6,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/1/17/Cups06.jpg",
    "keywordsUp": [
      "추억",
      "순수함",
      "향수",
      "재회",
      "따뜻한 마음"
    ],
    "keywordsRev": [
      "과거 집착",
      "미성숙",
      "현실 회피",
      "성장의 필요"
    ],
    "upright": {
      "general": "따뜻한 추억과 순수한 마음이 위로가 됩니다. 옛 인연과의 반가운 만남이 있습니다.",
      "love": "첫사랑 같은 순수한 감정이나 옛 연인과의 재회 가능성이 있습니다.",
      "career": "예전 경험이나 인맥이 현재의 일에 도움이 됩니다.",
      "wealth": "가족이나 지인의 도움, 혹은 작은 선물을 받습니다.",
      "advice": "과거의 따뜻함에서 힘을 얻되 현재를 살아가세요."
    },
    "reversed": {
      "general": "과거에 머물러 현재의 변화를 받아들이지 못하고 있습니다.",
      "love": "지나간 연인에 대한 미련이 새로운 관계를 막습니다.",
      "career": "예전 방식만 고집하면 발전이 더딥니다.",
      "wealth": "추억이 담긴 소비나 감정적인 지출을 조심하세요.",
      "advice": "추억은 추억으로 두고 앞으로 나아갈 용기를 내세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "cups-7",
    "nameKo": "컵 7 (Seven of Cups)",
    "nameEn": "Seven of Cups",
    "number": "7",
    "arcana": "minor",
    "suit": "cups",
    "rank": 7,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ae/Cups07.jpg",
    "keywordsUp": [
      "환상",
      "많은 선택지",
      "상상",
      "유혹",
      "혼란"
    ],
    "keywordsRev": [
      "현실 직시",
      "명확한 선택",
      "집중",
      "환상 깨짐"
    ],
    "upright": {
      "general": "선택지가 너무 많고 화려해 무엇이 진짜인지 구분하기 어렵습니다.",
      "love": "상대에 대한 환상이나 여러 사람 사이에서의 망설임이 있습니다.",
      "career": "여러 기회 중 실현 가능성이 높은 것을 가려내야 합니다.",
      "wealth": "달콤한 수익을 약속하는 제안은 꼼꼼히 검증하세요.",
      "advice": "꿈과 현실을 구분하고 하나의 목표에 집중하세요."
    },
    "reversed": {
      "general": "환상이 걷히고 현실을 분명하게 보게 됩니다. 선택이 명확해집니다.",
      "love": "상대를 있는 그대로 보게 되며 진짜 마음을 알게 됩니다.",
      "career": "우선순위가 정리되고 집중할 목표를 찾습니다.",
      "wealth": "현실적인 재정 계획을 세우고 불필요한 욕심을 내려놓습니다.",
      "advice": "명확해진 선택을 미루지 말고 실행으로 옮기세요."
    },
    "tone": [
      -1,
      1
    ]
  },
  {
    "id": "cups-8",
    "nameKo": "컵 8 (Eight of Cups)",
    "nameEn": "Eight of Cups",
    "number": "8",
    "arcana": "minor",
    "suit": "cups",
    "rank": 8,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/6/60/Cups08.jpg",
    "keywordsUp": [
      "떠남",
      "의미 추구",
      "내려놓음",
      "전환",
      "내면 여행"
    ],
    "keywordsRev": [
      "미련",
      "떠나지 못함",
      "두려움",
      "방황"
    ],
    "upright": {
      "general": "익숙하지만 더 이상 만족스럽지 않은 것을 뒤로하고 떠날 때입니다.",
      "love": "채워지지 않는 관계에서 벗어나 진정한 행복을 찾아 나섭니다.",
      "career": "의미 없는 일을 정리하고 새로운 길이나 진로를 탐색합니다.",
      "wealth": "더 이상 가치 없는 투자나 소비에서 손을 뗍니다.",
      "advice": "아쉬움이 남더라도 마음이 가리키는 방향으로 발걸음을 옮기세요."
    },
    "reversed": {
      "general": "떠나야 함을 알면서도 두려움과 미련 때문에 머물러 있습니다.",
      "love": "끝내야 할 관계를 붙잡고 있거나 떠났다가 다시 돌아옵니다.",
      "career": "변화가 필요하지만 결정을 내리지 못하고 방황합니다.",
      "wealth": "손을 떼야 할 투자에 계속 미련을 두고 있습니다.",
      "advice": "무엇이 나를 붙잡고 있는지 솔직하게 들여다보세요."
    },
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "cups-9",
    "nameKo": "컵 9 (Nine of Cups)",
    "nameEn": "Nine of Cups",
    "number": "9",
    "arcana": "minor",
    "suit": "cups",
    "rank": 9,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/2/24/Cups09.jpg",
    "keywordsUp": [
      "소원 성취",
      "만족",
      "행복",
      "풍족",
      "감사"
    ],
    "keywordsRev": [
      "욕심",
      "불만족",
      "허영",
      "기대 미달"
    ],
    "upright": {
      "general": "소원이 이루어지는 '위시 카드'입니다. 만족과 행복이 찾아옵니다.",
      "love": "바라던 관계가 이루어지거나 지금의 사랑에 깊은 만족을 느낍니다.",
      "career": "목표를 이루고 원하던 결과를 손에 넣습니다.",
      "wealth": "물질적으로 풍족하고 여유로운 시기입니다.",
      "advice": "이룬 것에 감사하며 지금의 행복을 충분히 누리세요."
    },
    "reversed": {
      "general": "원하는 것을 얻었지만 마음 한구석이 채워지지 않습니다.",
      "love": "겉으로는 괜찮아 보여도 관계에 대한 기대와 현실이 다릅니다.",
      "career": "결과가 기대에 조금 못 미치거나 만족감이 오래가지 않습니다.",
      "wealth": "과시나 사치로 풍요가 빠르게 줄어들 수 있습니다.",
      "advice": "더 많은 것보다 진짜 원하는 것이 무엇인지 생각해 보세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-10",
    "nameKo": "컵 10 (Ten of Cups)",
    "nameEn": "Ten of Cups",
    "number": "10",
    "arcana": "minor",
    "suit": "cups",
    "rank": 10,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/8/84/Cups10.jpg",
    "keywordsUp": [
      "가정의 행복",
      "조화",
      "완성된 사랑",
      "평화",
      "유대"
    ],
    "keywordsRev": [
      "가정 불화",
      "이상과 현실의 차이",
      "단절",
      "불균형"
    ],
    "upright": {
      "general": "가족과 사랑하는 사람들과의 깊은 행복과 조화가 완성되는 시기입니다.",
      "love": "결혼, 가정 등 오래도록 행복한 관계로 이어질 인연입니다.",
      "career": "일과 삶의 균형이 잘 맞고 동료들과 가족 같은 유대가 생깁니다.",
      "wealth": "가정의 재정이 안정되고 함께 누리는 풍요가 있습니다.",
      "advice": "곁에 있는 사람들에게 사랑을 표현하고 함께하는 시간을 늘리세요."
    },
    "reversed": {
      "general": "가까운 사람들과의 불화나 기대와 다른 현실로 마음이 무겁습니다.",
      "love": "이상적인 관계를 기대했지만 현실의 차이에 실망합니다.",
      "career": "일과 가정의 균형이 무너져 갈등이 생깁니다.",
      "wealth": "가족 간 금전 문제나 생활비 부담이 생길 수 있습니다.",
      "advice": "완벽한 그림보다 서로의 다름을 인정하는 대화가 먼저입니다."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-11",
    "nameKo": "컵 시종 (Page of Cups)",
    "nameEn": "Page of Cups",
    "number": "11",
    "arcana": "minor",
    "suit": "cups",
    "rank": 11,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/a/ad/Cups11.jpg",
    "keywordsUp": [
      "감수성",
      "직관적 메시지",
      "창의성",
      "고백",
      "순수함"
    ],
    "keywordsRev": [
      "감정 미성숙",
      "예민함",
      "비현실적 꿈",
      "감정 기복"
    ],
    "upright": {
      "general": "마음을 두드리는 따뜻한 소식이나 직관적인 영감이 찾아옵니다.",
      "love": "귀여운 고백이나 설레는 연락이 오고, 감정 표현이 풍부해집니다.",
      "career": "예술적·창의적인 아이디어가 떠오르고 새로운 배움이 즐겁습니다.",
      "wealth": "작은 행운이나 기분 좋은 금전 소식이 있습니다.",
      "advice": "마음이 전하는 작은 신호에 귀 기울이고 솔직하게 표현하세요."
    },
    "reversed": {
      "general": "감정 기복이 크고 작은 일에도 쉽게 상처받습니다.",
      "love": "감정적인 미숙함이나 비현실적인 기대로 관계가 흔들립니다.",
      "career": "아이디어가 현실성이 부족하거나 감정적으로 일을 처리합니다.",
      "wealth": "기분에 따른 충동구매를 조심하세요.",
      "advice": "감정을 존중하되 현실적인 시선도 함께 유지하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "cups-12",
    "nameKo": "컵 기사 (Knight of Cups)",
    "nameEn": "Knight of Cups",
    "number": "12",
    "arcana": "minor",
    "suit": "cups",
    "rank": 12,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Cups12.jpg",
    "keywordsUp": [
      "로맨스",
      "제안",
      "매력",
      "이상 추구",
      "낭만"
    ],
    "keywordsRev": [
      "변덕",
      "비현실성",
      "실망",
      "감정 과잉"
    ],
    "upright": {
      "general": "낭만적인 제안과 매력적인 기회가 찾아옵니다. 마음이 이끄는 대로 움직입니다.",
      "love": "로맨틱한 고백이나 프러포즈, 다정한 상대가 다가옵니다.",
      "career": "흥미로운 제안이나 창의적인 프로젝트 기회가 생깁니다.",
      "wealth": "조건을 꼼꼼히 확인한다면 좋은 제안이 될 수 있습니다.",
      "advice": "마음을 따르되 약속은 지킬 수 있는 만큼만 하세요."
    },
    "reversed": {
      "general": "달콤한 말과 현실이 다르거나 감정에 휩쓸려 판단이 흐려집니다.",
      "love": "말뿐인 로맨스나 변덕스러운 상대에 실망할 수 있습니다.",
      "career": "기대했던 제안이 무산되거나 비현실적인 계획에 시간을 낭비합니다.",
      "wealth": "감정적인 결정으로 손해를 볼 수 있습니다.",
      "advice": "말보다 행동을 보고 판단하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "cups-13",
    "nameKo": "컵 여왕 (Queen of Cups)",
    "nameEn": "Queen of Cups",
    "number": "13",
    "arcana": "minor",
    "suit": "cups",
    "rank": 13,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/6/62/Cups13.jpg",
    "keywordsUp": [
      "공감",
      "따뜻한 돌봄",
      "직관",
      "감성",
      "치유"
    ],
    "keywordsRev": [
      "감정 과부하",
      "의존",
      "경계 부족",
      "예민함"
    ],
    "upright": {
      "general": "깊은 공감과 직관으로 주변을 보듬는 따뜻한 에너지가 흐릅니다.",
      "love": "상대의 마음을 잘 헤아리는 다정하고 헌신적인 사랑입니다.",
      "career": "상담, 돌봄, 예술 등 감성이 필요한 일에서 능력을 발휘합니다.",
      "wealth": "직관을 믿되 감정적인 지출만 조절하면 안정을 유지합니다.",
      "advice": "타인을 돌보듯 자신의 마음도 따뜻하게 돌보세요."
    },
    "reversed": {
      "general": "타인의 감정을 지나치게 떠안아 지치거나 예민해집니다.",
      "love": "상대에게 지나치게 의존하거나 감정적으로 휘둘릴 수 있습니다.",
      "career": "감정적인 판단이 업무에 영향을 미치지 않게 주의하세요.",
      "wealth": "남을 돕느라 자신의 재정을 소홀히 할 수 있습니다.",
      "advice": "건강한 경계를 세우고 나를 먼저 채우세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "cups-14",
    "nameKo": "컵 왕 (King of Cups)",
    "nameEn": "King of Cups",
    "number": "14",
    "arcana": "minor",
    "suit": "cups",
    "rank": 14,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/0/04/Cups14.jpg",
    "keywordsUp": [
      "감정적 성숙",
      "안정",
      "관대함",
      "포용력",
      "침착함"
    ],
    "keywordsRev": [
      "감정 조절 실패",
      "냉담",
      "조종",
      "회피"
    ],
    "upright": {
      "general": "감정과 이성의 균형을 잡고 침착하게 상황을 다스리는 성숙한 기운입니다.",
      "love": "포용력 있고 안정적인 상대, 혹은 성숙한 관계로 발전합니다.",
      "career": "차분한 리더십과 배려로 팀을 안정적으로 이끕니다.",
      "wealth": "감정에 휘둘리지 않는 현명한 재정 판단을 합니다.",
      "advice": "폭풍 속에서도 마음의 중심을 지키며 너그럽게 대하세요."
    },
    "reversed": {
      "general": "감정을 억누르다 폭발하거나 차갑게 거리를 둘 수 있습니다.",
      "love": "속마음을 숨기거나 감정적으로 상대를 조종하려 할 수 있습니다.",
      "career": "감정 기복이 업무 판단에 영향을 줍니다.",
      "wealth": "기분에 따른 재정 결정이 불안정을 부릅니다.",
      "advice": "감정을 회피하지 말고 건강하게 표현하는 법을 찾으세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "swords-1",
    "nameKo": "소드 에이스 (Ace of Swords)",
    "nameEn": "Ace of Swords",
    "number": "1",
    "arcana": "minor",
    "suit": "swords",
    "rank": 1,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/1/1a/Swords01.jpg",
    "keywordsUp": [
      "명료함",
      "진실",
      "돌파구",
      "결단",
      "새로운 생각"
    ],
    "keywordsRev": [
      "혼란",
      "잘못된 판단",
      "소통 오류",
      "날카로운 말"
    ],
    "upright": {
      "general": "안개가 걷히듯 생각이 명료해지고 문제의 핵심을 꿰뚫는 돌파구가 열립니다.",
      "love": "솔직한 대화로 관계의 진실이 분명해집니다.",
      "career": "명확한 아이디어와 논리로 문제를 해결하고 앞서 나갑니다.",
      "wealth": "냉철한 분석이 재정 문제의 해결책을 찾아줍니다.",
      "advice": "진실을 직면하고 명확한 결단을 내리세요."
    },
    "reversed": {
      "general": "생각이 엉키고 판단이 흐려져 혼란스러운 상황입니다.",
      "love": "날카로운 말이 상처를 주거나 오해가 커질 수 있습니다.",
      "career": "잘못된 정보나 성급한 판단으로 방향을 잃을 수 있습니다.",
      "wealth": "충분한 정보 없이 결정하면 손실이 생깁니다.",
      "advice": "결정 전에 사실관계를 다시 확인하고 말을 신중히 고르세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "swords-2",
    "nameKo": "소드 2 (Two of Swords)",
    "nameEn": "Two of Swords",
    "number": "2",
    "arcana": "minor",
    "suit": "swords",
    "rank": 2,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9e/Swords02.jpg",
    "keywordsUp": [
      "교착 상태",
      "결정 보류",
      "균형",
      "회피",
      "휴전"
    ],
    "keywordsRev": [
      "결정의 순간",
      "정보 과다",
      "혼란",
      "진실 직면"
    ],
    "upright": {
      "general": "두 가지 선택 사이에서 결정을 내리지 못하고 눈을 가린 채 멈춰 있습니다.",
      "love": "마음을 정하지 못하거나 갈등을 피하며 관계가 정체됩니다.",
      "career": "중요한 결정을 미루고 있거나 두 의견 사이에서 중립을 지키고 있습니다.",
      "wealth": "투자 결정을 앞두고 망설이는 상태입니다. 정보가 더 필요합니다.",
      "advice": "눈가리개를 벗고 감정과 사실을 모두 고려해 결정하세요."
    },
    "reversed": {
      "general": "더 이상 미룰 수 없는 결정의 순간이 다가옵니다.",
      "love": "피하던 문제가 드러나며 선택을 해야 할 때가 왔습니다.",
      "career": "정보가 너무 많아 혼란스럽지만 결단이 필요합니다.",
      "wealth": "미뤄온 재정 결정을 이제는 내려야 합니다.",
      "advice": "완벽한 답은 없으니 지금의 최선을 선택하세요."
    },
    "tone": [
      -1,
      0
    ]
  },
  {
    "id": "swords-3",
    "nameKo": "소드 3 (Three of Swords)",
    "nameEn": "Three of Swords",
    "number": "3",
    "arcana": "minor",
    "suit": "swords",
    "rank": 3,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/0/02/Swords03.jpg",
    "keywordsUp": [
      "상처",
      "슬픔",
      "이별",
      "아픈 진실",
      "실망"
    ],
    "keywordsRev": [
      "회복",
      "용서",
      "상처 치유",
      "슬픔 극복"
    ],
    "upright": {
      "general": "마음을 찌르는 아픈 진실이나 슬픔을 마주하게 됩니다.",
      "love": "이별, 배신, 삼각관계 등으로 마음에 상처를 받을 수 있습니다.",
      "career": "실망스러운 소식이나 비판으로 마음이 아플 수 있습니다.",
      "wealth": "예상치 못한 손실로 속상할 수 있습니다.",
      "advice": "아픔을 부정하지 말고 충분히 슬퍼한 뒤 털어내세요."
    },
    "reversed": {
      "general": "상처가 서서히 아물고 슬픔에서 회복되기 시작합니다.",
      "love": "지난 상처를 용서하고 관계를 회복하거나 홀가분하게 놓아줍니다.",
      "career": "비판을 성장의 계기로 삼아 다시 일어섭니다.",
      "wealth": "손실의 충격에서 벗어나 재정을 정비합니다.",
      "advice": "아픈 기억을 놓아주고 스스로를 다독이세요."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "swords-4",
    "nameKo": "소드 4 (Four of Swords)",
    "nameEn": "Four of Swords",
    "number": "4",
    "arcana": "minor",
    "suit": "swords",
    "rank": 4,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/b/bf/Swords04.jpg",
    "keywordsUp": [
      "휴식",
      "회복",
      "명상",
      "재충전",
      "고요"
    ],
    "keywordsRev": [
      "불안",
      "휴식 부족",
      "번아웃",
      "재가동"
    ],
    "upright": {
      "general": "몸과 마음을 쉬게 하며 재충전해야 하는 시기입니다.",
      "love": "관계에 잠시 거리를 두고 생각을 정리하는 시간이 필요합니다.",
      "career": "무리하게 달리기보다 휴식과 재정비가 성과를 높입니다.",
      "wealth": "큰 결정은 잠시 미루고 현재 상태를 유지하세요.",
      "advice": "잠시 멈추는 것도 앞으로 나아가는 방법입니다."
    },
    "reversed": {
      "general": "쉬어야 하는데 쉬지 못해 피로가 쌓이거나, 휴식을 끝내고 다시 움직일 때입니다.",
      "love": "충분한 대화 없이 서둘러 관계를 정리하거나 재개하려 합니다.",
      "career": "번아웃 직전이니 의식적으로 휴식을 취하세요.",
      "wealth": "불안감에 성급한 재정 결정을 하지 않도록 주의하세요.",
      "advice": "마음이 불안할수록 호흡을 고르고 쉼을 우선하세요."
    },
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "swords-5",
    "nameKo": "소드 5 (Five of Swords)",
    "nameEn": "Five of Swords",
    "number": "5",
    "arcana": "minor",
    "suit": "swords",
    "rank": 5,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/2/23/Swords05.jpg",
    "keywordsUp": [
      "갈등",
      "패배",
      "이기적 승리",
      "불화",
      "소모전"
    ],
    "keywordsRev": [
      "화해",
      "갈등 종결",
      "후회",
      "용서"
    ],
    "upright": {
      "general": "이겨도 남는 것이 없는 소모적인 갈등입니다. 승패보다 관계를 생각하세요.",
      "love": "말다툼에서 이기려다 상대의 마음을 잃을 수 있습니다.",
      "career": "경쟁에서 무리한 방식은 평판을 해칠 수 있습니다.",
      "wealth": "돈 문제로 인한 다툼이나 불공정한 거래를 조심하세요.",
      "advice": "꼭 이겨야 하는 싸움인지 스스로에게 물어보세요."
    },
    "reversed": {
      "general": "소모적인 갈등을 끝내고 화해의 손을 내밀 때입니다.",
      "love": "다툼 후 서로 사과하며 관계가 회복될 수 있습니다.",
      "career": "갈등이 정리되고 협력의 분위기가 형성됩니다.",
      "wealth": "금전 분쟁을 원만하게 정리할 수 있습니다.",
      "advice": "자존심보다 평화를 선택하고 먼저 다가가세요."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "swords-6",
    "nameKo": "소드 6 (Six of Swords)",
    "nameEn": "Six of Swords",
    "number": "6",
    "arcana": "minor",
    "suit": "swords",
    "rank": 6,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/2/29/Swords06.jpg",
    "keywordsUp": [
      "전환",
      "이동",
      "회복",
      "어려움 탈출",
      "여행"
    ],
    "keywordsRev": [
      "정체",
      "미해결 문제",
      "변화 저항",
      "과거의 짐"
    ],
    "upright": {
      "general": "힘든 시기를 지나 더 평온한 곳으로 옮겨가는 전환기입니다.",
      "love": "어려웠던 관계가 점차 안정되거나 아픈 과거를 떠나 새 출발합니다.",
      "career": "이직, 부서 이동 등 더 나은 환경으로의 변화가 있습니다.",
      "wealth": "재정적 어려움에서 서서히 벗어납니다.",
      "advice": "지난 문제는 뒤로하고 더 나은 방향으로 천천히 나아가세요."
    },
    "reversed": {
      "general": "변화가 필요하지만 해결되지 않은 문제가 발목을 잡습니다.",
      "love": "과거의 문제를 정리하지 못해 관계가 제자리걸음입니다.",
      "career": "이동이나 전환이 지연되거나 기존 문제가 따라옵니다.",
      "wealth": "해결하지 못한 빚이나 문제가 재정을 압박합니다.",
      "advice": "새 출발 전에 짊어진 짐을 먼저 정리하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "swords-7",
    "nameKo": "소드 7 (Seven of Swords)",
    "nameEn": "Seven of Swords",
    "number": "7",
    "arcana": "minor",
    "suit": "swords",
    "rank": 7,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/34/Swords07.jpg",
    "keywordsUp": [
      "전략",
      "은밀함",
      "기만",
      "꾀",
      "단독 행동"
    ],
    "keywordsRev": [
      "진실 드러남",
      "양심",
      "고백",
      "전략 수정"
    ],
    "upright": {
      "general": "전략적으로 움직여야 하는 때이지만 속임수나 숨겨진 의도를 경계해야 합니다.",
      "love": "상대가 무언가를 숨기고 있거나 솔직하지 못한 상황일 수 있습니다.",
      "career": "치밀한 전략이 필요하며 정보 유출이나 뒤통수에 주의하세요.",
      "wealth": "사기나 부정한 거래에 특히 주의가 필요합니다.",
      "advice": "영리하게 행동하되 정직함을 잃지 마세요."
    },
    "reversed": {
      "general": "숨겨졌던 진실이 드러나거나 양심의 목소리를 따르게 됩니다.",
      "love": "감춰둔 이야기가 밝혀지며 관계의 진실을 마주합니다.",
      "career": "잘못된 방법을 바로잡고 정공법으로 돌아옵니다.",
      "wealth": "숨겨진 비용이나 문제가 드러나 대처할 수 있습니다.",
      "advice": "편법보다 정직한 방법이 결국 더 멀리 갑니다."
    },
    "tone": [
      -1,
      1
    ]
  },
  {
    "id": "swords-8",
    "nameKo": "소드 8 (Eight of Swords)",
    "nameEn": "Eight of Swords",
    "number": "8",
    "arcana": "minor",
    "suit": "swords",
    "rank": 8,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a7/Swords08.jpg",
    "keywordsUp": [
      "속박감",
      "제한",
      "자기 제약",
      "무력감",
      "두려움"
    ],
    "keywordsRev": [
      "해방",
      "새로운 관점",
      "자기 수용",
      "탈출"
    ],
    "upright": {
      "general": "스스로 만든 두려움과 생각에 갇혀 움직이지 못한다고 느낍니다.",
      "love": "관계에서 답답함을 느끼지만 벗어날 방법이 없다고 생각합니다.",
      "career": "제한된 상황에 갇힌 느낌이지만 실제로는 선택지가 있습니다.",
      "wealth": "재정적 압박감이 크지만 생각보다 해결책이 가까이 있습니다.",
      "advice": "눈가리개는 스스로 벗을 수 있습니다. 생각의 틀을 깨보세요."
    },
    "reversed": {
      "general": "나를 가두던 두려움에서 벗어나 자유를 되찾습니다.",
      "love": "답답한 관계 패턴에서 벗어나 새로운 관점을 얻습니다.",
      "career": "제약을 극복하고 새로운 기회를 찾아 나섭니다.",
      "wealth": "재정적 압박에서 벗어날 실마리를 찾습니다.",
      "advice": "한 걸음씩 밖으로 나오면 길이 보입니다."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "swords-9",
    "nameKo": "소드 9 (Nine of Swords)",
    "nameEn": "Nine of Swords",
    "number": "9",
    "arcana": "minor",
    "suit": "swords",
    "rank": 9,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/2/2f/Swords09.jpg",
    "keywordsUp": [
      "불안",
      "걱정",
      "악몽",
      "스트레스",
      "과도한 생각"
    ],
    "keywordsRev": [
      "불안 해소",
      "희망",
      "회복",
      "도움 요청"
    ],
    "upright": {
      "general": "걱정과 불안이 밤잠을 설치게 합니다. 생각이 실제보다 상황을 크게 만들고 있습니다.",
      "love": "관계에 대한 불안과 의심으로 혼자 마음고생을 합니다.",
      "career": "업무 스트레스와 걱정이 크지만 실제 상황은 생각만큼 나쁘지 않습니다.",
      "wealth": "돈 걱정이 커서 마음이 불안합니다. 현실적인 점검이 필요합니다.",
      "advice": "걱정을 글로 적어보고, 믿을 수 있는 사람과 나누세요."
    },
    "reversed": {
      "general": "불안이 서서히 걷히고 마음에 평온이 돌아옵니다.",
      "love": "털어놓은 고민이 해결되며 관계에 대한 불안이 줄어듭니다.",
      "career": "스트레스의 원인을 해결하고 회복의 길로 들어섭니다.",
      "wealth": "재정 걱정에서 조금씩 벗어날 방법을 찾습니다.",
      "advice": "혼자 끙끙 앓지 말고 도움을 요청하세요."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "swords-10",
    "nameKo": "소드 10 (Ten of Swords)",
    "nameEn": "Ten of Swords",
    "number": "10",
    "arcana": "minor",
    "suit": "swords",
    "rank": 10,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d4/Swords10.jpg",
    "keywordsUp": [
      "끝",
      "바닥",
      "고통의 정점",
      "종결",
      "새벽 직전"
    ],
    "keywordsRev": [
      "회복",
      "재기",
      "최악은 지남",
      "재생"
    ],
    "upright": {
      "general": "더 이상 나빠질 수 없는 바닥에 이르렀지만, 이제 남은 것은 올라가는 일뿐입니다.",
      "love": "관계가 끝을 맞이하거나 힘든 상황이 정점에 이릅니다.",
      "career": "프로젝트의 실패나 큰 좌절을 겪을 수 있지만 새 출발의 계기가 됩니다.",
      "wealth": "큰 손실이 생길 수 있으니 리스크를 미리 정리하세요.",
      "advice": "끝을 인정해야 새로운 시작이 옵니다. 어둠 뒤에 새벽이 옵니다."
    },
    "reversed": {
      "general": "최악의 시기는 지나가고 서서히 회복이 시작됩니다.",
      "love": "아픈 이별에서 회복하며 다시 사랑할 힘을 얻습니다.",
      "career": "실패에서 다시 일어나 재기를 준비합니다.",
      "wealth": "손실을 회복할 기회가 조금씩 찾아옵니다.",
      "advice": "상처를 돌보며 작은 회복부터 차근차근 쌓아가세요."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "swords-11",
    "nameKo": "소드 시종 (Page of Swords)",
    "nameEn": "Page of Swords",
    "number": "11",
    "arcana": "minor",
    "suit": "swords",
    "rank": 11,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/4/4c/Swords11.jpg",
    "keywordsUp": [
      "호기심",
      "탐구심",
      "경계심",
      "새로운 정보",
      "예리함"
    ],
    "keywordsRev": [
      "험담",
      "성급한 말",
      "산만함",
      "정보 오용"
    ],
    "upright": {
      "general": "새로운 정보와 아이디어에 대한 호기심이 넘칩니다. 예리한 관찰력이 빛납니다.",
      "love": "상대에 대해 더 알고 싶은 마음이 크고 솔직한 대화가 오갑니다.",
      "career": "새로운 지식과 기술을 배우고 날카로운 분석력을 발휘합니다.",
      "wealth": "정보를 꼼꼼히 조사하면 좋은 재정 기회를 발견합니다.",
      "advice": "질문하고 배우되 들은 것을 모두 믿지는 마세요."
    },
    "reversed": {
      "general": "성급한 말이나 험담이 문제를 일으킬 수 있습니다.",
      "love": "말실수나 의심이 관계에 불필요한 갈등을 만듭니다.",
      "career": "생각만 많고 실행이 없거나 정보를 잘못 다룰 수 있습니다.",
      "wealth": "검증되지 않은 정보로 투자하지 마세요.",
      "advice": "말하기 전에 한 번 더 생각하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "swords-12",
    "nameKo": "소드 기사 (Knight of Swords)",
    "nameEn": "Knight of Swords",
    "number": "12",
    "arcana": "minor",
    "suit": "swords",
    "rank": 12,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/b/b0/Swords12.jpg",
    "keywordsUp": [
      "돌진",
      "야망",
      "빠른 판단",
      "직설",
      "행동력"
    ],
    "keywordsRev": [
      "성급함",
      "무례함",
      "충돌",
      "방향 없는 질주"
    ],
    "upright": {
      "general": "목표를 향해 거침없이 돌진하는 강한 추진력의 시기입니다.",
      "love": "직설적이고 적극적인 고백이나 빠른 관계 진전이 있습니다.",
      "career": "빠른 판단과 행동력으로 경쟁에서 앞서 나갑니다.",
      "wealth": "빠른 결정이 이익을 주지만 충분한 검토도 필요합니다.",
      "advice": "추진력을 살리되 주변 사람들을 배려하세요."
    },
    "reversed": {
      "general": "생각 없이 돌진하다 충돌하거나 무례한 말로 적을 만듭니다.",
      "love": "공격적인 말투나 성급함이 상대를 지치게 합니다.",
      "career": "무리한 강행이나 동료와의 충돌에 주의하세요.",
      "wealth": "성급한 투자로 손실을 볼 위험이 있습니다.",
      "advice": "속도를 늦추고 말과 행동의 결과를 먼저 생각하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "swords-13",
    "nameKo": "소드 여왕 (Queen of Swords)",
    "nameEn": "Queen of Swords",
    "number": "13",
    "arcana": "minor",
    "suit": "swords",
    "rank": 13,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d4/Swords13.jpg",
    "keywordsUp": [
      "독립성",
      "명확한 판단",
      "솔직함",
      "지성",
      "경계 설정"
    ],
    "keywordsRev": [
      "냉정함",
      "비판적 태도",
      "고립",
      "날 선 말"
    ],
    "upright": {
      "general": "감정에 휩쓸리지 않고 명확하고 공정하게 판단하는 지혜가 빛납니다.",
      "love": "솔직하고 분명한 소통으로 관계의 건강한 경계를 세웁니다.",
      "career": "객관적이고 논리적인 판단으로 신뢰를 얻습니다.",
      "wealth": "냉철한 분석과 원칙 있는 재정 관리가 안정을 줍니다.",
      "advice": "솔직하되 진실을 따뜻하게 전하는 법을 잊지 마세요."
    },
    "reversed": {
      "general": "지나치게 차갑고 비판적인 태도가 사람들을 멀어지게 합니다.",
      "love": "날 선 말이나 냉담함이 상대에게 상처를 줄 수 있습니다.",
      "career": "지나친 완벽주의와 비판이 팀 분위기를 해칩니다.",
      "wealth": "지나친 의심으로 좋은 기회를 놓칠 수 있습니다.",
      "advice": "이성과 함께 공감의 마음도 열어두세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "swords-14",
    "nameKo": "소드 왕 (King of Swords)",
    "nameEn": "King of Swords",
    "number": "14",
    "arcana": "minor",
    "suit": "swords",
    "rank": 14,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/33/Swords14.jpg",
    "keywordsUp": [
      "지적 권위",
      "공정함",
      "논리",
      "원칙",
      "전문성"
    ],
    "keywordsRev": [
      "독단",
      "냉혹함",
      "권력 남용",
      "조종"
    ],
    "upright": {
      "general": "논리와 원칙, 공정한 판단력으로 상황을 이끄는 지적인 리더의 기운입니다.",
      "love": "이성적이고 믿음직한 상대이거나 관계에서 명확한 결정을 내립니다.",
      "career": "전문성과 판단력으로 중요한 결정을 이끌고 권위를 인정받습니다.",
      "wealth": "전문가의 조언과 냉철한 판단이 재정적 이익을 가져옵니다.",
      "advice": "감정보다 사실과 원칙에 기반하여 공정하게 판단하세요."
    },
    "reversed": {
      "general": "원칙이 지나쳐 냉혹해지거나 권한을 남용할 수 있습니다.",
      "love": "상대를 논리로 누르거나 통제하려 할 수 있습니다.",
      "career": "독단적인 결정이나 권위적인 태도가 반발을 부릅니다.",
      "wealth": "계약 문제에 휘말리지 않도록 서류를 꼼꼼히 확인하세요.",
      "advice": "옳음을 주장하기 전에 상대의 입장도 헤아려 보세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "pentacles-1",
    "nameKo": "펜타클 에이스 (Ace of Pentacles)",
    "nameEn": "Ace of Pentacles",
    "number": "1",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 1,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Pents01.jpg",
    "keywordsUp": [
      "새로운 기회",
      "번영",
      "물질적 시작",
      "안정",
      "풍요의 씨앗"
    ],
    "keywordsRev": [
      "기회 상실",
      "계획 부족",
      "낭비",
      "불안정"
    ],
    "upright": {
      "general": "현실적인 성과로 이어질 새로운 기회가 손에 들어옵니다.",
      "love": "안정적이고 현실적인 관계가 시작되거나 관계가 한층 단단해집니다.",
      "career": "새로운 일자리, 계약, 사업 기회가 찾아옵니다.",
      "wealth": "새로운 수입원이나 좋은 투자 기회가 생기는 강력한 재물 카드입니다.",
      "advice": "눈앞의 기회를 꽉 잡고 차근차근 키워나가세요."
    },
    "reversed": {
      "general": "좋은 기회를 놓치거나 준비 부족으로 결실을 맺지 못할 수 있습니다.",
      "love": "현실적인 문제로 관계 진전이 늦어집니다.",
      "career": "기대했던 기회가 무산되거나 계획이 부실합니다.",
      "wealth": "낭비나 잘못된 투자로 돈이 새어나갈 수 있습니다.",
      "advice": "기초를 다시 다지고 현실적인 계획부터 세우세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "pentacles-2",
    "nameKo": "펜타클 2 (Two of Pentacles)",
    "nameEn": "Two of Pentacles",
    "number": "2",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 2,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/9/9f/Pents02.jpg",
    "keywordsUp": [
      "균형",
      "유연성",
      "멀티태스킹",
      "적응",
      "우선순위"
    ],
    "keywordsRev": [
      "과부하",
      "불균형",
      "혼란",
      "관리 실패"
    ],
    "upright": {
      "general": "여러 가지 일을 유연하게 조율하며 균형을 잡아가는 시기입니다.",
      "love": "바쁜 일상 속에서 연애와 생활의 균형을 맞춰야 합니다.",
      "career": "여러 업무를 동시에 처리하며 적응력을 발휘합니다.",
      "wealth": "수입과 지출을 잘 조율하면 안정적으로 운영할 수 있습니다.",
      "advice": "우선순위를 정하고 리듬감 있게 균형을 유지하세요."
    },
    "reversed": {
      "general": "너무 많은 일을 떠안아 균형이 무너지고 정신이 없습니다.",
      "love": "바쁨 때문에 연인에게 소홀해질 수 있습니다.",
      "career": "업무 과부하로 실수가 생기기 쉽습니다.",
      "wealth": "돌려막기식 재정 운영은 위험합니다.",
      "advice": "할 수 있는 만큼만 맡고 나머지는 과감히 내려놓으세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "pentacles-3",
    "nameKo": "펜타클 3 (Three of Pentacles)",
    "nameEn": "Three of Pentacles",
    "number": "3",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 3,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/4/42/Pents03.jpg",
    "keywordsUp": [
      "협업",
      "기술",
      "팀워크",
      "인정",
      "숙련"
    ],
    "keywordsRev": [
      "협력 부족",
      "대충함",
      "의견 불일치",
      "인정 부족"
    ],
    "upright": {
      "general": "협력과 전문 기술이 빛을 발하며 함께 의미 있는 것을 만들어 갑니다.",
      "love": "함께 노력하며 관계를 차근차근 쌓아가는 시기입니다.",
      "career": "팀 프로젝트에서 실력을 인정받고 전문성이 성장합니다.",
      "wealth": "기술과 실력에 대한 정당한 보상을 받습니다.",
      "advice": "각자의 역할을 존중하며 협력하면 더 큰 성과가 납니다."
    },
    "reversed": {
      "general": "팀워크가 맞지 않거나 일을 대충 처리해 성과가 떨어집니다.",
      "love": "관계를 위한 노력이 한쪽으로 치우쳐 있습니다.",
      "career": "협업 과정에서 의견 차이와 책임 회피가 생깁니다.",
      "wealth": "실력에 비해 보상이 적거나 품질 문제로 손해를 볼 수 있습니다.",
      "advice": "기본을 지키고 소통 방식을 점검하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "pentacles-4",
    "nameKo": "펜타클 4 (Four of Pentacles)",
    "nameEn": "Four of Pentacles",
    "number": "4",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 4,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/3/35/Pents04.jpg",
    "keywordsUp": [
      "소유",
      "안정 추구",
      "절약",
      "통제",
      "보수성"
    ],
    "keywordsRev": [
      "인색함",
      "집착",
      "손실",
      "지나친 통제"
    ],
    "upright": {
      "general": "가진 것을 지키며 안정을 추구하는 시기입니다. 다만 지나친 집착은 경계하세요.",
      "love": "관계에 대한 소유욕이나 안정을 중시하는 태도가 강해집니다.",
      "career": "현재의 위치를 지키는 데 집중하지만 변화에는 소극적입니다.",
      "wealth": "절약과 저축으로 자산을 지키는 데 유리합니다.",
      "advice": "지키는 것도 중요하지만 움켜쥐기만 하면 새것이 들어오지 않습니다."
    },
    "reversed": {
      "general": "지나친 집착이나 인색함이 오히려 손실을 부릅니다.",
      "love": "상대를 통제하려는 마음이 관계를 답답하게 합니다.",
      "career": "변화를 거부하다 기회를 놓칠 수 있습니다.",
      "wealth": "예상치 못한 지출이 생기거나 지나친 절약이 삶의 질을 떨어뜨립니다.",
      "advice": "적절히 나누고 흘려보낼 때 더 큰 흐름이 들어옵니다."
    },
    "tone": [
      0,
      -1
    ]
  },
  {
    "id": "pentacles-5",
    "nameKo": "펜타클 5 (Five of Pentacles)",
    "nameEn": "Five of Pentacles",
    "number": "5",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 5,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/9/96/Pents05.jpg",
    "keywordsUp": [
      "결핍",
      "어려움",
      "소외",
      "걱정",
      "시련"
    ],
    "keywordsRev": [
      "회복",
      "도움의 손길",
      "개선",
      "희망"
    ],
    "upright": {
      "general": "물질적·정서적으로 어려운 시기이지만 도움의 손길은 가까이 있습니다.",
      "love": "외로움이나 관계에서의 소외감을 느낄 수 있습니다.",
      "career": "일의 어려움이나 불안정한 상황으로 걱정이 생길 수 있습니다.",
      "wealth": "재정적 어려움이 있으니 지출을 줄이고 대비하세요.",
      "advice": "혼자 견디지 말고 주변의 도움과 지원을 찾아보세요."
    },
    "reversed": {
      "general": "어려운 시기가 지나가고 상황이 점차 나아집니다.",
      "love": "외로움에서 벗어나 따뜻한 위로와 관계를 회복합니다.",
      "career": "새로운 기회나 도움으로 상황이 개선됩니다.",
      "wealth": "재정 상황이 서서히 회복되기 시작합니다.",
      "advice": "도움을 받아들이고 희망을 놓지 마세요."
    },
    "tone": [
      -2,
      1
    ]
  },
  {
    "id": "pentacles-6",
    "nameKo": "펜타클 6 (Six of Pentacles)",
    "nameEn": "Six of Pentacles",
    "number": "6",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 6,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/a/a6/Pents06.jpg",
    "keywordsUp": [
      "나눔",
      "관대함",
      "도움",
      "공정한 교환",
      "후원"
    ],
    "keywordsRev": [
      "불공정",
      "일방적 관계",
      "부채",
      "조건부 호의"
    ],
    "upright": {
      "general": "주고받는 나눔과 도움의 흐름이 원활한 시기입니다.",
      "love": "서로 배려하며 공평하게 주고받는 따뜻한 관계입니다.",
      "career": "후원자나 상사의 도움을 받거나, 당신이 누군가를 돕게 됩니다.",
      "wealth": "도움을 받거나 베푼 만큼 돌아오는 재정 흐름이 있습니다.",
      "advice": "받은 만큼 베풀고, 베풀 때는 대가를 바라지 마세요."
    },
    "reversed": {
      "general": "주고받는 관계가 불공평하거나 조건이 붙은 호의를 경계해야 합니다.",
      "love": "한쪽만 희생하거나 주기만 하는 관계가 지속되고 있습니다.",
      "career": "불공정한 대우나 갑을 관계로 스트레스를 받습니다.",
      "wealth": "돈을 빌려주거나 빌리는 일은 신중하게 하세요.",
      "advice": "건강한 주고받음이 되도록 관계의 균형을 점검하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "pentacles-7",
    "nameKo": "펜타클 7 (Seven of Pentacles)",
    "nameEn": "Seven of Pentacles",
    "number": "7",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 7,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/6/6a/Pents07.jpg",
    "keywordsUp": [
      "인내",
      "장기 투자",
      "평가",
      "기다림",
      "노력의 성장"
    ],
    "keywordsRev": [
      "조급함",
      "낮은 성과",
      "방향 재검토",
      "포기"
    ],
    "upright": {
      "general": "뿌린 씨앗이 자라는 것을 기다리며 그간의 노력을 점검하는 시기입니다.",
      "love": "관계가 천천히 깊어지고 있으니 조급해하지 마세요.",
      "career": "장기적인 노력의 성과를 평가하고 다음 전략을 세울 때입니다.",
      "wealth": "장기 투자가 결실을 향해 가고 있으니 인내하세요.",
      "advice": "결과를 서두르지 말고 꾸준히 가꾸며 기다리세요."
    },
    "reversed": {
      "general": "노력에 비해 성과가 적어 답답하고 조급해집니다.",
      "love": "쏟은 마음만큼 돌아오지 않아 지칠 수 있습니다.",
      "career": "성과가 나지 않는 일에 계속 매달릴지 재검토가 필요합니다.",
      "wealth": "수익이 나지 않는 투자를 냉정하게 점검하세요.",
      "advice": "방향이 맞는지 점검하고 필요하면 전략을 바꾸세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "pentacles-8",
    "nameKo": "펜타클 8 (Eight of Pentacles)",
    "nameEn": "Eight of Pentacles",
    "number": "8",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 8,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/4/49/Pents08.jpg",
    "keywordsUp": [
      "성실함",
      "숙련",
      "장인정신",
      "노력",
      "배움"
    ],
    "keywordsRev": [
      "완벽주의",
      "반복의 지루함",
      "노력 부족",
      "방향 없는 노력"
    ],
    "upright": {
      "general": "한 땀 한 땀 성실하게 실력을 쌓아가는 장인정신의 시기입니다.",
      "love": "관계를 위해 꾸준히 노력하며 신뢰를 쌓아갑니다.",
      "career": "기술 습득, 공부, 자격증 준비에 매우 좋은 시기입니다.",
      "wealth": "성실한 노력과 실력 향상이 안정적인 수입으로 이어집니다.",
      "advice": "꾸준함이 최고의 재능입니다. 매일 조금씩 쌓아가세요."
    },
    "reversed": {
      "general": "반복되는 일에 지치거나 노력이 방향을 잃었습니다.",
      "love": "관계를 의무처럼 대하거나 노력이 부족할 수 있습니다.",
      "career": "완벽주의로 진도가 나가지 않거나 일에 의욕을 잃었습니다.",
      "wealth": "노력 대비 수입이 적어 회의감을 느낄 수 있습니다.",
      "advice": "목적을 다시 떠올리고 효율적인 방법을 찾아보세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "pentacles-9",
    "nameKo": "펜타클 9 (Nine of Pentacles)",
    "nameEn": "Nine of Pentacles",
    "number": "9",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 9,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/f/f0/Pents09.jpg",
    "keywordsUp": [
      "자립",
      "풍요",
      "여유",
      "자기 가치",
      "성취"
    ],
    "keywordsRev": [
      "과소비",
      "의존",
      "허영",
      "불안정한 독립"
    ],
    "upright": {
      "general": "스스로의 힘으로 이룬 풍요와 여유를 누리는 시기입니다.",
      "love": "혼자서도 충분히 행복한 자존감 높은 상태로 좋은 인연을 끌어당깁니다.",
      "career": "독립적으로 일하며 성과를 인정받고 자기 분야에서 자리를 잡습니다.",
      "wealth": "재정적으로 자립하고 여유로운 생활을 누립니다.",
      "advice": "스스로 이룬 것을 자랑스러워하고 자신에게 보상하세요."
    },
    "reversed": {
      "general": "겉으로는 풍요로워 보이지만 내실이 부족하거나 의존적입니다.",
      "love": "외로움을 감추고 있거나 관계에서 독립성을 잃었습니다.",
      "career": "성과를 보여주기 위한 무리가 따를 수 있습니다.",
      "wealth": "과소비나 사치로 재정이 흔들릴 수 있습니다.",
      "advice": "보여주는 삶보다 내실을 다지는 데 집중하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "pentacles-10",
    "nameKo": "펜타클 10 (Ten of Pentacles)",
    "nameEn": "Ten of Pentacles",
    "number": "10",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 10,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/4/42/Pents10.jpg",
    "keywordsUp": [
      "유산",
      "장기적 안정",
      "가족",
      "부의 완성",
      "전통"
    ],
    "keywordsRev": [
      "가족 갈등",
      "재산 문제",
      "불안정",
      "단기적 손실"
    ],
    "upright": {
      "general": "오랜 노력이 쌓여 오래도록 이어질 안정과 풍요를 이룹니다.",
      "love": "결혼, 가족 등 오래 지속될 안정적인 관계로 발전합니다.",
      "career": "안정적인 조직에서 장기적인 성공을 거두거나 가업을 이어갑니다.",
      "wealth": "부동산, 장기 자산 등 큰 재정적 안정이 찾아옵니다.",
      "advice": "단기 이익보다 오래 지속될 가치를 쌓으세요."
    },
    "reversed": {
      "general": "가족 간 갈등이나 재산 문제로 안정이 흔들릴 수 있습니다.",
      "love": "가족의 반대나 현실적 조건이 관계에 걸림돌이 됩니다.",
      "career": "조직의 불안정이나 기대했던 장기 계획이 틀어질 수 있습니다.",
      "wealth": "상속, 부동산 등 큰돈과 관련된 분쟁이나 손실에 주의하세요.",
      "advice": "돈보다 관계와 신뢰를 먼저 지키세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "pentacles-11",
    "nameKo": "펜타클 시종 (Page of Pentacles)",
    "nameEn": "Page of Pentacles",
    "number": "11",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 11,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/e/ec/Pents11.jpg",
    "keywordsUp": [
      "배움",
      "성실한 시작",
      "계획",
      "목표 설정",
      "실용성"
    ],
    "keywordsRev": [
      "게으름",
      "계획 미흡",
      "집중력 부족",
      "기회 무시"
    ],
    "upright": {
      "general": "현실적인 목표를 세우고 차근차근 배우며 시작하는 성실한 기운입니다.",
      "love": "진지하고 성실한 마음으로 천천히 다가오는 인연이 있습니다.",
      "career": "새로운 공부, 자격증, 인턴십 등 배움의 기회가 찾아옵니다.",
      "wealth": "저축 계획을 세우고 재테크 공부를 시작하기 좋은 때입니다.",
      "advice": "작은 목표부터 꾸준히 실천하세요."
    },
    "reversed": {
      "general": "계획만 세우고 실천하지 않거나 집중력이 떨어집니다.",
      "love": "관계에 대한 진지함이 부족하거나 표현이 서툽니다.",
      "career": "공부나 일에 게을러지거나 기회를 대수롭지 않게 넘깁니다.",
      "wealth": "재정 관리에 소홀해 작은 지출이 쌓입니다.",
      "advice": "미루던 일을 오늘 하나만이라도 시작하세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "pentacles-12",
    "nameKo": "펜타클 기사 (Knight of Pentacles)",
    "nameEn": "Knight of Pentacles",
    "number": "12",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 12,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/d/d5/Pents12.jpg",
    "keywordsUp": [
      "꾸준함",
      "책임감",
      "신중함",
      "인내",
      "성실"
    ],
    "keywordsRev": [
      "정체",
      "지루함",
      "고집",
      "게으름"
    ],
    "upright": {
      "general": "느리지만 확실하게 목표를 향해 나아가는 꾸준함과 책임감의 시기입니다.",
      "love": "성실하고 믿음직한 상대, 천천히 깊어지는 안정적인 관계입니다.",
      "career": "맡은 일을 끝까지 책임지며 신뢰를 쌓아 인정받습니다.",
      "wealth": "보수적이고 꾸준한 재정 관리가 확실한 결과를 가져옵니다.",
      "advice": "천천히 가더라도 멈추지 말고 한결같이 나아가세요."
    },
    "reversed": {
      "general": "지나친 신중함으로 정체되거나 일상이 지루하게 느껴집니다.",
      "love": "관계가 단조롭고 변화 없이 정체될 수 있습니다.",
      "career": "변화를 거부하는 고집이나 무기력이 발전을 막습니다.",
      "wealth": "지나친 보수성으로 기회를 놓칠 수 있습니다.",
      "advice": "안정 속에서도 작은 변화와 새로움을 시도해 보세요."
    },
    "tone": [
      1,
      -1
    ]
  },
  {
    "id": "pentacles-13",
    "nameKo": "펜타클 여왕 (Queen of Pentacles)",
    "nameEn": "Queen of Pentacles",
    "number": "13",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 13,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/8/88/Pents13.jpg",
    "keywordsUp": [
      "실용적 돌봄",
      "풍요",
      "안정감",
      "현실 감각",
      "따뜻함"
    ],
    "keywordsRev": [
      "일과 삶의 불균형",
      "과잉 보호",
      "물질 집착",
      "자기 소홀"
    ],
    "upright": {
      "general": "현실적인 지혜와 따뜻한 돌봄으로 삶을 풍요롭게 가꾸는 시기입니다.",
      "love": "편안하고 안정감을 주는 헌신적인 사랑입니다.",
      "career": "실용적인 능력과 배려로 일과 사람을 모두 잘 챙깁니다.",
      "wealth": "알뜰하면서도 여유 있는 재정 관리로 풍요를 누립니다.",
      "advice": "자신과 주변을 현실적으로 돌보며 일상의 풍요를 누리세요."
    },
    "reversed": {
      "general": "남을 챙기느라 자신을 소홀히 하거나 일과 삶의 균형이 무너집니다.",
      "love": "지나친 걱정과 간섭이 관계에 부담을 줍니다.",
      "career": "일에 치여 자신의 생활을 돌보지 못합니다.",
      "wealth": "물질에 대한 집착이나 불안이 커질 수 있습니다.",
      "advice": "자신을 돌보는 것도 중요한 책임임을 기억하세요."
    },
    "tone": [
      2,
      -1
    ]
  },
  {
    "id": "pentacles-14",
    "nameKo": "펜타클 왕 (King of Pentacles)",
    "nameEn": "King of Pentacles",
    "number": "14",
    "arcana": "minor",
    "suit": "pentacles",
    "rank": 14,
    "imgUrl": "https://upload.wikimedia.org/wikipedia/commons/1/1c/Pents14.jpg",
    "keywordsUp": [
      "부와 성공",
      "안정적 리더십",
      "사업 수완",
      "신뢰",
      "풍요"
    ],
    "keywordsRev": [
      "물질만능",
      "탐욕",
      "고집",
      "재정적 무리"
    ],
    "upright": {
      "general": "현실적인 성공과 풍요를 이룬 안정적인 리더의 기운입니다.",
      "love": "경제적으로 안정되고 든든한 상대, 혹은 믿음직한 관계입니다.",
      "career": "사업 수완을 발휘하여 큰 성공과 안정적인 지위를 얻습니다.",
      "wealth": "재물운이 매우 강하며 투자와 사업에서 성공을 거둡니다.",
      "advice": "풍요를 현명하게 관리하고 주변과 함께 나누세요."
    },
    "reversed": {
      "general": "돈과 성공에 대한 집착이 판단을 흐리게 합니다.",
      "love": "물질적인 조건만 중시하거나 고집스러운 태도가 관계를 해칩니다.",
      "career": "지나친 욕심이나 경직된 운영으로 사업이 흔들릴 수 있습니다.",
      "wealth": "무리한 투자나 탐욕으로 큰 손실을 볼 위험이 있습니다.",
      "advice": "돈은 목적이 아니라 수단임을 잊지 마세요."
    },
    "tone": [
      2,
      -1
    ]
  }
];
