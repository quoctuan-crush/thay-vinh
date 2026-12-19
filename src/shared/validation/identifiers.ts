import { NAME_LIMIT } from "../constants/limits";

export const CODE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
export function nameTooLong(value: string) {
  return [...value].length > NAME_LIMIT;
}
