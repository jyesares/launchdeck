export const palette=['#82b4ff','#b5a2f5','#f18d91','#f5c46b','#79d9a8','#70d4df','#e9a1cf','#aabbd0'];
export const normalizeColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():'#aabbd0';
