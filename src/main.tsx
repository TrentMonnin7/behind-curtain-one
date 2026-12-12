import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './global.css';
import { BehindCurtainOne } from './games/behindCurtainOne/BehindCurtainOne';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BehindCurtainOne />
  </StrictMode>,
);
