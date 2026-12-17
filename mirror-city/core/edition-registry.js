export const EDITIONS = [
  { id: 'edition-01', number: 1, title: 'Dual Lens', lens: 'Two-way political lens', subject: 'United States / China', port: 4318, status: 'active', visualStyle: 'ink-and-drip dual map', dissolveStyle: 'ink fireworks and paint rain' },
  { id: 'edition-02', number: 2, title: 'Lantern / Symphony', lens: 'Sino-German mutual media lens', subject: 'Germany / China', port: 4319, status: 'active', visualStyle: 'Lingnan fish-lantern and symphonic score dual work', dissolveStyle: 'water ripples and orchestral exit' },
  { id: 'edition-03', number: 3, title: 'Cut / Composition', lens: 'Sino-Russian mutual media lens', subject: 'Russia / China', port: 4321, status: 'active', visualStyle: 'Chinese paper-cutting and Kandinsky-inspired non-objective composition', dissolveStyle: 'segmented paper cut fall and point-line-plane escape' },
  { id: 'edition-04', number: 4, title: 'Stitch / Impression', lens: 'Sino-French mutual media lens', subject: 'France / China', port: 4322, status: 'active', visualStyle: 'Su embroidery and Monet-inspired Impressionist painting', dissolveStyle: 'pulled silk thread and atmospheric blur' },
  { id: 'edition-05', number: 5, title: 'Shadow / Pop', lens: 'Sino-British mutual media lens', subject: 'United Kingdom / China', port: 4323, status: 'active', visualStyle: 'Chinese shadow puppetry and Hamilton-inspired pop collage', dissolveStyle: 'screen flicker blackout and pop melt fade' },
  { id: 'edition-06', number: 6, title: 'Cursive / Carving', lens: 'Sino-African mutual media lens', subject: 'Africa / China', port: 4324, status: 'active', visualStyle: 'Chinese cursive calligraphy and African wood carving', dissolveStyle: 'xuan-paper crumple and wildlife migration sweep' },
  { id: 'edition-07', number: 7, title: 'Porcelain / Polka', lens: 'Sino-Japanese mutual media lens', subject: 'Japan / China', port: 4325, status: 'active', visualStyle: 'Chinese blue-and-white porcelain and Japanese polka-dot contemporary art', dissolveStyle: 'porcelain crack-and-shatter and bouncing polka-dot exit' },
  { id: 'edition-08', number: 8, title: 'Mask / Aria', lens: 'Sino-Italian mutual media lens', subject: 'Italy / China', port: 4326, status: 'active', visualStyle: 'Chinese Sichuan face-changing and Italian opera stage', dissolveStyle: 'accelerating mask change and curtain-call reveal' },
  { id: 'edition-09', number: 9, title: 'Dougong / Gaudí', lens: 'Sino-Spanish mutual media lens', subject: 'Spain / China', port: 4327, status: 'active', visualStyle: 'Chinese dougong bracketry and Gaudí-inspired organic architecture', dissolveStyle: 'sequential dougong dismantle and Gaudí wobble dissolve' },
  ...Array.from({ length: 1 }, (_, index) => ({
    id: `edition-${String(index + 10).padStart(2, '0')}`,
    number: index + 10,
    title: `Reserved Lens ${index + 10}`,
    lens: 'Reserved lens',
    subject: 'Reserved subject',
    port: 4328 + index,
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
