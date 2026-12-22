/**
 * Ingredient quantity unit conversion utility (Module 7).
 * Converts mass units directly to grams and volume units (ml, l/litre)
 * only when a valid positive ingredient density (g/ml) is available.
 */

const MASS_TO_GRAMS = {
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
  g: 1,
  gram: 1,
  grams: 1,
  mg: 0.001,
  milligram: 0.001,
  milligrams: 0.001,
  lb: 453.59237,
  lbs: 453.59237,
  pound: 453.59237,
  pounds: 453.59237,
  oz: 28.349523125,
  ounce: 28.349523125,
  ounces: 28.349523125
};

const VOLUME_TO_ML = {
  ml: 1,
  milliliter: 1,
  milliliters: 1,
  millilitre: 1,
  millilitres: 1,
  l: 1000,
  liter: 1000,
  liters: 1000,
  litre: 1000,
  litres: 1000
};

/**
 * Convert an ingredient quantity to grams if possible.
 * @param {number} quantity
 * @param {string} unit
 * @param {number|null|undefined} densityGPerMl
 * @returns {{
 *   originalQuantity: number,
 *   originalUnit: string,
 *   quantityInGrams: number|null,
 *   conversionSkipped: boolean,
 *   conversionNote?: string
 * }}
 */
function convertToGrams(quantity, unit, densityGPerMl = null) {
  const numQty = Number(quantity);
  const normalizedUnit = String(unit || '').trim().toLowerCase();

  if (!Number.isFinite(numQty) || numQty < 0 || !normalizedUnit) {
    return {
      originalQuantity: quantity,
      originalUnit: unit,
      quantityInGrams: null,
      conversionSkipped: true,
      conversionNote: 'Invalid quantity or unit; conversion skipped'
    };
  }

  if (Object.prototype.hasOwnProperty.call(MASS_TO_GRAMS, normalizedUnit)) {
    const grams = Number((numQty * MASS_TO_GRAMS[normalizedUnit]).toFixed(4));
    return {
      originalQuantity: numQty,
      originalUnit: unit,
      quantityInGrams: grams,
      conversionSkipped: false
    };
  }

  if (Object.prototype.hasOwnProperty.call(VOLUME_TO_ML, normalizedUnit)) {
    const density = Number(densityGPerMl);
    if (Number.isFinite(density) && density > 0) {
      const ml = numQty * VOLUME_TO_ML[normalizedUnit];
      const grams = Number((ml * density).toFixed(4));
      return {
        originalQuantity: numQty,
        originalUnit: unit,
        quantityInGrams: grams,
        conversionSkipped: false
      };
    }

    return {
      originalQuantity: numQty,
      originalUnit: unit,
      quantityInGrams: null,
      conversionSkipped: true,
      conversionNote: `Volume-to-mass conversion skipped: valid density (g/ml) not available for unit '${unit}'`
    };
  }

  return {
    originalQuantity: numQty,
    originalUnit: unit,
    quantityInGrams: null,
    conversionSkipped: true,
    conversionNote: `Unit '${unit}' cannot be converted to grams without density/mass mapping`
  };
}

module.exports = {
  convertToGrams,
  MASS_TO_GRAMS,
  VOLUME_TO_ML
};
