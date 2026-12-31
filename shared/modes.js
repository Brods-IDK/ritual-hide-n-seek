// The game modes. Each has its own lobby and its own public rooms.
export const MODES = [
  { id: 'regular', tag: 'PUB', name: 'REGULAR', lines: ['DO THE RITUAL, THEN HIDE.', '1 TO 6 PLAYERS'], color: '#f4f6ff' },
  { id: 'oni', tag: 'ONI', name: 'BE THE ONI', lines: ['ONE PLAYER HUNTS THE REST.', '2 TO 15 PLAYERS'], color: '#ff5a4d' },
  { id: 'survival', tag: 'SUR', name: 'SURVIVAL OF THE FITTEST', lines: ['FIND SUPPLIES. OUTLIVE THE ONIS.', '1 TO 8 PLAYERS'], color: '#74ff9a' },
];
export const cleanMode = (m) => (MODES.some((x) => x.id === m) ? m : 'regular');
