// Data fetching hooks
export { useApi } from './useApi';

// State management hooks
export { useLocalStorage } from './useLocalStorage';
export { useDebounce } from './useDebounce';
export { useDisclosure } from './useDisclosure';

// UI hooks
export { useMediaQuery, useIsMobile, useIsTablet, useIsDesktop } from './useMediaQuery';

// Re-export existing hooks
export { useAuth } from '../_core/hooks/useAuth';
export { useComposition } from './useComposition';
export { useIsMobile as useMobile } from './useMobile';
export { usePersistFn } from './usePersistFn';
