/**
 * Mock for pages/Faucet — avoids import.meta.env syntax error in Jest
 */
import React from 'react';

export const Faucet = () => React.createElement('div', null, 'Faucet mock');
export default Faucet;
