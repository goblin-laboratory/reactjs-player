import { render } from '@testing-library/react';
import ReactjsPlayer from 'reactjs-player';

test.each([
  ['flvjs', 'https://unpkg.com/flv.js/dist/flv.min.js'],
  ['mpegtsjs', 'https://unpkg.com/mpegts.js/dist/mpegts.js'],
])('%s loads its SDK on demand when the host provides none', (kernel, url) => {
  render(<ReactjsPlayer kernel={kernel} src="/a.flv" type="video/x-flv" live controls={false} />);
  const script = document.querySelector('script[src^="https://unpkg.com/"]');
  expect(script.src).toBe(url);
  script.remove();
});
