import { customAlphabet } from "nanoid";

const nanoid = customAlphabet("1234567890abcdefghijklmnopqrstuvwxyz", 12);

export function createId(prefix: string) {
  return `${prefix}_${nanoid()}`;
}
