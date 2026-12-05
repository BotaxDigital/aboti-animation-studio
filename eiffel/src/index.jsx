import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {CharTest, CharTest2, CharTest3} from './CharTest.jsx';
import {Sample} from './Sample.jsx';
import {DURATION, FPS} from './timing.js';

const Root = () => (<>
  <Composition id="Eiffel" component={Sample} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  <Composition id="CharTest" component={CharTest} durationInFrames={300} fps={30} width={1080} height={600} />
  <Composition id="CharTest2" component={CharTest2} durationInFrames={300} fps={30} width={1080} height={600} />
  <Composition id="CharTest3" component={CharTest3} durationInFrames={300} fps={30} width={1080} height={600} />
</>);
registerRoot(Root);
