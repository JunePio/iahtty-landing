import { create } from 'zustand';
import { TOTAL_SPREADS, type Lang } from '../data/pages';

export type DrawerKind = 'none' | 'index' | 'faq' | 'contact';

interface BookStoreState {
  currentPage: number;
  delayedPage: number;
  isFlipping: boolean;
  flipDirection: 'next' | 'prev';
  lang: Lang;
  soundEnabled: boolean;
  activeDrawer: DrawerKind;
  contactPresetCategory: string;
  fontsReady: boolean;
  sceneReady: boolean;
  zoomed: boolean;

  goToPage: (target: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  openBook: () => void;
  closeBook: () => void;
  setDelayedPage: (page: number) => void;
  setIsFlipping: (flipping: boolean) => void;
  toggleLang: () => void;
  setLang: (lang: Lang) => void;
  toggleSound: () => void;
  toggleZoom: () => void;
  setZoomed: (zoomed: boolean) => void;
  openDrawer: (drawer: Exclude<DrawerKind, 'none'>, presetCategory?: string) => void;
  closeDrawer: () => void;
  setFontsReady: (ready: boolean) => void;
  setSceneReady: (ready: boolean) => void;
}

export const useBookStore = create<BookStoreState>((set, get) => ({
  currentPage: 0,
  delayedPage: 0,
  isFlipping: false,
  flipDirection: 'next',
  lang: 'ko',
  soundEnabled: false,
  activeDrawer: 'none',
  contactPresetCategory: '',
  fontsReady: false,
  sceneReady: false,
  zoomed: false,

  goToPage: (target: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SPREADS, target));
    const current = get().currentPage;
    if (clamped === current) return;
    set({
      currentPage: clamped,
      flipDirection: clamped > current ? 'next' : 'prev',
      isFlipping: true,
    });
  },

  nextPage: () => {
    get().goToPage(get().currentPage + 1);
  },

  prevPage: () => {
    get().goToPage(get().currentPage - 1);
  },

  openBook: () => {
    get().goToPage(1);
  },

  closeBook: () => {
    set({ zoomed: false });
    get().goToPage(0);
  },

  setDelayedPage: (page: number) => {
    set({ delayedPage: Math.max(0, Math.min(TOTAL_SPREADS, page)) });
  },

  setIsFlipping: (flipping: boolean) => {
    set({ isFlipping: flipping });
  },

  toggleLang: () => {
    set((state) => ({ lang: state.lang === 'ko' ? 'en' : 'ko' }));
  },

  setLang: (lang: Lang) => {
    set({ lang });
  },

  toggleSound: () => {
    set((state) => ({ soundEnabled: !state.soundEnabled }));
  },

  toggleZoom: () => {
    set((state) => ({ zoomed: !state.zoomed }));
  },

  setZoomed: (zoomed: boolean) => {
    set({ zoomed });
  },

  openDrawer: (drawer, presetCategory = '') => {
    set({
      activeDrawer: drawer,
      contactPresetCategory: drawer === 'contact' ? presetCategory : '',
    });
  },

  closeDrawer: () => {
    set({ activeDrawer: 'none' });
  },

  setFontsReady: (ready: boolean) => {
    set({ fontsReady: ready });
  },

  setSceneReady: (ready: boolean) => {
    set({ sceneReady: ready });
  },
}));
