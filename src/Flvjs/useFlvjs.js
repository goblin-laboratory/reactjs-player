import React from 'react';

const getLibrary = (name, src) =>
  new Promise((resolve) => {
    if (global[name]) {
      resolve(global[name]);
      return;
    }
    const script = global.document.createElement('script');
    script.onload = () => resolve(global[name]);
    script.onerror = () => resolve(global[name]);
    script.async = true;
    script.src = src;
    global.document.body.appendChild(script);
  });

export default ({ kernel, getVideoElement, src, config, onMsgChange }) => {
  const ref = React.useRef({ config, onMsgChange });

  React.useEffect(() => {
    ref.current = { config, onMsgChange };
  }, [config, onMsgChange]);

  React.useEffect(() => {
    ref.current.onMsgChange(null);

    let cancelled = false;
    let player;
    const loadSource = async () => {
      const library =
        'mpegtsjs' === kernel
          ? await getLibrary('mpegts', 'https://unpkg.com/mpegts.js@1.8.2/dist/mpegts.js')
          : await getLibrary('flvjs', 'https://unpkg.com/flv.js@1.6.2/dist/flv.min.js');
      if (cancelled) {
        return;
      }
      const el = getVideoElement();
      if (!library || !el) {
        // eslint-disable-next-line no-console
        console.error(`useFlvjs: ${kernel} or video element unavailable`);
        return;
      }
      player = library.createPlayer({ isLive: true, type: 'flv', url: src }, { ...ref.current.config });
      if (!player) {
        return;
      }
      player.on(library.Events.ERROR, (type, detail) => {
        if (!cancelled) {
          ref.current.onMsgChange({ type, detail });
        }
      });
      player.attachMediaElement(el);
      player.load();
    };
    if (src) {
      loadSource();
    }

    return () => {
      cancelled = true;
      if (!player) {
        return;
      }
      try {
        player.pause();
      } catch (errMsg) {}
      try {
        player.unload();
      } catch (errMsg) {}
      try {
        player.detachMediaElement();
      } catch (errMsg) {}
      try {
        player.destroy();
      } catch (errMsg) {}
    };
  }, [kernel, src, getVideoElement]);
};
