import { useContext } from 'react';
import { ThemeContext } from '../store/ThemeContext';

export function useTheme() {
  return useContext(ThemeContext);
}
