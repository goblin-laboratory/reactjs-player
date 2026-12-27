import { act, render, waitFor } from '@testing-library/react';
import { EventEmitter } from 'events';
import ReactjsPlayer from 'reactjs-player';

const config = { enableStashBuffer: false, stashInitialSize: 16384 };
const props = { live: true, type: 'video/x-flv', src: '/a.flv', config, controls: false };

const createPlayer = () =>
  Object.assign(new EventEmitter(), {
    attachMediaElement: jest.fn(),
    load: jest.fn(),
    pause: jest.fn(),
    unload: jest.fn(),
    detachMediaElement: jest.fn(),
    destroy: jest.fn(),
  });

afterEach(() => {
  delete global.flvjs;
  delete global.mpegts;
});

test.each([
  ['flvjs', 'flvjs'],
  ['mpegtsjs', 'mpegts'],
])('%s plays the same FLV source with the supplied configuration', async (kernel, name) => {
  const player = createPlayer();
  global[name] = { createPlayer: jest.fn(() => player), Events: { ERROR: 'error' } };
  const { container } = render(<ReactjsPlayer {...props} kernel={kernel} />);

  await waitFor(() => expect(player.load).toHaveBeenCalled());
  expect(global[name].createPlayer).toHaveBeenCalledWith({ isLive: true, type: 'flv', url: '/a.flv' }, config);
  expect(player.attachMediaElement).toHaveBeenCalledWith(container.querySelector('video'));
});

test('switching FLV sources retires the old player and only reports current errors', async () => {
  const first = createPlayer();
  const second = createPlayer();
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

test('switching kernels while a script loads only starts the selected kernel', async () => {
  const { version } = require('mpegts.js/package.json');
  const { rerender } = render(<ReactjsPlayer {...props} kernel="mpegtsjs" />);
  const script = document.querySelector('script[src^="https://unpkg.com/mpegts.js"]');
  expect(script.src).toBe(`https://unpkg.com/mpegts.js@${version}/dist/mpegts.js`);
  const current = createPlayer();
  global.flvjs = { createPlayer: () => current, Events: { ERROR: 'error' } };
  rerender(<ReactjsPlayer {...props} kernel="flvjs" />);
  await waitFor(() => expect(current.load).toHaveBeenCalled());

  global.mpegts = { createPlayer: jest.fn(createPlayer), Events: { ERROR: 'error' } };
  await act(async () => {
    script.dispatchEvent(new Event('load'));
  });
  script.remove();
  expect(global.mpegts.createPlayer).not.toHaveBeenCalled();
});
