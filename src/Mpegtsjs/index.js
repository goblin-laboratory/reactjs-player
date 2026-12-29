import React from 'react';
import PropTypes from 'prop-types';
import useMpegtsjs from './useMpegtsjs';

const Mpegtsjs = (props) => {
  useMpegtsjs(props);
  return null;
};

Mpegtsjs.propTypes = {
  getVideoElement: PropTypes.func.isRequired,
  src: PropTypes.string,
  config: PropTypes.object,
  onMsgChange: PropTypes.func.isRequired,
};

Mpegtsjs.defaultProps = {
  src: '',
  config: null,
};

export default React.memo(Mpegtsjs);
