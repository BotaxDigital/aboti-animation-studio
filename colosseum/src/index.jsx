import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Colosseum} from './Colosseum.jsx';
import {DURATION, FPS} from './story.js';

registerRoot(() => <Composition id="Colosseum" component={Colosseum} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />);
