import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Giza} from './Giza.jsx';
import {DURATION, FPS} from './story.js';

registerRoot(() => <Composition id="Giza" component={Giza} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />);
