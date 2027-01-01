/** The mark on <html> that every animation checks. The app decides when it's there. */
export const REDUCED_MOTION_ATTRIBUTE = "data-reduced-motion";

export const prefersReducedMotion = () =>
	document.documentElement.hasAttribute(REDUCED_MOTION_ATTRIBUTE);
