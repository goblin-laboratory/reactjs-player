import { render, waitFor } from '@testing-library/react';
import ReactjsPlayer from 'reactjs-player';

afterEach(() => {
  delete global.AliRTS;
});

test.each([
  ['flvjs', 'flv.js', 'flv.min.js'],
  ['mpegtsjs', 'mpegts.js', 'mpegts.js'],
  ['hlsjs', 'hls.js', 'hls.min.js'],
  ['alirts', 'aliyun-rts-sdk', 'aliyun-rts-sdk.js'],
])('%s loads the same SDK version as the example when the host provides none', (kernel, name, file) => {
  const { version } = require(`${name}/package.json`);
  render(<ReactjsPlayer kernel={kernel} src="example" type="" live controls={false} />);
  const script = document.querySelector(`script[src^="https://unpkg.com/${name}"]`);
  expect(script.src).toBe(`https://unpkg.com/${name}@${version}/dist/${file}`);
  script.remove();
});

test('alirts releases the previous subscription on source change and unmount', async () => {
  const play = jest.fn();
  const subscribe = jest.fn().mockResolvedValue({ play });
  const unsubscribe = jest.fn();
  global.AliRTS = { createClient: () => ({ subscribe, unsubscribe }) };
  const player = (src) => <ReactjsPlayer kernel="alirts" src={src} type="" live controls={false} />;
  const { container, rerender, unmount } = render(player('artc://example/first'));
  await waitFor(() => expect(play).toHaveBeenCalledWith(container.querySelector('video')));
  rerender(player('artc://example/second'));
  await waitFor(() => expect(subscribe).toHaveBeenCalledWith('artc://example/second'));
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  unmount();
  expect(unsubscribe).toHaveBeenCalledTimes(2);
});

test('alirts reports only the active source error through onKernelError', async () => {
  let rejectFirst;
  const first = new Promise((resolve, reject) => {
    rejectFirst = reject;
  });
  const subscribe = jest.fn().mockReturnValueOnce(first).mockRejectedValue({ errorCode: 402, message: 'second' });
  global.AliRTS = { createClient: () => ({ subscribe, unsubscribe: jest.fn() }) };
  const onKernelError = jest.fn();
  const player = (src) => (
    <ReactjsPlayer kernel="alirts" src={src} type="" live controls={false} onKernelError={onKernelError} />
  );
  const { rerender } = render(player('artc://example/first'));
  await waitFor(() => expect(subscribe).toHaveBeenCalledWith('artc://example/first'));
  rerender(player('artc://example/second'));
  rejectFirst({ errorCode: 401, message: 'first' });
  await waitFor(() => expect(onKernelError).toHaveBeenCalledWith({ type: 402, detail: 'second' }));
  expect(onKernelError).not.toHaveBeenCalledWith({ type: 401, detail: 'first' });
});
