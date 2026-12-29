import { render } from '@testing-library/react';
import ReactjsPlayer from 'reactjs-player';

test.each([
  ['flvjs', 'flv.js', 'flv.min.js'],
  ['mpegtsjs', 'mpegts.js', 'mpegts.js'],
])('%s loads the same SDK version as the example when the host provides none', (kernel, name, file) => {
  const { version } = require(`${name}/package.json`);
  render(<ReactjsPlayer kernel={kernel} src="example" type="" live controls={false} />);
  const script = document.querySelector(`script[src^="https://unpkg.com/${name}"]`);
  expect(script.src).toBe(`https://unpkg.com/${name}@${version}/dist/${file}`);
  script.remove();
});
