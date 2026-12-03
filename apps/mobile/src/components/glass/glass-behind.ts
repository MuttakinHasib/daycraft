import { createContext } from 'react';

/** The key of the layer behind the current screen, for the glass panel of a sheet to blur. */
export const GlassBehindContext = createContext<string | undefined>(undefined);
