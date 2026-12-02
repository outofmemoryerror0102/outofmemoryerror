export type Locale = 'vi' | 'en' | 'zh' | 'ja' | 'ko' | 'fr' | 'de' | 'es';

export interface UiText {
  starting: string;
  quality: string;
  auto: string;
  low: string;
  medium: string;
  high: string;
  veryHigh: string;
  pause: string;
  resume: string;
  closePanel: string;
  controls: string;
  deviceInfo: string;
  wasmLoaded: string;
  unknown: string;
  noWebgl: string;
  maxTexture: string;
  screen: string;
  viewport: string;
  pixelRatio: string;
  cpuThreads: string;
  estimatedRam: string;
  touch: string;
  touchPoints: string;
  platform: string;
  language: string;
  frameQuality: string;
  byScreen: string;
}

const texts: Record<Locale, UiText> = {
  vi: { starting: 'Đang khởi động…', quality: 'Chất lượng', auto: 'Tự động theo máy', low: 'Nhẹ', medium: 'Chuẩn', high: 'Cao', veryHigh: 'Rất cao', pause: 'Tạm dừng', resume: 'Tiếp tục', closePanel: 'Đóng bảng', controls: 'Điều khiển shader', deviceInfo: 'Thông tin thiết bị', wasmLoaded: 'đã nạp', unknown: 'Không đọc được', noWebgl: 'Không hỗ trợ WebGL 2.0', maxTexture: 'texture tối đa', screen: 'Màn hình', viewport: 'Vùng xem', pixelRatio: 'Tỉ lệ điểm ảnh', cpuThreads: 'Luồng CPU', estimatedRam: 'RAM ước lượng', touch: 'Cảm ứng', touchPoints: 'điểm', platform: 'Nền tảng', language: 'Ngôn ngữ', frameQuality: 'Khung hình', byScreen: 'Theo màn hình' },
  en: { starting: 'Starting…', quality: 'Quality', auto: 'Auto by device', low: 'Low', medium: 'Medium', high: 'High', veryHigh: 'Very high', pause: 'Pause', resume: 'Resume', closePanel: 'Close panel', controls: 'Shader controls', deviceInfo: 'Device information', wasmLoaded: 'loaded', unknown: 'Unavailable', noWebgl: 'WebGL 2.0 not supported', maxTexture: 'max texture', screen: 'Screen', viewport: 'Viewport', pixelRatio: 'Pixel ratio', cpuThreads: 'CPU threads', estimatedRam: 'Estimated RAM', touch: 'Touch', touchPoints: 'points', platform: 'Platform', language: 'Language', frameQuality: 'Frame resolution', byScreen: 'By screen' },
  zh: { starting: '正在启动…', quality: '质量', auto: '按设备自动', low: '低', medium: '中', high: '高', veryHigh: '很高', pause: '暂停', resume: '继续', closePanel: '关闭面板', controls: '着色器控制', deviceInfo: '设备信息', wasmLoaded: '已加载', unknown: '不可用', noWebgl: '不支持 WebGL 2.0', maxTexture: '最大纹理', screen: '屏幕', viewport: '视口', pixelRatio: '像素比', cpuThreads: 'CPU 线程', estimatedRam: '估计内存', touch: '触摸', touchPoints: '点', platform: '平台', language: '语言', frameQuality: '帧分辨率', byScreen: '按屏幕' },
  ja: { starting: '起動中…', quality: '品質', auto: '端末に自動', low: '低', medium: '中', high: '高', veryHigh: '最高', pause: '一時停止', resume: '再開', closePanel: 'パネルを閉じる', controls: 'シェーダー操作', deviceInfo: '端末情報', wasmLoaded: '読み込み済み', unknown: '取得不可', noWebgl: 'WebGL 2.0 非対応', maxTexture: '最大テクスチャ', screen: '画面', viewport: '表示領域', pixelRatio: 'ピクセル比', cpuThreads: 'CPU スレッド', estimatedRam: '推定 RAM', touch: 'タッチ', touchPoints: 'ポイント', platform: 'プラットフォーム', language: '言語', frameQuality: 'フレーム解像度', byScreen: '画面に合わせる' },
  ko: { starting: '시작 중…', quality: '품질', auto: '기기 자동', low: '낮음', medium: '보통', high: '높음', veryHigh: '매우 높음', pause: '일시정지', resume: '계속', closePanel: '패널 닫기', controls: '셰이더 제어', deviceInfo: '기기 정보', wasmLoaded: '로드됨', unknown: '읽을 수 없음', noWebgl: 'WebGL 2.0 미지원', maxTexture: '최대 텍스처', screen: '화면', viewport: '뷰포트', pixelRatio: '픽셀 비율', cpuThreads: 'CPU 스레드', estimatedRam: '예상 RAM', touch: '터치', touchPoints: '포인트', platform: '플랫폼', language: '언어', frameQuality: '프레임 해상도', byScreen: '화면 기준' },
  fr: { starting: 'Démarrage…', quality: 'Qualité', auto: 'Auto selon l’appareil', low: 'Faible', medium: 'Moyenne', high: 'Élevée', veryHigh: 'Très élevée', pause: 'Pause', resume: 'Reprendre', closePanel: 'Fermer le panneau', controls: 'Contrôles du shader', deviceInfo: 'Informations sur l’appareil', wasmLoaded: 'chargé', unknown: 'Indisponible', noWebgl: 'WebGL 2.0 non pris en charge', maxTexture: 'texture max', screen: 'Écran', viewport: 'Zone visible', pixelRatio: 'Ratio de pixels', cpuThreads: 'Threads CPU', estimatedRam: 'RAM estimée', touch: 'Tactile', touchPoints: 'points', platform: 'Plateforme', language: 'Langue', frameQuality: 'Résolution du cadre', byScreen: 'Selon l’écran' },
  de: { starting: 'Startet…', quality: 'Qualität', auto: 'Auto nach Gerät', low: 'Niedrig', medium: 'Mittel', high: 'Hoch', veryHigh: 'Sehr hoch', pause: 'Pause', resume: 'Fortsetzen', closePanel: 'Panel schließen', controls: 'Shader-Steuerung', deviceInfo: 'Geräteinformationen', wasmLoaded: 'geladen', unknown: 'Nicht verfügbar', noWebgl: 'WebGL 2.0 nicht unterstützt', maxTexture: 'max. Textur', screen: 'Bildschirm', viewport: 'Ansichtsbereich', pixelRatio: 'Pixelverhältnis', cpuThreads: 'CPU-Threads', estimatedRam: 'Geschätzter RAM', touch: 'Touch', touchPoints: 'Punkte', platform: 'Plattform', language: 'Sprache', frameQuality: 'Bildauflösung', byScreen: 'Nach Bildschirm' },
  es: { starting: 'Iniciando…', quality: 'Calidad', auto: 'Auto según el dispositivo', low: 'Baja', medium: 'Media', high: 'Alta', veryHigh: 'Muy alta', pause: 'Pausar', resume: 'Continuar', closePanel: 'Cerrar panel', controls: 'Controles del shader', deviceInfo: 'Información del dispositivo', wasmLoaded: 'cargado', unknown: 'No disponible', noWebgl: 'WebGL 2.0 no compatible', maxTexture: 'textura máx.', screen: 'Pantalla', viewport: 'Área visible', pixelRatio: 'Relación de píxeles', cpuThreads: 'Hilos de CPU', estimatedRam: 'RAM estimada', touch: 'Táctil', touchPoints: 'puntos', platform: 'Plataforma', language: 'Idioma', frameQuality: 'Resolución del marco', byScreen: 'Según la pantalla' },
};

export function detectLocale(): Locale {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const language of languages) {
    const code = language.toLowerCase().split('-')[0] as Locale;
    if (code in texts) return code;
  }
  return 'en';
}

export function getText(locale: Locale): UiText {
  return texts[locale];
}

export function localizeTierName(tierName: string, text: UiText): string {
  if (tierName === 'Nhẹ') return text.low;
  if (tierName === 'Chuẩn') return text.medium;
  if (tierName === 'Cao') return text.high;
  if (tierName === 'Rất cao') return text.veryHigh;
  return tierName;
}
