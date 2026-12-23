// Search as you type: ignores case, accents and the order of the words.

/** Text to search in: lower case, without accents ("García" becomes "garcia"). */
export const searchable = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** True if every word of the query occurs in text; text has gone through searchable(). An empty query matches everything. */
export const matches = (text, query) => searchable(query).split(/\s+/).every((word) => text.includes(word));
