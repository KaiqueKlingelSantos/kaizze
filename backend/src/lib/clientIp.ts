/**
 * IP do cliente atrás de `hops` proxies de confiança.
 *
 * Cada proxy acrescenta ao fim do X-Forwarded-For o IP de quem falou com ele.
 * O começo da lista vem do próprio cliente e pode ser inventado; só as
 * últimas entradas, escritas pelos nossos proxies, são confiáveis. Com um
 * proxy (o do Render), o IP real é o último da lista. É a mesma regra que o
 * Express usa com `trust proxy` numérico.
 */
export function clientIp(forwarded: string | string[] | undefined, socketAddress: string, hops: number): string {
  if (hops <= 0 || typeof forwarded !== 'string') return socketAddress;
  const entries = forwarded
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
  // Menos entradas do que proxies: a requisição não passou por todos eles.
  return entries[entries.length - hops] ?? socketAddress;
}
