import { render, waitFor } from '@testing-library/react';
import ReactjsPlayer from 'reactjs-player';
import createMockPlayer from './test/createMockPlayer';

afterEach(() => {
  delete global.flvjs;
  document.querySelectorAll('script[src^="https://unpkg.com/flv.js/"]').forEach((script) => script.remove());
});

test('flvjs loads its SDK on demand when the host provides none', () => {
  render(<ReactjsPlayer kernel="flvjs" src="/a.flv" type="video/x-flv" live controls={false} />);
  const script = document.querySelector('script[src^="https://unpkg.com/"]');
  expect(script.src).toBe('https://unpkg.com/flv.js/dist/flv.min.js');
});

test('flvjs binds the video and plays FLV with the supplied configuration', async () => {
  const config = { enableStashBuffer: false, stashInitialSize: 16384 };
  const props = { live: true, type: 'video/x-flv', src: '/a.flv', config, controls: false };
  const player = createMockPlayer();
  global.flvjs = { createPlayer: jest.fn(() => player), Events: { ERROR: 'error' } };
  const { container } = render(<ReactjsPlayer {...props} kernel="flvjs" />);

  await waitFor(() => expect(player.load).toHaveBeenCalled());
  expect(global.flvjs.createPlayer).toHaveBeenCalledWith({ isLive: true, type: 'flv', url: '/a.flv' }, config);
  expect(player.attachMediaElement).toHaveBeenCalledWith(container.querySelector('video'));
  expect(document.querySelector('script[src^="https://unpkg.com/"]')).toBeNull();
});
