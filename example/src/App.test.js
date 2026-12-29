import { act, render, waitFor } from '@testing-library/react';
import ReactjsPlayer from 'reactjs-player';
import createMockPlayer from './test/createMockPlayer';

afterEach(() => {
  delete global.flvjs;
  delete global.mpegts;
  document.querySelectorAll('script[src^="https://unpkg.com/mpegts.js/"]').forEach((script) => script.remove());
});

test('switching kernels on the same source releases the player and ignores its errors', async () => {
  const config = { enableStashBuffer: false, stashInitialSize: 16384 };
  const props = { live: true, type: 'video/x-flv', src: '/a.flv', config, controls: false };
  const first = createMockPlayer();
  const second = createMockPlayer();
  const onKernelError = jest.fn();
  global.mpegts = { createPlayer: () => first, Events: { ERROR: 'error' } };
  global.flvjs = { createPlayer: () => second, Events: { ERROR: 'error' } };
  const { rerender } = render(<ReactjsPlayer {...props} kernel="mpegtsjs" onKernelError={onKernelError} />);
  await waitFor(() => expect(first.load).toHaveBeenCalled());

  rerender(<ReactjsPlayer {...props} kernel="flvjs" onKernelError={onKernelError} />);
  await waitFor(() => expect(second.load).toHaveBeenCalled());
  expect(first.destroy).toHaveBeenCalledTimes(1);
  onKernelError.mockClear();
  act(() => {
    first.emit('error', 'NetworkError', 'Exception');
    second.emit('error', 'MediaError', 'CodecUnsupported');
  });
  expect(onKernelError).toHaveBeenCalledTimes(1);
  expect(onKernelError).toHaveBeenCalledWith({ type: 'MediaError', detail: 'CodecUnsupported' });
});

test('switching kernels while a script loads only starts the selected kernel', async () => {
  const config = { enableStashBuffer: false, stashInitialSize: 16384 };
  const props = { live: true, type: 'video/x-flv', src: '/a.flv', config, controls: false };
  const { rerender } = render(<ReactjsPlayer {...props} kernel="mpegtsjs" />);
  const script = document.querySelector('script[src^="https://unpkg.com/mpegts.js"]');
  const current = createMockPlayer();
  global.flvjs = { createPlayer: () => current, Events: { ERROR: 'error' } };
  rerender(<ReactjsPlayer {...props} kernel="flvjs" />);
  await waitFor(() => expect(current.load).toHaveBeenCalled());

  global.mpegts = { createPlayer: jest.fn(createMockPlayer), Events: { ERROR: 'error' } };
  await act(async () => {
    script.dispatchEvent(new Event('load'));
  });
  expect(global.mpegts.createPlayer).not.toHaveBeenCalled();
});
