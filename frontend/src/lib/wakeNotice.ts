/** Páginas que não dependem do servidor: o aviso de "acordando" só atrapalharia a leitura. */
const QUIET_PATHS = new Set(['/', '/privacidade', '/termos']);

export const wakeNoticeAllowed = (pathname: string) => !QUIET_PATHS.has(pathname);
