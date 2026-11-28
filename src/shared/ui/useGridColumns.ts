import { useWindowDimensions } from 'react-native';

/** Screens at least this wide (tablets) get 3 cards per row, phones get 2 */
export const WIDE_SCREEN_WIDTH = 600;

/** Cards per row for the current screen width: 2 on phones, 3 on wide screens */
export const useGridColumns = (): 2 | 3 => {
  const { width } = useWindowDimensions();
  return width >= WIDE_SCREEN_WIDTH ? 3 : 2;
};
