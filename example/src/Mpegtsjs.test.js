import { act, render, waitFor } from '@testing-library/react';
import ReactjsPlayer from 'reactjs-player';
import createMockPlayer from './test/createMockPlayer';

afterEach(() => {
  delete global.mpegts;
  document.querySelectorAll('script[src^="https://unpkg.com/mpegts.js/"]').forEach((script) => script.remove());
});

test('mpegtsjs loads its SDK on demand when the host provides none', () => {
  render(<ReactjsPlayer kernel="mpegtsjs" src="/a.flv" type="video/x-flv" live controls={false} />);
  const script = document.querySelector('script[src^="https://unpkg.com/"]');
  expect(script.src).toBe('https://unpkg.com/mpegts.js/dist/mpegts.js');
});

test('mpegtsjs binds the video and plays FLV with the supplied configuration', async () => {
  const config = { enableStashBuffer: false, stashInitialSize: 16384 };
  const props = { live: true, type: 'video/x-flv', src: '/a.flv', config, controls: false };
  const player = createMockPlayer();
  global.mpegts = { createPlayer: jest.fn(() => player), Events: { ERROR: 'error' } };
  const { container } = render(<ReactjsPlayer {...props} kernel="mpegtsjs" />);

  await waitFor(() => expect(player.load).toHaveBeenCalled());
  expect(global.mpegts.createPlayer).toHaveBeenCalledWith({ isLive: true, type: 'flv', url: '/a.flv' }, config);
  expect(player.attachMediaElement).toHaveBeenCalledWith(container.querySelector('video'));
  expect(document.querySelector('script[src^="https://unpkg.com/"]')).toBeNull();
});

test('switching FLV sources retires the old player and only reports current errors', async () => {
  const config = { enableStashBuffer: false, stashInitialSize: 16384 };
  const props = { live: true, type: 'video/x-flv', src: '/a.flv', config, controls: false };
  const first = createMockPlayer();
  const second = createMockPlayer();
  const onKernelError = jest.fn();
  global.mpegts = {
    createPlayer: jest.fn().mockReturnValueOnce(first).mockReturnValueOnce(second),
    Events: { ERROR: 'error' },
  };
  const { rerender, unmount } = render(<ReactjsPlayer {...props} kernel="mpegtsjs" onKernelError={onKernelError} />);
  await waitFor(() => expect(first.load).toHaveBeenCalled());
  act(() => {
    first.emit('error', 'MediaError', 'CodecUnsupported');
  });
  expect(onKernelError).toHaveBeenLastCalledWith({ type: 'MediaError', detail: 'CodecUnsupported' });

  rerender(<ReactjsPlayer {...props} kernel="mpegtsjs" src="/b.flv" onKernelError={onKernelError} />);
  await waitFor(() => expect(second.load).toHaveBeenCalled());
  expect(global.mpegts.createPlayer).toHaveBeenLastCalledWith({ isLive: true, type: 'flv', url: '/b.flv' }, config);
  expect(first.pause).toHaveBeenCalled();
  expect(first.unload).toHaveBeenCalled();
  expect(first.detachMediaElement).toHaveBeenCalled();
  expect(first.destroy).toHaveBeenCalled();
  act(() => {
    first.emit('error', 'NetworkError', 'Exception');
  });
  expect(onKernelError).toHaveBeenLastCalledWith(null);
  unmount();
  expect(second.destroy).toHaveBeenCalled();
});
