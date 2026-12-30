/** The player and the 3D libraries behind it, fetched only when a scene is opened or about to be. */
export const loadPlayer = () => import('./Player').then(({ Player }) => ({ default: Player }));

/** Starts the download early, when a visitor points at a link to a scene. A failure here does not matter: the page tries again. */
export const warmPlayer = () => void loadPlayer().catch(() => undefined);
