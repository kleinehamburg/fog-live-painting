export const EDITIONS = [
  { id: 'edition-01', number: 1, title: 'Dual Mirror', lens: 'Two-way political lens', subject: 'United States / China', port: 4318, status: 'active', visualStyle: 'ink-and-drip dual map', dissolveStyle: 'ink fireworks and paint rain' },
  { id: 'edition-02', number: 2, title: 'Lantern / Symphony', lens: 'Sino-German mutual media lens', subject: 'Germany / China', port: 4319, status: 'active', visualStyle: 'Lingnan fish-lantern and symphonic score dual work', dissolveStyle: 'water ripples and orchestral exit' },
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
