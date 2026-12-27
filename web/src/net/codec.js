export function encodeMsg(ev, data) {
  return JSON.stringify([ev, data]);
}
export function decodeMsg(raw) {
  const arr = JSON.parse(raw);
  return { ev: arr[0], data: arr[1] };
}
