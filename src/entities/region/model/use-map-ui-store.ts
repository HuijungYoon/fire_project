'use client';

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { MapLayerMode, RegionQuickTag } from './types';

interface MapUiState {
  searchQuery: string;
  selectedQuickTags: RegionQuickTag[];
  mapLayer: MapLayerMode;
  zoom: number;
  isFloatingCardOpen: boolean;
  setSearchQuery: (query: string) => void;
  toggleQuickTag: (tag: RegionQuickTag) => void;
  clearFilters: () => void;
  setMapLayer: (layer: MapLayerMode) => void;
  setFloatingCardOpen: (open: boolean) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetViewport: () => void;
}

export const useMapUiStore = create<MapUiState>()(
  devtools(
    (set) => ({
      searchQuery: '',
      selectedQuickTags: [],
      mapLayer: 'living_cost',
      zoom: 1,
      isFloatingCardOpen: true,
      setSearchQuery: (searchQuery) => set({ searchQuery }, false, 'mapUi/setSearchQuery'),
      toggleQuickTag: (tag) =>
        set(
          (state) => ({
            selectedQuickTags: state.selectedQuickTags.includes(tag)
              ? state.selectedQuickTags.filter((t) => t !== tag)
              : [...state.selectedQuickTags, tag],
          }),
          false,
          'mapUi/toggleQuickTag'
        ),
      clearFilters: () =>
        set({ searchQuery: '', selectedQuickTags: [] }, false, 'mapUi/clearFilters'),
      setMapLayer: (mapLayer) => set({ mapLayer }, false, 'mapUi/setMapLayer'),
      setFloatingCardOpen: (isFloatingCardOpen) =>
        set({ isFloatingCardOpen }, false, 'mapUi/setFloatingCardOpen'),
      zoomIn: () =>
        set((state) => ({ zoom: Math.min(1.55, +(state.zoom + 0.15).toFixed(2)) }), false, 'mapUi/zoomIn'),
      zoomOut: () =>
        set((state) => ({ zoom: Math.max(0.8, +(state.zoom - 0.15).toFixed(2)) }), false, 'mapUi/zoomOut'),
      resetViewport: () =>
        set(
          {
            zoom: 1,
            searchQuery: '',
            selectedQuickTags: [],
            mapLayer: 'living_cost',
            isFloatingCardOpen: true,
          },
          false,
          'mapUi/resetViewport'
        ),
    }),
    { name: 'HorizonMapUiStore' }
  )
);
