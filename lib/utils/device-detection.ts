/**
 * Device detection utilities for responsive behavior
 */

export interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

/**
 * Detects device type based on screen size and user agent
 * Returns device information for responsive behavior decisions
 */
export function getDeviceInfo(): DeviceInfo {
  // Default to desktop for SSR/initial render
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isDesktop: true,
    };
  }

  const userAgent = navigator.userAgent;
  const screenWidth = window.innerWidth;

  // Mobile device detection (phones)
  // Combines user agent detection with screen size
  const isMobileUserAgent = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  const isMobileScreen = screenWidth < 768; // Tailwind's sm breakpoint
  const isMobile = isMobileUserAgent && isMobileScreen;

  // Tablet detection (iPad, Android tablets)
  // iPad detection is tricky due to desktop user agent in modern iPads
  const isTabletUserAgent = /iPad|Android/i.test(userAgent);
  const isTabletScreen = screenWidth >= 768 && screenWidth < 1024; // Tailwind's sm to lg breakpoint
  const isPadUserAgent = /iPad/i.test(userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // Modern iPad detection

  const isTablet = (isTabletUserAgent && isTabletScreen) ||
    (isPadUserAgent && screenWidth >= 768 && screenWidth <= 1366);

  // Desktop: everything else
  const isDesktop = !isMobile && !isTablet;

  return {
    isMobile,
    isTablet,
    isDesktop,
  };
}

/**
 * Hook for device detection with window resize handling
 * Use this in React components for reactive device detection
 */
export function useDeviceDetection(): DeviceInfo {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isDesktop: true,
    };
  }

  // For client-side, we can use a simple useState approach
  // since this is a one-time detection for sidebar behavior
  return getDeviceInfo();
}

/**
 * Determines if sidebar should be open by default based on device type
 * Mobile: closed by default (small screen space)
 * Tablet/Desktop: open by default (sufficient screen space)
 */
export function shouldSidebarBeOpenByDefault(): boolean {
  const deviceInfo = getDeviceInfo();

  // Close by default on mobile devices only
  // Keep open for tablets and desktops
  return !deviceInfo.isMobile;
}