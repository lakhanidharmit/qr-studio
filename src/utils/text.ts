/**
 * Text sanitisation and URL-safety utilities.
 *
 * Every piece of user-supplied or QR-decoded text passes through
 * `sanitizeText` before being rendered or used in navigation.
 */

import { MAX_TEXT_LENGTH } from "../constants";

/**
 * Strip control characters, trim, and truncate a string.
 *
 * Keeps tabs, line feeds, carriage returns, and all printable characters.
 * Removes NUL, DEL, and C0/C1 control codes.
 */
export const sanitizeText = (value: string | null | undefined): string =>
  (value ?? "")
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return (
        code === 9 || // tab
        code === 10 || // line feed
        code === 13 || // carriage return
        (code > 31 && code !== 127) // printable, not DEL
      );
    })
    .join("")
    .trim()
    .slice(0, MAX_TEXT_LENGTH);

/**
 * Return an HTTP/HTTPS URL string if valid, or an empty string.
 *
 * Only `http:` and `https:` protocols are accepted to prevent
 * `javascript:`, `data:`, and other potentially dangerous schemes.
 */
export const getSafeHttpUrl = (value: string): string => {
  try {
    const url = new URL(sanitizeText(value));
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

/**
 * Add a sanitised value to a result array if it hasn't been seen before.
 *
 * @returns `true` if the value was newly added.
 */
export const addUniqueResult = (
  results: string[],
  seen: Set<string>,
  value: string
): boolean => {
  const sanitizedValue = sanitizeText(value);
  if (!sanitizedValue || seen.has(sanitizedValue)) return false;

  seen.add(sanitizedValue);
  results.push(sanitizedValue);
  return true;
};

/**
 * Merge new values into an existing array, skipping duplicates.
 *
 * Returns a new array — does not mutate `previousValues`.
 */
export const appendUniqueValues = (
  previousValues: string[],
  nextValues: string[]
): string[] => {
  const seen = new Set(previousValues);
  const mergedValues = [...previousValues];
  nextValues.forEach((value) => addUniqueResult(mergedValues, seen, value));
  return mergedValues;
};
