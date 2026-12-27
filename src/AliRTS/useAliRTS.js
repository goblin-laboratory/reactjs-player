import React from 'react';

const getAliRTS = (src) =>
  new Promise((resolve) => {
    if (global.AliRTS) {
      resolve(global.AliRTS);
      return;
    }
    const script = global.document.createElement('script');
    global.document.body.appendChild(script);
    script.onload = () => resolve(global.AliRTS);
    script.onerror = () => resolve(global.AliRTS);
    script.async = true;
    script.src = src;
  });

// eslint-disable-next-line no-console
const debug = console.error;

export default ({ getVideoElement, src, onMsgChange }) => {
  const onMsgChangeRef = React.useRef(onMsgChange);
  React.useEffect(() => {
    onMsgChangeRef.current = onMsgChange;
  }, [onMsgChange]);

  React.useEffect(() => {
    let player;
    let disposed = false;

    const play = async () => {
      const sdk = await getAliRTS('https://unpkg.com/aliyun-rts-sdk@2.15.0/dist/aliyun-rts-sdk.js');
      if (disposed) {
        return;
      }
      if (!sdk) {
        debug('useAliRTS: 加载 AliRTS 失败');
        return;
      }
      const el = getVideoElement();
      if (!el) {
        return;
      }
      player = sdk.createClient();
      try {
        const remoteStream = await player.subscribe(src);
        if (!disposed) {
          remoteStream.play(el);
        }
      } catch (err) {
        if (!disposed && err && err.errorCode) {
          onMsgChangeRef.current({ type: err.errorCode, detail: err.message });
        }
      }
    };

    onMsgChangeRef.current(null);
    if (src) {
      play();
    }
    return () => {
      disposed = true;
      if (player) {
        player.unsubscribe();
      }
    };
  }, [getVideoElement, src]);

  return null;
};
