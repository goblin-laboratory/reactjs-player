import React from 'react';

const getMpegts = () =>
  new Promise((resolve) => {
    if (window.mpegts) {
      resolve(window.mpegts);
      return;
    }
    const script = document.createElement('script');
    script.onload = () => resolve(window.mpegts);
    script.onerror = () => resolve(window.mpegts);
    script.async = true;
    script.src = 'https://unpkg.com/mpegts.js/dist/mpegts.js';
    document.body.appendChild(script);
  });

export default ({ getVideoElement, src, config, onMsgChange }) => {
  const ref = React.useRef({ config, onMsgChange });

  React.useEffect(() => {
    ref.current = { config, onMsgChange };
  }, [config, onMsgChange]);

  React.useEffect(() => {
    ref.current.onMsgChange(null);

    let cancelled = false;
    let player;
    const loadSource = async () => {
      const mpegts = await getMpegts();
      if (cancelled) {
        return;
      }
      const el = getVideoElement();
      if (!mpegts || !el) {
        // eslint-disable-next-line no-console
        console.error('useMpegtsjs: mpegts.js 或 video 元素不可用');
        return;
      }
      player = mpegts.createPlayer({ isLive: true, type: 'flv', url: src }, { ...ref.current.config });
      if (!player) {
        return;
      }
      player.on(mpegts.Events.ERROR, (type, detail) => {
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
  }, [src, getVideoElement]);
};
