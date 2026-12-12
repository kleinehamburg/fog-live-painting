export const EDITIONS = [
  { id: 'edition-01', number: 1, title: 'Ink Mirror', lens: 'Chinese media', subject: 'United States', port: 4318, status: 'active', visualStyle: 'chinese-ink-urban-map', dissolveStyle: 'ink-fireworks' },
  { id: 'edition-02', number: 2, title: 'Drip Mirror', lens: 'U.S. mainstream media', subject: 'China', port: 4319, status: 'active', visualStyle: 'abstract-expressionist-drip-map', dissolveStyle: 'paint-splash-cover' },
  ...Array.from({ length: 8 }, (_, index) => ({
    id: `edition-${String(index + 3).padStart(2, '0')}`,
    number: index + 3,
    title: `Reserved Lens ${index + 3}`,
    lens: 'Reserved lens',
    subject: 'Reserved subject',
    port: 4321 + index,
    status: 'coming-soon',
    visualStyle: 'reserved',
    dissolveStyle: 'reserved'
  }))
];
export const getEdition = (id) => EDITIONS.find((edition) => edition.id === id) || null;
export const getActiveEditions = () => EDITIONS.filter((edition) => edition.status === 'active');
export const isAllowedEditionUrl = (value) => {
  try {
    const url = new URL(value);
    return url.hostname === '127.0.0.1' && EDITIONS.some((edition) => edition.port === Number(url.port) && edition.status === 'active');
  } catch { return false; }
};
