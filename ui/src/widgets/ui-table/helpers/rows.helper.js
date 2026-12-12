/**
 * Helpers for merging incoming rows into the data held by a ui-table.
 * Kept free of Vue/DOM dependencies so they can be unit tested.
 */

const getRowId = (row, uniqueKey) => (row !== null && typeof row === 'object') ? row[uniqueKey] : undefined
const hasId = (id) => id !== undefined && id !== null

/**
 * Append `incoming` rows to `existing` rows. When `uniqueKey` is set, any
 * incoming row whose `uniqueKey` value matches an existing row replaces that
 * row in place, instead of being added to the end of the table.
 * Rows without a value (`undefined` or `null`) for `uniqueKey` are always appended.
 * @param {Array} existing - the rows currently held by the table
 * @param {Array} incoming - the rows that have just been received
 * @param {string} [uniqueKey] - name of the row property that uniquely identifies a row
 * @returns {Array} a new array with the merged rows
 */
function mergeRows (existing, incoming, uniqueKey) {
    if (!uniqueKey) {
        return [...(existing || []), ...(incoming || [])]
    }
    const rows = [...(existing || [])]
    // map each identifier to the position of its row
    const positions = new Map()
    rows.forEach((row, index) => {
        const id = getRowId(row, uniqueKey)
        if (hasId(id)) {
            positions.set(id, index)
        }
    })
    for (const row of (incoming || [])) {
        const id = getRowId(row, uniqueKey)
        if (hasId(id) && positions.has(id)) {
            rows[positions.get(id)] = row
        } else {
            if (hasId(id)) {
                positions.set(id, rows.length)
            }
            rows.push(row)
        }
    }
    return rows
}

/**
 * Point the selection at the current version of each selected row, matched on
 * `uniqueKey`, so rows that `mergeRows` replaced in place stay selected.
 * Accepts a single row ("click" selection) or an array of rows ("checkbox" selection).
 * Selected rows without a match in `rows` are left as they are.
 * @param {Object|Array|null} selected - the selected row, or the array of selected rows
 * @param {Array} rows - the rows currently held by the table
 * @param {string} [uniqueKey] - name of the row property that uniquely identifies a row
 * @returns {Object|Array|null} the selection, in the same shape as `selected`
 */
function remapSelection (selected, rows, uniqueKey) {
    if (!uniqueKey || !selected) {
        return selected
    }
    // map each identifier to its row
    const rowsById = new Map()
    for (const row of (rows || [])) {
        const id = getRowId(row, uniqueKey)
        if (hasId(id)) {
            rowsById.set(id, row)
        }
    }
    const remap = (row) => {
        const id = getRowId(row, uniqueKey)
        return hasId(id) && rowsById.has(id) ? rowsById.get(id) : row
    }
    return Array.isArray(selected) ? selected.map(remap) : remap(selected)
}

export { mergeRows, remapSelection }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { mergeRows, remapSelection }
    module.exports.default = module.exports
}
