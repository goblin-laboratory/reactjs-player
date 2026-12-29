import { EventEmitter } from 'events';

const createMockPlayer = () =>
  Object.assign(new EventEmitter(), {
    attachMediaElement: jest.fn(),
    load: jest.fn(),
    pause: jest.fn(),
    unload: jest.fn(),
    detachMediaElement: jest.fn(),
    destroy: jest.fn(),
  });

export default createMockPlayer;
