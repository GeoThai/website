import { address, match, search } from '@geothai/core';
import { matchAbolished } from '@geothai/core/abolished';

import type { BatchMatcher } from '@/utils/batch';

export const coreMatcher: BatchMatcher = {
  match,
  matchAbolished,
  address,
  search,
};
