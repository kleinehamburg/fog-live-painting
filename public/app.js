const canvas = document.querySelector('#drawing');
const context = canvas.getContext('2d');

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  context.setTransform(canvas.width / 1920, 0, 0, canvas.height / 1080, 0, 0);
  context.clearRect(0, 0, 1920, 1080);
}

new ResizeObserver(resize).observe(canvas);
resize();
document.querySelector('#status').textContent = '画布已就绪';
