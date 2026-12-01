import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import {
  FALLBACK_MACRO_PRESETS,
  FALLBACK_REGIONS_RESPONSE,
  regionKeys,
} from '@/entities/region';
import { createQueryClient } from '@/shared/api';
import { WealthProjectionView } from '@/views/wealth-projection';

export default function ProjectionPage() {
  const queryClient = createQueryClient();
  queryClient.setQueryData(regionKeys.lists(), FALLBACK_REGIONS_RESPONSE);
  queryClient.setQueryData(regionKeys.macro(), FALLBACK_MACRO_PRESETS);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <WealthProjectionView />
    </HydrationBoundary>
  );
}
