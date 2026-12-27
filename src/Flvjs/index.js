import React from 'react';
import PropTypes from 'prop-types';
import useFlvjs from './useFlvjs';

const Flvjs = (props) => {
  useFlvjs(props);
  return null;
};

Flvjs.propTypes = {
  kernel: PropTypes.oneOf(['flvjs', 'mpegtsjs']).isRequired,
  getVideoElement: PropTypes.func.isRequired,
  src: PropTypes.string,
  config: PropTypes.object,
  onMsgChange: PropTypes.func.isRequired,
};

Flvjs.defaultProps = {
  src: '',
  config: null,
};

export default React.memo(Flvjs);
