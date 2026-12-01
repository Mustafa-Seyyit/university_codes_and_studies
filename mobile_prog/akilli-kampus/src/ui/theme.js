import { useColorScheme } from 'react-native';

const light = {
  background: '#F6F5ED', surface: '#FFFDF7', raised: '#FFFFFF', ink: '#172B24', muted: '#4F6359',
  border: '#DCDDD1', accent: '#145544', accentText: '#FFFFFF', tint: '#E5EFD9', tintText: '#264837',
  hero: '#103B32', heroText: '#FFFDF1', heroMuted: '#C5DBCD', mint: '#C1F0A9', onMint: '#173626',
  danger: '#8E302A', dangerBg: '#F9E7E0', track: '#E9EADE', blue: '#275C86', amber: '#865214',
};
const dark = {
  background: '#14231D', surface: '#1E3027', raised: '#293C31', ink: '#F3F5EA', muted: '#B8CBBE',
  border: '#3C5044', accent: '#BCE9AE', accentText: '#163525', tint: '#324B3B', tintText: '#D5F0C8',
  hero: '#234536', heroText: '#FFFDF1', heroMuted: '#CCE4D6', mint: '#C1F0A9', onMint: '#173626',
  danger: '#FFB8AE', dangerBg: '#542E2A', track: '#3B5144', blue: '#A7D3FD', amber: '#F2C580',
};

export const space = { gutter: 20, maxWidth: 720 };
export const usePalette = () => useColorScheme() === 'dark' ? dark : light;
