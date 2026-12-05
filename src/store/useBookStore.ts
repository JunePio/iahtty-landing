import { create } from 'zustand';
import { TOTAL_SPREADS, type Lang } from '../data/pages';

export type DrawerKind = 'none' | 'index' | 'faq' | 'contact';
export type CanvasCursorHint = 'default' | 'open' | 'next' | 'prev' | 'inspect' | 'grabbing';

interface BookStoreState {
  /** false = lying flat-angled on tabletop intro; true = flown up to upright cover / open spreads */
  bookPresented: boolean;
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
  cursorHint: CanvasCursorHint;
  selectedPropId: string | null;

  presentBook: () => void;
  restBook: () => void;
  goToPage: (target: number) => void;
  commitDraggedPage: (target: number) => void;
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
  setCursorHint: (hint: CanvasCursorHint) => void;
  selectProp: (id: string | null) => void;
}

export const useBookStore = create<BookStoreState>((set, get) => ({
  bookPresented: false,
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
  cursorHint: 'default',
  selectedPropId: null,

  presentBook: () => {
    if (get().bookPresented) return;
    set({
      bookPresented: true,
      selectedPropId: null,
      cursorHint: 'default',
    });
  },

  restBook: () => {
    set({
      bookPresented: false,
      currentPage: 0,
      delayedPage: 0,
      isFlipping: false,
      zoomed: false,
      selectedPropId: null,
      cursorHint: 'default',
    });
  },

  goToPage: (target: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SPREADS, target));
    const { currentPage: current, bookPresented } = get();
    if (clamped === current) {
      if (!bookPresented) {
        set({
          bookPresented: true,
          selectedPropId: null,
          cursorHint: 'default',
        });
      }
      return;
    }
    set({
      bookPresented: true,
      currentPage: clamped,
      flipDirection: clamped > current ? 'next' : 'prev',
      isFlipping: true,
      selectedPropId: null,
      cursorHint: 'default',
    });
  },

  commitDraggedPage: (target: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_SPREADS, target));
    const current = get().currentPage;
    if (clamped === current) return;
    set({
      bookPresented: true,
      currentPage: clamped,
      delayedPage: clamped,
      flipDirection: clamped > current ? 'next' : 'prev',
      isFlipping: true,
      selectedPropId: null,
      cursorHint: 'default',
    });
  },

  nextPage: () => {
    const { bookPresented, currentPage } = get();
    if (!bookPresented) {
      get().presentBook();
      return;
    }
    get().goToPage(currentPage + 1);
  },

  prevPage: () => {
    get().goToPage(get().currentPage - 1);
  },

  openBook: () => {
    get().goToPage(1);
  },

  closeBook: () => {
    const { currentPage, bookPresented } = get();
    if (currentPage > 0) {
      set({ zoomed: false });
      get().goToPage(0);
    } else if (bookPresented) {
      get().restBook();
    }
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
      selectedPropId: null,
      cursorHint: 'default',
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

  setCursorHint: (hint) => {
    if (get().cursorHint === hint) return;
    set({ cursorHint: hint });
  },

  selectProp: (id) => {
    set({ selectedPropId: id });
  },
}));
