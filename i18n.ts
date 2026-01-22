import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { translations } from './translations';
import { Language } from './types';

export const SUPPORTED_LANGUAGES: Language[] = ['en', 'zh', 'ru'];
export const FALLBACK_LANGUAGE: Language = 'en';
const LANG_STORAGE_KEY = 'wegogym_lang';

// Minimal language overrides for zh/ru (fall back to English for missing keys)
const zhOverrides = {
  nav: {
    overview: '首页',
    protocols: '习惯',
    community: '社区',
    vault: '已保存训练',
    engine: '训练计划',
    nutrition: '我的饮食',
    analytics: '进度',
    voice: '语音教练',
    subscribe: '升级会员',
    admin: '管理面板',
    inbox: '收件箱'
  },
  common: {
    loading: '加载中...',
    status: '安全连接',
    save: '保存',
    cancel: '取消',
    delete: '删除',
    purge: '清除',
    discard: '放弃',
    sync: '同步',
    anonymous: '访客',
    points: '积分',
    streak: '连续天数',
    confirmPurge: '确定删除此内容吗？',
    continue: '继续',
    finish: '完成'
  },
  auth: {
    tagline: '你的口袋健身教练',
    connect: '登录',
    neuralHandshake: '欢迎回来',
    displayName: '用户名',
    emailUser: '邮箱或用户名',
    passcode: '密码',
    nextCycle: '继续',
    initialize: '创建账户',
    newId: '免费开始',
    backToTerminal: '返回登录',
    logout: '退出登录'
  },
  settings: {
    title: '设置',
    subtitle: '调整你的偏好',
    language: '语言',
    selectLang: '选择界面语言',
    theme: '主题',
    themeDesc: '明亮或深色模式',
    notifications: '通知',
    soundPresets: {
      default: '默认',
      zen: '禅意',
      cyber: '赛博',
      nature: '自然',
      custom: '自定义'
    },
    invalidFormat: '文件格式不支持',
    fileTooLarge: '文件过大',
    playPreview: '试听',
    uploadSound: '上传铃声'
  },
  admin: {
    hub: '管理中心',
    login: '管理员登录'
  }
};

const ruOverrides = {
  nav: {
    overview: 'Главная',
    protocols: 'Привычки',
    community: 'Сообщество',
    vault: 'Сохраненные',
    engine: 'План тренировок',
    nutrition: 'Мои приемы пищи',
    analytics: 'Прогресс',
    voice: 'Голосовой коуч',
    subscribe: 'Премиум',
    admin: 'Админ-панель',
    inbox: 'Входящие'
  },
  common: {
    loading: 'Загрузка...',
    status: 'Безопасное соединение',
    save: 'Сохранить',
    cancel: 'Отмена',
    delete: 'Удалить',
    purge: 'Очистить',
    discard: 'Отказаться',
    sync: 'Синхронизировать',
    anonymous: 'Гость',
    points: 'Баллы',
    streak: 'Серия дней',
    confirmPurge: 'Удалить эту запись?',
    continue: 'Далее',
    finish: 'Готово'
  },
  auth: {
    tagline: 'Ваш фитнес-тренер в кармане',
    connect: 'Войти',
    neuralHandshake: 'С возвращением',
    displayName: 'Имя пользователя',
    emailUser: 'Email или логин',
    passcode: 'Пароль',
    nextCycle: 'Далее',
    initialize: 'Создать аккаунт',
    newId: 'Начать бесплатно',
    backToTerminal: 'Назад к входу',
    logout: 'Выход'
  },
  settings: {
    title: 'Настройки',
    subtitle: 'Настройте параметры',
    language: 'Язык',
    selectLang: 'Выберите язык интерфейса',
    theme: 'Тема',
    themeDesc: 'Светлая или темная',
    notifications: 'Уведомления',
    soundPresets: {
      default: 'Стандарт',
      zen: 'Дзен',
      cyber: 'Кибер',
      nature: 'Природа',
      custom: 'Своя'
    },
    invalidFormat: 'Неподдерживаемый формат файла',
    fileTooLarge: 'Файл слишком большой',
    playPreview: 'Прослушать',
    uploadSound: 'Загрузить мелодию'
  },
  admin: {
    hub: 'Админ-центр',
    login: 'Вход администратора'
  }
};

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K]
};

function deepMerge<T>(base: T, overrides: DeepPartial<T>): T {
  const output: any = Array.isArray(base) ? [...(base as any)] : { ...(base as any) };
  for (const key of Object.keys(overrides || {})) {
    const overrideVal: any = (overrides as any)[key];
    const baseVal: any = (base as any)[key];
    if (overrideVal && typeof overrideVal === 'object' && !Array.isArray(overrideVal)) {
      output[key] = deepMerge(baseVal || {}, overrideVal);
    } else {
      output[key] = overrideVal;
    }
  }
  return output;
}

const resources = {
  en: { translation: translations.en },
  zh: { translation: deepMerge(translations.en, zhOverrides) },
  ru: { translation: deepMerge(translations.en, ruOverrides) }
};

export const detectInitialLanguage = (): Language => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(LANG_STORAGE_KEY) as Language | null;
    if (stored && SUPPORTED_LANGUAGES.includes(stored)) return stored;
    const navLang = navigator.language?.toLowerCase();
    if (navLang?.startsWith('zh')) return 'zh';
    if (navLang?.startsWith('ru')) return 'ru';
  }
  return FALLBACK_LANGUAGE;
};

const initialLang = detectInitialLanguage();

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLang,
    fallbackLng: FALLBACK_LANGUAGE,
    interpolation: { escapeValue: false },
    returnNull: false
  });

export const persistLanguage = (lang: Language) => {
  if (typeof window !== 'undefined') {
    try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch {}
  }
};

export default i18n;
