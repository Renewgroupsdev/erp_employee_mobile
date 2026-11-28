import { createContext } from 'react';
import { AppTheme } from './theme.types';

export const ThemeContext = createContext<AppTheme | undefined>(undefined);
