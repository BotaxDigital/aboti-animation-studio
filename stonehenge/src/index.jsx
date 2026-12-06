import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Sample} from './Sample.jsx';
import {DURATION, FPS} from './timing.js';

const Root = () => (<>
  <Composition id="Stonehenge" component={Sample} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} defaultProps={{hdr: true}} />
</>);
registerRoot(Root);
