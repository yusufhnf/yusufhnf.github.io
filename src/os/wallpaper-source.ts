/** Shared by the desktop and the boot screen, which preloads it. */
export const WALLPAPER = {
  srcSet: '/wallpaper/space-cat-1920.jpg 1920w, /wallpaper/space-cat.jpg 2880w',
  // The image is 16:10 and covers the screen, so tall screens size it by height.
  sizes: 'max(100vw, 160vh)',
  src: '/wallpaper/space-cat.jpg',
};
