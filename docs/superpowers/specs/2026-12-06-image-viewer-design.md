# Skin image viewer

Short design, approved by the user on 2026-12-06 after a throwaway mockup (`/mockups/image-viewer`,
three options; the user picked **B**). Built on `exp/ui-critique`.

## Why

Skin previews are gameplay screenshots; on the skin page they show at card size, and people want to
look at them big before downloading ([[image-viewer-planned]]).

## Design

- **Where:** the skin page only. Clicking/tapping a carousel image opens the viewer on that image.
  List cards keep linking to the skin page.
- **Top bar:** skin name + "by author" (name truncates on phones), "3 / 6", the page's
  **Download .osk** button (same handler, so the optimistic count updates), close button.
- **Middle:** the image as large as fits, `object-contain`, never cropped; arrows on the sides
  (hidden on touch, swipe instead); wraps last → first.
- **Bottom:** thumbnail strip; current one outlined in the accent colour and kept in view.
- **Keys:** ← / → move, Esc or close button or backdrop click closes; focus stays inside and returns
  to the clicked image.
- **Motion:** fade + scale 0.97 → 1 over 200ms; reduced motion: fade only.
- Nothing in the URL.

## Approaches

A plain lightbox (no bar/thumbnails), **B lightbox with bar + thumbnails (picked)**, C theater mode
(no overlay). B lets people decide and download without leaving the viewer.

## Calls made (builder)

- Built on bits-ui Dialog (already in the project via shadcn) for the focus trap and Esc.
- `ImageCarousel` gets an optional `onopen(index)`; the skin page passes it.
- The middle uses native scroll snapping like the carousel, so swipe works on touch.
