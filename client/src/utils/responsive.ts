/**
 * Responsive design utilities and breakpoints
 */

/**
 * Breakpoint definitions (matching Tailwind)
 */
export const BREAKPOINTS = {
  xs: 320,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/**
 * Get breakpoint value in pixels
 */
export function getBreakpoint(size: Breakpoint): number {
  return BREAKPOINTS[size];
}

/**
 * Media query helpers
 */
export const mediaQueries = {
  xs: `(min-width: ${BREAKPOINTS.xs}px)`,
  sm: `(min-width: ${BREAKPOINTS.sm}px)`,
  md: `(min-width: ${BREAKPOINTS.md}px)`,
  lg: `(min-width: ${BREAKPOINTS.lg}px)`,
  xl: `(min-width: ${BREAKPOINTS.xl}px)`,
  '2xl': `(min-width: ${BREAKPOINTS['2xl']}px)`,
  mobile: `(max-width: ${BREAKPOINTS.md - 1}px)`,
  tablet: `(min-width: ${BREAKPOINTS.md}px) and (max-width: ${BREAKPOINTS.lg - 1}px)`,
  desktop: `(min-width: ${BREAKPOINTS.lg}px)`,
  landscape: '(orientation: landscape)',
  portrait: '(orientation: portrait)',
  retina: '(-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi)',
  touch: '(hover: none) and (pointer: coarse)',
  noTouch: '(hover: hover) and (pointer: fine)',
  darkMode: '(prefers-color-scheme: dark)',
  lightMode: '(prefers-color-scheme: light)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
  highContrast: '(prefers-contrast: more)',
} as const;

/**
 * Responsive class helpers
 */
export const responsiveClasses = {
  // Grid layouts
  gridAuto: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4',
  gridResponsive: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
  
  // Padding
  paddingResponsive: 'px-4 sm:px-6 md:px-8 lg:px-10',
  paddingResponsiveY: 'py-4 sm:py-6 md:py-8 lg:py-10',
  
  // Margins
  marginResponsive: 'mx-4 sm:mx-6 md:mx-8 lg:mx-10',
  marginResponsiveY: 'my-4 sm:my-6 md:my-8 lg:my-10',
  
  // Text sizes
  textResponsive: 'text-base sm:text-lg md:text-xl lg:text-2xl',
  headingResponsive: 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl',
  
  // Containers
  containerResponsive: 'w-full px-4 sm:px-6 md:px-8 lg:px-10 mx-auto',
  containerMaxWidth: 'max-w-7xl mx-auto',
  
  // Flex layouts
  flexResponsive: 'flex flex-col md:flex-row gap-4 md:gap-6',
  flexCenterResponsive: 'flex flex-col md:flex-row items-center justify-between gap-4',
} as const;

/**
 * Device detection helpers
 */
export const deviceDetection = {
  isMobile: () => typeof window !== 'undefined' && window.innerWidth < BREAKPOINTS.md,
  isTablet: () => 
    typeof window !== 'undefined' && 
    window.innerWidth >= BREAKPOINTS.md && 
    window.innerWidth < BREAKPOINTS.lg,
  isDesktop: () => typeof window !== 'undefined' && window.innerWidth >= BREAKPOINTS.lg,
  isTouchDevice: () => 
    typeof window !== 'undefined' && 
    ('ontouchstart' in window || navigator.maxTouchPoints > 0),
  isRetina: () => 
    typeof window !== 'undefined' && 
    (window.devicePixelRatio > 1 || window.matchMedia('(min-resolution: 192dpi)').matches),
};

/**
 * Get responsive value based on breakpoint
 */
export function getResponsiveValue<T>(
  values: Partial<Record<Breakpoint, T>>,
  currentBreakpoint: Breakpoint
): T | undefined {
  // Check current breakpoint and fallback to smaller breakpoints
  const breakpointOrder: Breakpoint[] = ['2xl', 'xl', 'lg', 'md', 'sm', 'xs'];
  const currentIndex = breakpointOrder.indexOf(currentBreakpoint);

  for (let i = currentIndex; i < breakpointOrder.length; i++) {
    const bp = breakpointOrder[i];
    if (values[bp] !== undefined) {
      return values[bp];
    }
  }

  return undefined;
}

/**
 * Responsive spacing scale
 */
export const spacingScale = {
  xs: 'gap-1 p-1',
  sm: 'gap-2 p-2',
  md: 'gap-4 p-4',
  lg: 'gap-6 p-6',
  xl: 'gap-8 p-8',
  '2xl': 'gap-10 p-10',
} as const;

/**
 * Responsive font sizes
 */
export const fontSizeScale = {
  xs: 'text-xs sm:text-sm',
  sm: 'text-sm sm:text-base',
  md: 'text-base sm:text-lg',
  lg: 'text-lg sm:text-xl',
  xl: 'text-xl sm:text-2xl',
  '2xl': 'text-2xl sm:text-3xl',
  '3xl': 'text-3xl sm:text-4xl',
  '4xl': 'text-4xl sm:text-5xl',
} as const;

/**
 * Responsive container widths
 */
export const containerWidths = {
  full: 'w-full',
  mobile: 'w-full max-w-sm',
  tablet: 'w-full max-w-2xl',
  desktop: 'w-full max-w-4xl',
  wide: 'w-full max-w-6xl',
  ultraWide: 'w-full max-w-7xl',
} as const;

export default {
  BREAKPOINTS,
  mediaQueries,
  responsiveClasses,
  deviceDetection,
  getResponsiveValue,
  spacingScale,
  fontSizeScale,
  containerWidths,
};
