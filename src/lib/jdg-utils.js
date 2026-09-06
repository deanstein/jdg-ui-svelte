import CryptoJS from 'crypto-js';
import { get } from 'svelte/store';
import { v4 as uuidv4 } from 'uuid';

import { windowHeight as windowHeightStore } from './stores/jdg-ui-store.js';
import {
	jdgRepoOwner,
	fetchLatestBuildDate,
	fetchTotalCommitsQty,
	fetchLatestCommitDate
} from './jdg-persistence-management.js';
import { getDistancePxToBottomOfHeader } from './jdg-ui-management.js';
import jdgImageMeta from './schemas/jdg-image-meta.js';
import { JDG_SCHEMA_VERSION } from './schemas/jdg-schema-versions.js';

///
/// WINDOW UTILS
///

// remove an anchor tag from the URL
export const removeAnchorTagFromHistory = () => {
	const url = new URL(window.location.href);
	const cleanUrl = url.origin + url.pathname;
	window.history.replaceState(null, '', cleanUrl);
};

///
/// DOM UTILS
///

// traverses the DOM upwards to find a scrolling div
// if it doesn't find one, return the original element
export const getNearestScrollingElement = (element) => {
	let current = element.parentElement;
	while (current) {
		const style = getComputedStyle(current);
		const overflowY = style.overflowY;
		const hasScroll = current.scrollHeight > current.clientHeight;

		if ((overflowY === 'auto' || overflowY === 'scroll') && hasScroll) {
			return current;
		}

		current = current.parentElement;
	}

	// return the initial element if no scrolling container found
	return element;
};

///
/// FUNCTION UTILS
///

// Runs a function that's potentially sync or async
// and chooses the right path
export const runFnSyncOrAsync = async (fn, ...args) => {
	if (typeof fn !== 'function') return;

	const result = fn(...args);
	if (result instanceof Promise) {
		await result;
	}
};

///
/// ARRAY UTILS
///

export const shuffleArray = (arr) => {
	const shuffled = [...arr];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	return shuffled;
};

export const addUniqueValueToArray = (array, value) => {
	if (!array.includes(value)) {
		array.push(value);
	}
	return array;
};

export const getIsValueInArray = (array, value) => {
	const index = array.indexOf(value);
	return index > -1 ? true : false;
};

export const getIsObjectInArray = (array, obj) => {
	if (!obj || !array || typeof obj?.id === 'undefined') return false;
	return array.some((item) => item?.id === obj?.id);
};

export const getIsObjectInObject = (objToSearch, key, value) => {
	if (!objToSearch || !key || typeof value === 'undefined') return false;

	// Recursive search through nested objects
	const searchRecursive = (obj) => {
		for (const nested of Object.values(obj)) {
			if (nested && typeof nested === 'object') {
				// Check if this object has the matching key-value pair
				if (nested[key] === value) {
					return true;
				}
				// Recurse into nested objects (but only if it doesn't have the key we're looking for)
				// This allows us to check nested structures like arch.atc_elevator
				if (nested[key] === undefined) {
					if (searchRecursive(nested)) {
						return true;
					}
				}
			}
		}
		return false;
	};

	return searchRecursive(objToSearch);
};

export const removeValueFromArray = (array, value) => {
	const index = array.indexOf(value);
	if (index > -1) {
		array.splice(index, 1);
	}
	return array;
};

///
/// ENCRYPTION UTILS
///

export const decrypt = (encrypted, password) => {
	try {
		var encryptedWA = CryptoJS.enc.Base64.parse(encrypted);
		var saltWA = CryptoJS.lib.WordArray.create(encryptedWA.words.slice(8 / 4, 16 / 4));
		var ciphertextWA = CryptoJS.lib.WordArray.create(
			encryptedWA.words.slice(16 / 4, encryptedWA.words.length)
		);

		var keyIvWA = CryptoJS.PBKDF2(password, saltWA, {
			keySize: (32 + 16) / 4,
			iterations: 10000,
			hasher: CryptoJS.algo.SHA256
		});
		var keyWA = CryptoJS.lib.WordArray.create(keyIvWA.words.slice(0, 32 / 4));
		var ivWA = CryptoJS.lib.WordArray.create(keyIvWA.words.slice(32 / 4, (32 + 16) / 4));

		var decryptedWA = CryptoJS.AES.decrypt(
			// @ts-ignore
			{
				ciphertext: ciphertextWA
			},
			keyWA,
			{
				iv: ivWA
			}
		);
		var decrypted = decryptedWA.toString(CryptoJS.enc.Utf8);

		if (decrypted === '') {
			throw new Error('Incorrect password. Decryption failed.');
		}

		return decrypted;
	} catch (error) {
		throw new Error('Error decrypting: ' + error.message);
	}
};

///
/// OBJECT UTILS
///

export const instantiateObject = (object, overrides = {}) => {
	return {
		...JSON.parse(JSON.stringify(object)),
		...JSON.parse(JSON.stringify(overrides))
	};
};

export const areObjectsEqual = (obj1, obj2) => {
	const logReasons = false;

	// Check if both objects are null or undefined
	if (obj1 === obj2) {
		return true;
	}
	// Check if both objects are not null and have the same type
	if (typeof obj1 !== typeof obj2 || obj1 === null || obj2 === null) {
		logReasons ? console.log('not equal because of null and type thing') : () => {};
		return false;
	}

	// If both objects are objects
	if (typeof obj1 === 'object') {
		// Get the keys of both objects
		const keys1 = Object.keys(obj1);
		const keys2 = Object.keys(obj2);
		// Check if the number of keys are the same
		if (keys1.length !== keys2.length) {
			logReasons ? console.log('not equal because of key length', keys1, keys2) : () => {};
			return false;
		}
		// Check each property of the objects recursively
		for (let key of keys1) {
			if (!areObjectsEqual(obj1[key], obj2[key])) {
				logReasons ? console.log('one of the keys not equal', obj1[key], obj2[key]) : () => {};
				return false;
			}
		}
		return true;
	}

	// If both objects are not arrays or objects, compare them directly
	return obj1 === obj2;
};

// Returns true if the keys in guideObject aren't present in testObject
export const doesObjectNeedUpgrade = (guideObject, testObject) => {
	for (const key in guideObject) {
		if (!(key in testObject)) return true;

		const schemaVal = guideObject[key];
		const objVal = testObject[key];

		if (
			schemaVal &&
			typeof schemaVal === 'object' &&
			!Array.isArray(schemaVal) &&
			schemaVal !== null
		) {
			if (!objVal || typeof objVal !== 'object' || doesObjectNeedUpgrade(schemaVal, objVal)) {
				return true;
			}
		}
	}

	return false;
};

// Extract data from schemas that also include UI defs
export const extractDefaultsFromSchema = (schemaObject = {}) => {
	const result = {};

	for (const [key, field] of Object.entries(schemaObject)) {
		result[key] =
			typeof field === 'object' && field !== null && 'default' in field ? field.default : field; // fallback for legacy fields or primitives
	}

	return result;
};

// Reconstruct an object in schema order to ensure properties appear in the same order as defined in the schema
// This is useful for ensuring version fields and other schema-defined properties appear in the correct position
export const orderObjectBySchema = (schemaObject, dataObject) => {
	const orderedObject = {};
	// First, add properties in schema order
	for (const key of Object.keys(schemaObject)) {
		if (dataObject.hasOwnProperty(key)) {
			orderedObject[key] = dataObject[key];
		}
	}
	// Then, add any extra properties that might not be in the schema (shouldn't happen, but be safe)
	for (const key of Object.keys(dataObject)) {
		if (!schemaObject.hasOwnProperty(key)) {
			orderedObject[key] = dataObject[key];
		}
	}
	return orderedObject;
};

// Extract an object from a file
// Useful for getting the imageMetaRegistry from an imageMetaRegistry.js file
/*
 * @param {string} source - The full JS file content as a string.
 * @param {string} variableName - The name of the object variable to extract.
 * @returns {string|null} - The raw string content inside the braces (not parsed).
 */
export let extractObjectLiteral = (jsFileString, variableName) => {
	const pattern = new RegExp(`const\\s+${variableName}\\s*=\\s*{([\\s\\S]*?)};?\\s*$`, 'm');
	const match = jsFileString.match(pattern);
	return match ? match[1].trim() : null;
};

/*
 * Extract an object literal from a JS file string, properly handling nested braces.
 * @param {string} jsFileString - The full JS file content as a string.
 * @param {string} variableName - The name of the object variable to extract.
 * @returns {string|null} - The full object literal including outer braces, or null if not found.
 */
export let extractObjectLiteralBalanced = (jsFileString, variableName) => {
	// Find where the variable declaration starts
	const startPattern = new RegExp(`const\\s+${variableName}\\s*=\\s*{`);
	const startMatch = jsFileString.match(startPattern);
	if (!startMatch) {
		return null;
	}

	const startIndex = startMatch.index + startMatch[0].length - 1; // Position of opening {
	let braceCount = 0;
	let inString = false;
	let stringChar = null;
	let escaped = false;

	for (let i = startIndex; i < jsFileString.length; i++) {
		const char = jsFileString[i];

		if (escaped) {
			escaped = false;
			continue;
		}

		if (char === '\\') {
			escaped = true;
			continue;
		}

		// Handle string boundaries
		if (!inString && (char === '"' || char === "'" || char === '`')) {
			inString = true;
			stringChar = char;
		} else if (inString && char === stringChar) {
			inString = false;
			stringChar = null;
		}

		// Only count braces outside of strings
		if (!inString) {
			if (char === '{') {
				braceCount++;
			} else if (char === '}') {
				braceCount--;
				if (braceCount === 0) {
					// Found the matching closing brace
					return jsFileString.substring(startIndex, i + 1);
				}
			}
		}
	}

	return null; // No matching closing brace found
};

/*
 * Extract and parse an object literal from a JS file string.
 * @param {string} jsFileString - The full JS file content as a string.
 * @param {string} variableName - The name of the object variable to extract.
 * @returns {object|null} - The parsed object, or null if extraction/parsing fails.
 */
export let extractAndParseObjectLiteral = (jsFileString, variableName) => {
	const objectLiteralString = extractObjectLiteralBalanced(jsFileString, variableName);
	if (!objectLiteralString) {
		console.error('Could not extract object literal for', variableName);
		return null;
	}
	try {
		// Use Function constructor to safely parse the object literal
		// This is safer than eval() as it doesn't have access to local scope
		return new Function(`return ${objectLiteralString}`)();
	} catch (err) {
		console.error('Failed to parse object literal for', variableName, ':', err);
		console.error('Extracted string (first 500 chars):', objectLiteralString.substring(0, 500));
		return null;
	}
};

// Replace an object literal in a file
// Useful for updating the imageMetaRegistry inside an imageMetaRegistry.js file
/*
 * @param {string} jsFileString - The full JS file content as a string.
 * @param {string} variableName - The name of the object variable to replace.
 * @param {string} newObjectBody - The new object body as a string (everything inside the braces).
 * @returns {string} - The updated JS file content with the object replaced.
 */
export let replaceObjectLiteral = (jsFileString, variableName, newObjectBody) => {
	const pattern = new RegExp(`(const\\s+${variableName}\\s*=\\s*{)([\\s\\S]*?)(};?)`, 'm');

	const match = jsFileString.match(pattern);
	if (!match) {
		throw new Error(`Could not find object literal for variable "${variableName}"`);
	}

	return jsFileString.replace(pattern, `$1\n${newObjectBody}\n$3`);
};

export const deepMatchObjects = (dataToMatch, dataToChange) => {
	for (const key in dataToMatch) {
		if (!dataToChange.hasOwnProperty(key)) {
			// Directly copy the value from dataToMatch
			dataToChange[key] = Array.isArray(dataToMatch[key])
				? []
				: typeof dataToMatch[key] === 'object' && dataToMatch[key] !== null
					? deepMatchObjects(dataToMatch[key], {})
					: dataToMatch[key];
		} else if (
			typeof dataToMatch[key] === 'object' &&
			dataToMatch[key] !== null &&
			typeof dataToChange[key] === 'object' &&
			dataToChange[key] !== null
		) {
			// Recurse into nested objects
			deepMatchObjects(dataToMatch[key], dataToChange[key]);
		}
	}
	return dataToChange;
};

export const setNestedObjectProperty = (obj, path, value) => {
	let parts = path.split('.');
	let last = parts.pop();
	let target = obj;
	for (let part of parts) {
		target = target[part] || {};
	}
	target[last] = value;
	return obj;
};

// gets an object from an array of objects
export const getObjectByKeyValue = (arr, key, value) => {
	for (let i = 0; i < arr.length; i++) {
		if (arr[i][key] === value) {
			return arr[i];
		}
	}
	return undefined;
};

// replaces an object in an array of objects
export const addOrReplaceObjectByKeyValue = (arr, key, value, replacementObject) => {
	for (let i = 0; i < arr.length; i++) {
		if (arr[i][key] === value) {
			arr[i] = replacementObject;
			return true; // replaced
		}
	}
	arr.push(replacementObject); // added
	return false; // no replacement, but added
};

// deletes an object in an array of objects
export const deleteObjectByKeyValue = (arr, key, value) => {
	for (let i = 0; i < arr.length; i++) {
		if (arr[i][key] === value) {
			arr.splice(i, 1);
			return true; // indicate that object was deleted
		}
	}
	return false; // indicate that object was not found
};

///
/// DATE UTILS
///

export const getIsDateValid = (dateToTest) => {
	const date = new Date(dateToTest);
	const isValid = !isNaN(date.getTime());
	//console.log("Date to test: " + dateToTest, "Is valid? " + isValid)
	return isValid;
};

export const convertDateToUTC = (date) => {
	return new Date(
		date.getUTCFullYear(),
		date.getUTCMonth(),
		date.getUTCDate(),
		date.getUTCHours(),
		date.getUTCMinutes(),
		date.getUTCSeconds()
	);
};

export const getNumDaysBetweenDates = (startDate, endDate) => {
	const correctedStartDate = new Date(startDate);
	const correctedEndDate = new Date(endDate);

	const diffInMs = correctedEndDate.getTime() - correctedStartDate.getTime();
	const days = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

	return days;
};

export const getNumYearsBetweenDates = (startDate, endDate) => {
	const correctedStartDate = new Date(startDate);
	const correctedEndDate = new Date(endDate);

	const diffInMs = correctedEndDate.getTime() - correctedStartDate.getTime();
	const days = diffInMs / (1000 * 60 * 60 * 24);

	// Calculate years using average days per year (365.25 accounts for leap years)
	// For positive values: floor to round down (1.2 years -> 1 year)
	// For negative values: ceil to round towards zero (-0.0164 years -> 0 years)
	const yearsDecimal = days / 365.25;
	const years = yearsDecimal >= 0 ? Math.floor(yearsDecimal) : Math.ceil(yearsDecimal);

	return years;
};

export const getYearsAndMonthsBetweenDates = (startDate, endDate) => {
	const correctedStartDate = new Date(startDate);
	const correctedEndDate = new Date(endDate);

	const diffInMs = correctedEndDate.getTime() - correctedStartDate.getTime();
	const days = diffInMs / (1000 * 60 * 60 * 24);

	// Calculate years using average days per year (365.25 accounts for leap years)
	// For positive values: floor to round down (1.2 years -> 1 year)
	// For negative values: ceil to round towards zero (-0.0164 years -> 0 years)
	const yearsDecimal = days / 365.25;
	const years = yearsDecimal >= 0 ? Math.floor(yearsDecimal) : Math.ceil(yearsDecimal);

	// Calculate remaining days after removing full years
	const daysInYears = years * 365.25;
	const remainingDays = days - daysInYears;

	// Calculate months from remaining days (average 30.44 days per month)
	// For positive values: floor to round down
	// For negative values: ceil to round towards zero
	const monthsDecimal = remainingDays / 30.44;
	const months = monthsDecimal >= 0 ? Math.floor(monthsDecimal) : Math.ceil(monthsDecimal);

	return { years, months };
};

export const formatAgeDisplay = (years, months) => {
	const parts = [];

	// Only show years if not 0
	if (years !== 0) {
		parts.push(`${Math.abs(years)} ${Math.abs(years) === 1 ? 'year' : 'years'}`);
	}

	// Only show months if not 0
	if (months !== 0) {
		parts.push(`${Math.abs(months)} ${Math.abs(months) === 1 ? 'month' : 'months'}`);
	}

	return parts.join(', ');
};

export const formatAgeDisplayWithRounding = (
	years,
	months,
	showMonths = false,
	totalDays = null
) => {
	// Check for invalid values
	if (!isFinite(years) || !isFinite(months)) {
		return null;
	}

	// Calculate total decimal years
	const totalYears = years + months / 12;

	// If total is less than 1 year, show months, weeks, or days
	if (Math.abs(totalYears) < 1) {
		if (months !== 0) {
			return `${Math.abs(months)} ${Math.abs(months) === 1 ? 'month' : 'months'}`;
		}

		if (totalDays !== null && totalDays !== 0) {
			const absDays = Math.abs(totalDays);
			if (absDays < 7) {
				return `${absDays} ${absDays === 1 ? 'day' : 'days'}`;
			}
			const weeks = Math.floor(absDays / 7);
			return `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
		}

		return null;
	}

	// For 1 year or more, round to nearest year using 0.5 as midpoint
	// Check the fractional part: if >= 0.5, round up; if < 0.5, round down
	// Handle both positive and negative values
	const absTotalYears = Math.abs(totalYears);
	const wholeYears = Math.floor(absTotalYears);
	const fractionalPart = absTotalYears - wholeYears;

	let roundedYears;
	if (fractionalPart >= 0.5) {
		// Round up (away from zero)
		roundedYears = totalYears >= 0 ? wholeYears + 1 : -(wholeYears + 1);
	} else {
		// Round down (towards zero)
		roundedYears = totalYears >= 0 ? wholeYears : -wholeYears;
	}

	// If rounded to 0, show nothing
	if (roundedYears === 0) {
		return null;
	}

	// Build the display string
	let display = `${Math.abs(roundedYears)} ${Math.abs(roundedYears) === 1 ? 'year' : 'years'}`;

	// If showMonths is true and months is non-zero, append months
	if (showMonths && months !== 0) {
		display += `, ${Math.abs(months)} ${Math.abs(months) === 1 ? 'month' : 'months'}`;
	}

	return display;
};

///
/// NUMBER UTILS
///

export const isNumberValid = (number) => {
	return typeof number === 'number' && number !== 0 && !isNaN(number) && number !== Infinity;
};

///
/// STRING UTILS
///

// get a pixel value from a string
export const getPixelValueFromString = (input) => {
	if (input === 'auto') return undefined;

	const match = input.match(/^(\d*\.?\d+)(\D+)$/);
	if (!match) return undefined;

	const [_, valueStr, unit] = match;
	const value = parseFloat(valueStr);

	const converters = {
		px: (v) => v,
		vh: (v) => (v / 100) * window.innerHeight,
		vw: (v) => (v / 100) * window.innerWidth,
		svh: (v) => (v / 100) * Math.min(window.innerHeight, document.documentElement.clientHeight),
		lvh: (v) => (v / 100) * Math.max(window.innerHeight, document.documentElement.clientHeight),
		dvh: (v) => (v / 100) * document.documentElement.clientHeight,
		rem: (v) => v * parseFloat(getComputedStyle(document.documentElement).fontSize),
		em: (v) => v * parseFloat(getComputedStyle(document.body).fontSize)
		// Add more units as needed
	};

	const converter = converters[unit];
	return converter ? Math.ceil(converter(value)) : undefined;
};

// replaces spaces with hyphens, and converts to lowercase
// for use in converting section titles into anchor tags
export const convertStringToAnchorTag = (string, addHash = true) => {
	// don't do anything if it appears
	// the string is already formatted as an anchor tag
	const anchorTagPattern = /^#[a-z0-9-]+$/;
	if (anchorTagPattern.test(string)) {
		return string;
	}

	string = string?.replace(/ /g, '-').toLowerCase();
	// Add the hash if it doesn't exist already
	if (string && addHash && !string.startsWith('#')) {
		string = '#' + string;
	}
	return string;
};

// build code is in this format:
// yyyymmdd.nn where yyyymmdd is the "build date" and nn is the "build number" (see below)
export const getBuildCode = async (repoName) => {
	// build date is either the latest build date or the latest commit date
	const buildDate =
		(await fetchLatestBuildDate(jdgRepoOwner, repoName)) ??
		(await fetchLatestCommitDate(jdgRepoOwner, repoName));
	// build number is number of commits
	const buildNumber = await fetchTotalCommitsQty(jdgRepoOwner, repoName);
	const newDate = new Date(buildDate);
	const year = newDate.getFullYear().toString();
	let month = (newDate.getMonth() + 1).toString();
	if (month.length === 1) {
		month = '0' + month;
	}
	let day = newDate.getDate().toString();
	if (day.length === 1) {
		day = '0' + day;
	}

	return year
		.concat(month)
		.concat(day)
		.concat('.' + buildNumber);
};

export const largest = (a, b) => {
	if (a > b) return a;
	else if (a === b) return a;
	else return b;
};

export const getExtensionFromUrl = (url) => {
	let fileExtensionWithDot = '';

	if (url) {
		try {
			const parsedUrl = new URL(url);
			const pathParts = parsedUrl.pathname.split('/');
			const fileNameWithExtension = pathParts.pop();
			const fileExtension = fileNameWithExtension.split('.').pop();

			if (fileExtension) {
				fileExtensionWithDot = `.${fileExtension}`;
			}
		} catch (error) {
			console.error('Error parsing URL:', error);
		}
	}

	return fileExtensionWithDot;
};

export const openUrl = (url, newTab) => {
	if (newTab) {
		window.open(url, '_blank');
	} else {
		window.location.href = url;
	}
};

///
/// ELEMENT UTILS
///

export const getMaxElementWidthPx = (elementRef) => {
	let maxWidthPx;
	// temporarily set the width to 100%
	const existingWidth = elementRef.style.width;
	elementRef.style.width = '100%';
	// get the maxWidth
	maxWidthPx = elementRef.clientWidth;
	// reset the style to what it was before
	elementRef.style.width = existingWidth;
	return maxWidthPx;
};

export const getMaxElementHeightPx = (elementRef) => {
	let maxHeightPx;
	// temporarily set the height to 100%
	const existingHeight = elementRef.style.height;
	elementRef.style.height = '100%';
	// get the maxHeightPx
	maxHeightPx = elementRef.clientHeight;
	// reset the style to what it was before
	elementRef.style.height = existingHeight;
	return maxHeightPx;
};

///
/// IMAGE AND PIXEL UTILS
///

export const upgradeImageMeta = (imageMeta) => {
	let upgradedImageMeta = imageMeta;

	// Instantiate and deepmatch if the version isn't matching or is missing
	// Also upgrade if id is missing (new images)
	if (!imageMeta?.id || !imageMeta.version || imageMeta.version !== JDG_SCHEMA_VERSION) {
		const newImageMeta = instantiateObject(jdgImageMeta);
		upgradedImageMeta = deepMatchObjects(newImageMeta, imageMeta);

		// Ensure the version is up to date
		upgradedImageMeta.version = JDG_SCHEMA_VERSION;
	}

	/*** FILL IN MISSING FIELDS ***/

	// Add random ID if there's no ID
	if (!upgradedImageMeta.id) {
		upgradedImageMeta.id = uuidv4();
	}
	// Set the alt to the caption if the alt isn't defined
	if (upgradedImageMeta.caption && !upgradedImageMeta.alt) {
		upgradedImageMeta.alt = upgradedImageMeta.caption;
	}

	// Reconstruct object in schema order to ensure version appears at the end
	return orderObjectBySchema(jdgImageMeta, upgradedImageMeta);
};

// Upgrade all entries of an imageMetaRegistry
export const upgradeImageMetaRegistry = (registry) => {
	const upgradeEntry = (entry) => {
		if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
			// If it's an imageMeta object (has src or caption), upgrade it
			if ('src' in entry || 'caption' in entry || 'alt' in entry) {
				return upgradeImageMeta(entry);
			}
			// Otherwise, recurse into nested object
			return Object.fromEntries(
				Object.entries(entry).map(([key, value]) => [key, upgradeEntry(value)])
			);
		}
		return entry; // Return as-is if not an object
	};

	return upgradeEntry(registry);
};

// Get an imageMeta from the registry by key
// Supports dot notation for nested keys (e.g., "ccm._1968_03_07_von_frellick")
export const getImageMetaByKey = (registry, key) => {
	if (!registry || !key || typeof key !== 'string') return null;

	const parts = key.split('.');
	let current = registry;

	for (const part of parts) {
		if (!current || typeof current !== 'object') return null;
		current = current[part];
	}

	// Verify this looks like an imageMeta (has src)
	return current?.src ? current : null;
};

// Resolve an array of registry keys to imageMeta objects
export const resolveImageMetaKeys = (keys, registry) => {
	if (!Array.isArray(keys) || !registry) return [];

	return keys
		.filter((key) => typeof key === 'string')
		.map((key) => getImageMetaByKey(registry, key))
		.filter(Boolean);
};

export const getMIMEType = (binaryData) => {
	if (!binaryData) {
		return;
	}

	const signatures = {
		'data:image/jpeg': [[0xff, 0xd8, 0xff]],
		'data:image/png': [
			[0x89, 0x50, 0x4e, 0x47], // PNG signature
			[0x89, 0x4c, 0x4e, 0x47] // Alternate PNG signature
		]
	};

	const bytes = new Uint8Array(binaryData.length);

	for (let i = 0; i < binaryData.length; i++) {
		bytes[i] = binaryData.charCodeAt(i);
	}

	for (const format in signatures) {
		const formatSignatures = signatures[format];
		for (const signature of formatSignatures) {
			const matchesSignature = signature.every((byte, index) => byte === bytes[index]);
			if (matchesSignature) {
				return format;
			}
		}
	}

	return 'data:image/png'; // Unknown format
};

export const doesStringContainVh = (string) => {
	const contains = typeof string === 'string' && string.includes('vh');
	return contains;
};

// Converts a number (plain vh) or a string containing 'vh' (svh, dvh, lvh, etc.) to pixels.
// Uses jdg-ui-store windowHeight when set (>0); otherwise falls back to live layout metrics per unit.
// asCssLength: when true, returns a px string for vh-like inputs and passes through empty / non-vh lengths unchanged (for style props).
export const convertVhToPixels = (value, asCssLength = false) => {
	if (asCssLength && (value === '' || value === undefined || value === null)) {
		return value;
	}
	if (typeof window === 'undefined') {
		return value;
	}

	const isVhLike =
		typeof value === 'number' || (typeof value === 'string' && doesStringContainVh(value));

	if (asCssLength && !isVhLike) {
		return value;
	}
	if (!isVhLike) {
		return value;
	}

	const numericValue = parseFloat(String(value));
	const valueStr = String(value).toLowerCase();

	const storedH = get(windowHeightStore);
	let viewportHeight;
	if (typeof storedH === 'number' && storedH > 0) {
		viewportHeight = storedH;
	} else if (valueStr.includes('svh')) {
		viewportHeight = Math.min(window.innerHeight, document.documentElement.clientHeight);
	} else if (valueStr.includes('lvh')) {
		viewportHeight = Math.max(window.innerHeight, document.documentElement.clientHeight);
	} else if (valueStr.includes('dvh')) {
		viewportHeight = document.documentElement.clientHeight;
	} else {
		viewportHeight = window.innerHeight;
	}

	const px = (numericValue / 100) * viewportHeight;

	if (asCssLength) {
		return `${px}px`;
	}
	return px;
};

export const convertPixelsToVh = (pixelValue) => {
	if (typeof window === 'undefined') {
		return 0;
	} else {
		return ((pixelValue / window.innerHeight) * 100).toString() + 'vh';
	}
};

export const convertRemToPixels = (remValue) => {
	return (
		remValue * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('font-size'))
	);
};

// get a pixel value from whatever is passed into the maxHeight prop
export const getMaxHeightPxFromProp = (maxheightProp, containerRef) => {
	let maxHeightPx;
	// only calculate maxHeight if prop is not auto
	if (maxheightProp !== 'auto') {
		maxHeightPx = getPixelValueFromString(maxheightProp);
	} else {
		maxHeightPx = getMaxElementHeightPx(containerRef);
	}
	return maxHeightPx;
};

// get a pixel value from whatever is passed into the maxHeight prop
export const getMaxWidthPxFromProp = (maxWidthProp, containerRef) => {
	let maxWidthPx;
	// only calculate maxWidth if prop is not auto
	if (maxWidthProp !== 'auto') {
		maxWidthPx = getPixelValueFromString(maxWidthProp);
	} else {
		maxWidthPx = getMaxElementWidthPx(containerRef);
	}
	return maxWidthPx;
};

//
// COLOR UTILS
//

export const getRgbaAlpha = (rgba) => {
	let components = parseRgba(rgba);
	if (components) {
		return components[3] ? components[3] : 1;
	}
	return null;
};

export const setRgbaAlpha = (rgba, newAlpha) => {
	let components = parseRgba(rgba);
	if (components) {
		// Replace the alpha component with the new value
		components[3] = newAlpha;
		// Construct a new rgba string
		return `rgba(${components[0]}, ${components[1]}, ${components[2]}, ${components[3]})`;
	}
	return null;
};

export const parseRgba = (rgbaColorString) => {
	const match = rgbaColorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)/i);
	if (match) {
		return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseFloat(match[4] || 1)];
	}
	return null;
};

export const convertHexToRGBA = (hexColor, alpha = 1) => {
	const r = parseInt(hexColor.slice(1, 3), 16);
	const g = parseInt(hexColor.slice(3, 5), 16);
	const b = parseInt(hexColor.slice(5, 7), 16);

	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// adjusts a given color to meet a WCAG contrast value
export const adjustColorForContrast = (
	colorToChange,
	baseColor,
	minContrastRatio = 2.5 /* WCAG contrast value (ideal is 4.5) */
) => {
	// if incoming color is transparent, do nothing
	if (colorToChange === 'transparent') {
		return colorToChange;
	}
	//console.log("Adjusting color for contrast. Color to change: " + colorToChange + " and base color: " + baseColor);
	// check if color and baseColor are in HEX or RGBA format
	let isColorHex = typeof colorToChange === 'string' && colorToChange.startsWith('#');
	let isBaseColorHex = typeof baseColor === 'string' && baseColor.startsWith('#');

	// convert color and baseColor to RGB
	let rgbColor = isColorHex ? hexToRgb(colorToChange) : rgbaToRgb(colorToChange);
	let rgbBaseColor = isBaseColorHex ? hexToRgb(baseColor) : rgbaToRgb(baseColor);

	// extract alpha value if colorToChange is in RGBA format
	let alpha = 1; // Default alpha value
	if (!isColorHex && typeof colorToChange === 'string') {
		let rgbaMatch = colorToChange.match(/rgba\((\d+), (\d+), (\d+), (\d+\.?\d*)\)/);
		if (rgbaMatch) {
			alpha = parseFloat(rgbaMatch[4]);
		}
	}

	// calculate the contrast ratio
	let contrastRatio = calculateContrastRatio(rgbColor, rgbBaseColor);
	//console.log("Contrast ratio for " + colorToChange + ": " + contrastRatio);

	const maxIterations = 10;
	let iterations = 0;

	// if the contrast ratio is less than the minimum contrast ratio, adjust the color
	while (contrastRatio < minContrastRatio && iterations < maxIterations) {
		// If the base color is light, make the color darker
		if (isLight(rgbBaseColor)) {
			// @ts-expect-error
			rgbColor = darkenColor(rgbColor, 0.1);
		} else {
			// if the base color is dark, make the color lighter
			// @ts-expect-error
			rgbColor = lightenColor(rgbColor, 0.1);
		}

		// recalculate the contrast ratio
		contrastRatio = calculateContrastRatio(rgbColor, rgbBaseColor);

		iterations++;
	}

	// convert the color back to its original format
	let adjustedColor = isColorHex ? rgbToHex(rgbColor) : rgbToRgba(rgbColor, alpha);

	return adjustedColor;
};

export const rgbaToRgb = (rgba) => {
	let r, g, b, a;
	if (typeof rgba === 'string') {
		// Extract the r, g, b, a values from the rgba string
		[r, g, b, a] = rgba.slice(5, -1).split(',').map(Number);
	} else if (typeof rgba === 'object' && 'r' in rgba && 'g' in rgba && 'b' in rgba) {
		// If rgba is an object, extract the r, g, b values directly
		({ r, g, b } = rgba);
	} else {
		throw new Error(
			'Invalid color format for color ' + rgba + '. Please use either rgba format or an RGB object.'
		);
	}

	return { r, g, b };
};

export const rgbToRgba = (rgb, alpha) => {
	// Combine the r, g, b values into an rgba string with the given alpha
	let rgba = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;

	return rgba;
};

export const hexToRgb = (hex) => {
	let result;
	if (hex.length === 9) {
		// handle 8-digit hex (with alpha)
		result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
		return result
			? {
					r: parseInt(result[1], 16),
					g: parseInt(result[2], 16),
					b: parseInt(result[3], 16),
					a: parseInt(result[4], 16) / 255 // alpha value between 0 and 1
				}
			: null;
	} else {
		// handle 6-digit hex (without alpha)
		result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
		return result
			? {
					r: parseInt(result[1], 16),
					g: parseInt(result[2], 16),
					b: parseInt(result[3], 16),
					a: 1
				}
			: null;
	}
};

export const rgbToHex = (rgb) => {
	return '#' + ((1 << 24) + (rgb.r << 16) + (rgb.g << 8) + rgb.b).toString(16).slice(1);
};

export const calculateContrastRatio = (color1, color2) => {
	let l1 = getRelativeLuminance(color1) + 0.05;
	let l2 = getRelativeLuminance(color2) + 0.05;

	// Ensure l1 is the relative luminance of the lighter color
	if (l1 < l2) {
		[l1, l2] = [l2, l1];
	}

	return l1 / l2;
};

export const getRelativeLuminance = (color) => {
	let rgb = [color.r, color.g, color.b];
	rgb = rgb.map((c) => {
		c /= 255;
		return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
	});
	return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};

export const isLight = (color) => {
	let yiq = (color.r * 299 + color.g * 587 + color.b * 114) / 1000;
	return yiq >= 128;
};

export const lightenColor = (color, lightenRatio, matchInputType = true) => {
	let rgbColor;
	let inputFormat = 'object';

	if (typeof color === 'string') {
		if (color.startsWith('#')) {
			rgbColor = hexToRgb(color);
			inputFormat = 'hex';
		} else if (color.startsWith('rgba')) {
			rgbColor = rgbaToRgb(color);
			inputFormat = 'rgba';
		} else {
			throw new Error(
				'Invalid color format for color ' + color + '. Please use either rgba or hex format.'
			);
		}
	} else if (typeof color === 'object' && 'r' in color && 'g' in color && 'b' in color) {
		rgbColor = color;
	} else {
		throw new Error(
			'Invalid color format for color ' +
				color +
				'. Please use either rgba or hex format or an RGB object.'
		);
	}

	let ratio = 1 + lightenRatio;
	let result = {
		r: Math.min(Math.round(rgbColor.r * ratio), 255),
		g: Math.min(Math.round(rgbColor.g * ratio), 255),
		b: Math.min(Math.round(rgbColor.b * ratio), 255)
	};

	if (matchInputType) {
		switch (inputFormat) {
			case 'hex':
				return rgbToHex(result);
			case 'rgba':
				return `rgba(${result.r}, ${result.g}, ${result.b}, ${rgbColor.a || 1})`;
			default:
				return result;
		}
	} else {
		return result;
	}
};

export const darkenColor = (color, darkenRatio, matchInputType = true) => {
	let rgbColor;
	let inputFormat = 'object';

	if (typeof color === 'string') {
		if (color.startsWith('#')) {
			rgbColor = hexToRgb(color);
			inputFormat = 'hex';
		} else if (color.startsWith('rgba')) {
			rgbColor = rgbaToRgb(color);
			inputFormat = 'rgba';
		} else {
			throw new Error(
				'Invalid color format for color ' + color + '. Please use either rgba or hex format.'
			);
		}
	} else if (typeof color === 'object' && 'r' in color && 'g' in color && 'b' in color) {
		rgbColor = color;
	} else {
		throw new Error(
			'Invalid color format for color ' +
				color +
				'. Please use either rgba or hex format or an RGB object.'
		);
	}

	let ratio = 1 - darkenRatio;
	let result = {
		r: Math.max(Math.round(rgbColor.r * ratio), 0),
		g: Math.max(Math.round(rgbColor.g * ratio), 0),
		b: Math.max(Math.round(rgbColor.b * ratio), 0)
	};

	if (matchInputType) {
		switch (inputFormat) {
			case 'hex':
				return rgbToHex(result);
			case 'rgba':
				return `rgba(${result.r}, ${result.g}, ${result.b}, ${rgbColor.a || 1})`;
			default:
				return result;
		}
	} else {
		return result;
	}
};

const hueToRgb = (p, q, t) => {
	if (t < 0) t += 1;
	if (t > 1) t -= 1;
	if (t < 1 / 6) return p + (q - p) * 6 * t;
	if (t < 1 / 2) return q;
	if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
	return p;
};

export const setHexColorSaturation = (hexColor, saturation) => {
	let r = parseInt(hexColor.substring(1, 3), 16) / 255;
	let g = parseInt(hexColor.substring(3, 5), 16) / 255;
	let b = parseInt(hexColor.substring(5, 7), 16) / 255;

	let max = Math.max(r, g, b);
	let min = Math.min(r, g, b);
	let h,
		s,
		l = (max + min) / 2;

	if (max === min) {
		h = s = 0; // achromatic
	} else {
		let d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		switch (max) {
			case r:
				h = (g - b) / d + (g < b ? 6 : 0);
				break;
			case g:
				h = (b - r) / d + 2;
				break;
			case b:
				h = (r - g) / d + 4;
				break;
		}
		h /= 6;
	}

	s = saturation / 100;
	if (s === 0) {
		r = g = b = l; // achromatic
	} else {
		const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
		const p = 2 * l - q;
		r = hueToRgb(p, q, h + 1 / 3);
		g = hueToRgb(p, q, h);
		b = hueToRgb(p, q, h - 1 / 3);
	}

	return `#${Math.round(r * 255)
		.toString(16)
		.padStart(2, '0')}${Math.round(g * 255)
		.toString(16)
		.padStart(2, '0')}${Math.round(b * 255)
		.toString(16)
		.padStart(2, '0')}`;
};

export const parseRgbaColorString = (rgbaColorString) => {
	const match = rgbaColorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)/i);
	if (match) {
		return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseFloat(match[4] || 1)];
	}
	return null;
};

export const generateGradient = (steps, colorString1, colorString2, colorString3) => {
	const startColor = parseRgbaColorString(colorString1);
	const midColor = parseRgbaColorString(colorString2);
	const endColor = colorString3 ? parseRgbaColorString(colorString3) : midColor;
	const colors = [];
	const halfSteps = Math.floor(steps / 2);

	for (let i = 0; i < halfSteps; i++) {
		const r = startColor[0] + ((midColor[0] - startColor[0]) / halfSteps) * i;
		const g = startColor[1] + ((midColor[1] - startColor[1]) / halfSteps) * i;
		const b = startColor[2] + ((midColor[2] - startColor[2]) / halfSteps) * i;
		const a = startColor[3] + ((midColor[3] - startColor[3]) / halfSteps) * i;
		colors.push(`rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a.toFixed(2)})`);
	}

	for (let i = halfSteps; i < steps; i++) {
		const r = midColor[0] + ((endColor[0] - midColor[0]) / halfSteps) * (i - halfSteps);
		const g = midColor[1] + ((endColor[1] - midColor[1]) / halfSteps) * (i - halfSteps);
		const b = midColor[2] + ((endColor[2] - midColor[2]) / halfSteps) * (i - halfSteps);
		const a = midColor[3] + ((endColor[3] - midColor[3]) / halfSteps) * (i - halfSteps);
		colors.push(`rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a.toFixed(2)})`);
	}

	return colors;
};

/**
 * Convert RGB to HSL
 */
const rgbToHsl = (r, g, b) => {
	r /= 255;
	g /= 255;
	b /= 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	let h,
		s,
		l = (max + min) / 2;

	if (max === min) {
		h = s = 0; // achromatic
	} else {
		const d = max - min;
		s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
		switch (max) {
			case r:
				h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
				break;
			case g:
				h = ((b - r) / d + 2) / 6;
				break;
			case b:
				h = ((r - g) / d + 4) / 6;
				break;
		}
	}
	return [h * 360, s * 100, l * 100];
};

/**
 * Convert HSL to RGB
 */
const hslToRgb = (h, s, l) => {
	h /= 360;
	s /= 100;
	l /= 100;
	let r, g, b;

	if (s === 0) {
		r = g = b = l; // achromatic
	} else {
		const hue2rgb = (p, q, t) => {
			if (t < 0) t += 1;
			if (t > 1) t -= 1;
			if (t < 1 / 6) return p + (q - p) * 6 * t;
			if (t < 1 / 2) return q;
			if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
			return p;
		};
		const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
		const p = 2 * l - q;
		r = hue2rgb(p, q, h + 1 / 3);
		g = hue2rgb(p, q, h);
		b = hue2rgb(p, q, h - 1 / 3);
	}

	return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
};

/**
 * Find the corollary (complementary) color by shifting hue 180 degrees
 * while maintaining similar lightness and saturation
 */
export const getCorollaryColor = (rgbaColorString) => {
	const parsed = parseRgbaColorString(rgbaColorString);
	if (!parsed) return rgbaColorString;

	const [r, g, b, a] = parsed;
	const [h, s, l] = rgbToHsl(r, g, b);

	// Shift hue by 180 degrees (complementary color)
	const complementaryH = (h + 180) % 360;
	const [newR, newG, newB] = hslToRgb(complementaryH, s, l);

	return `rgba(${newR}, ${newG}, ${newB}, ${a.toFixed(2)})`;
};

/**
 * Generate random gradient points for an event
 * Returns an array of {x, y} positions as percentages
 */
export const generateGradientPoints = (numPoints, seed = null) => {
	// Use seed for deterministic randomness per event
	const random = seed !== null ? seededRandom(seed) : Math.random;
	const points = [];

	for (let i = 0; i < numPoints; i++) {
		points.push({
			x: random() * 100, // 0-100%
			y: random() * 100 // 0-100%
		});
	}

	return points;
};

/**
 * Simple seeded random number generator
 */
const seededRandom = (seed) => {
	let value = seed;
	return () => {
		value = (value * 9301 + 49297) % 233280;
		return value / 233280;
	};
};

/**
 * Interpolate between two colors
 * Returns a color that is a blend of color1 and color2
 * @param {string} color1 - First color (rgba string)
 * @param {string} color2 - Second color (rgba string)
 * @param {number} ratio - Blend ratio (0 = color1, 1 = color2)
 * @returns {string} Interpolated rgba color string
 */
export const interpolateColors = (color1, color2, ratio) => {
	const parsed1 = parseRgbaColorString(color1);
	const parsed2 = parseRgbaColorString(color2);
	if (!parsed1 || !parsed2) return color1;

	const [r1, g1, b1, a1] = parsed1;
	const [r2, g2, b2, a2] = parsed2;

	const r = Math.round(r1 + (r2 - r1) * ratio);
	const g = Math.round(g1 + (g2 - g1) * ratio);
	const b = Math.round(b1 + (b2 - b1) * ratio);
	const a = a1 + (a2 - a1) * ratio;

	return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
};

/**
 * Constrain a corollary color to not exceed a maximum contrast ratio
 * If the contrast is too high, interpolate between base and corollary
 * @param {string} baseColor - The base color (rgba string)
 * @param {string} corollaryColor - The corollary color from spectrum (rgba string)
 * @param {number} maxContrastRatio - Maximum allowed contrast ratio (default: 1.3)
 * @returns {string} Constrained corollary color (rgba string)
 */
export const constrainCorollaryColor = (baseColor, corollaryColor, maxContrastRatio = 1.3) => {
	const rgbBase = rgbaToRgb(baseColor);
	const rgbCorollary = rgbaToRgb(corollaryColor);

	const contrast = calculateContrastRatio(rgbBase, rgbCorollary);

	// If contrast is within limit, use the corollary as-is
	if (contrast <= maxContrastRatio) {
		return corollaryColor;
	}

	// Otherwise, find a color between base and corollary that's within the limit
	// Use binary search to find the right interpolation ratio
	let minRatio = 0;
	let maxRatio = 1;
	let bestColor = baseColor;

	for (let i = 0; i < 10; i++) {
		const testRatio = (minRatio + maxRatio) / 2;
		const testColor = interpolateColors(baseColor, corollaryColor, testRatio);
		const rgbTest = rgbaToRgb(testColor);
		const testContrast = calculateContrastRatio(rgbBase, rgbTest);

		if (testContrast <= maxContrastRatio) {
			bestColor = testColor;
			minRatio = testRatio;
		} else {
			maxRatio = testRatio;
		}
	}

	return bestColor;
};

/**
 * Generate a CSS radial gradient string from points
 * Creates a gradient that transitions from the base color to corollary color
 * at multiple points across the surface
 */
export const generateEventGradient = (baseColor, corollaryColor, points) => {
	if (!points || points.length === 0) {
		return baseColor; // Fallback to solid color
	}

	// Create multiple radial gradients, one for each point
	// Each gradient creates a spot that blends the corollary color with the base
	const gradientLayers = [];

	points.forEach((point, index) => {
		// Alternate between corollary and base color at center for variety
		const centerColor = index % 2 === 0 ? corollaryColor : baseColor;

		// Create a radial gradient for this point
		// Control size through color stops - vary the stop positions for different sizes
		// Smaller stop values = larger gradient, larger stop values = smaller gradient
		const minStop = 25;
		const maxStop = 50;
		const stopStep = (maxStop - minStop) / Math.max(1, points.length - 1);
		const centerStop = minStop + index * stopStep;
		const fadeStop = centerStop + 25;

		// Create gradient that fades from center color to transparent
		// This allows the base color to show through
		// Use simple circle syntax (no size specified) - most compatible
		gradientLayers.push(
			`radial-gradient(circle at ${point.x}% ${point.y}%, ${centerColor} 0%, ${centerColor} ${centerStop}%, transparent ${fadeStop}%)`
		);
	});

	// Add base color as the bottom layer (background)
	// In CSS, the last background listed is rendered first (bottom layer)
	gradientLayers.push(baseColor);

	// Return as comma-separated list for CSS background property
	// First listed = top layer, last listed = bottom layer
	return gradientLayers.join(', ');
};

///
/// CLOUDINARY UTILS
///

export const isUrlCloudinary = (url) => {
	if (url?.includes('cloudinary.com')) {
		return true;
	} else {
		return false;
	}
};

// Extract an asset path from a Cloudinary URL
export const extractCloudinaryAssetpath = (url) => {
	try {
		const parts = new URL(url).pathname.split('/');
		const uploadIndex = parts.indexOf('upload');
		if (uploadIndex === -1 || uploadIndex + 2 >= parts.length) return null;

		const maybeVersion = parts[uploadIndex + 1];
		const isVersion = /^v\d+$/.test(maybeVersion);
		const folderStart = uploadIndex + (isVersion ? 2 : 1);
		const fileName = parts[parts.length - 1];
		const folderParts = parts.slice(folderStart, parts.length - 1);

		const folder = folderParts.join('/');
		const path = folder ? `${folder}/${fileName}` : fileName;
		// Decode URL-encoded characters (e.g., %20 → space) to prevent double-encoding
		// when this path is later used in API calls with encodeURIComponent
		return decodeURIComponent(path);
	} catch {
		return null;
	}
};

export const replaceCloudinaryAssetPath = (url, newPath) => {
	try {
		const u = new URL(url);
		const parts = u.pathname.split('/');
		const uploadIndex = parts.indexOf('upload');
		if (uploadIndex === -1) return null;

		const maybeVersion = parts[uploadIndex + 1];
		const isVersion = /^v\d+$/.test(maybeVersion);
		const versionPart = isVersion ? [maybeVersion] : [];

		const newParts = newPath.split('/');
		const newFileName = newParts.pop();
		const newFolderParts = newParts;

		const newPathSegments = [
			...parts.slice(0, uploadIndex + 1),
			...versionPart,
			...newFolderParts,
			newFileName
		];

		u.pathname = newPathSegments.join('/');
		return u.toString();
	} catch {
		return null;
	}
};

export const addCloudinaryUrlTransformation = (url, transformation = 'f_auto') => {
	if (isUrlCloudinary(url)) {
		let parts = url.split('/upload/');
		let baseUrl = parts[0];
		let path = parts[1];

		// remove existing f_auto transformation if it exists
		// TODO: Remove this once all imageMetaRegistry are rid of manual f_auto
		path = path.replace(/^f_auto\/|\/f_auto\/|\/f_auto$/, '');

		return `${baseUrl}/upload/${transformation}/${path}`;
	}
	return url;
};

export const addCloudinaryUrlWidth = (url, width) => {
	if (isUrlCloudinary(url)) {
		return addCloudinaryUrlTransformation(url, `f_auto,w_${width},c_fill`);
	}
	return url;
};

export const addCloudinaryUrlHeight = (url, height) => {
	if (isUrlCloudinary(url)) {
		return addCloudinaryUrlTransformation(url, `f_auto,h_${height},c_fill`);
	}
	return url;
};

///
/// SCROLLING UTILS
///

// scrolls to the given anchor id
// with options for accounting for header and additional offset
// note that JDGContentBoxFloating anchors are already positioned with header height offset
export const scrollToAnchor = (anchorId, accountForHeader = false, additionalOffset = 0) => {
	// ensure the anchorId is properly formatted
	const anchorIdPostProcessed = convertStringToAnchorTag(anchorId, false);
	const element = document.getElementById(anchorIdPostProcessed);
	if (element) {
		// if not accounting to header and no add'l offset, do the simple thing
		if (accountForHeader == false && additionalOffset == 0) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
		// otherwise, do some calculations
		else {
			const rect = element.getBoundingClientRect();
			const scrollTop = window.scrollY || document.documentElement.scrollTop;
			const topValue = accountForHeader
				? rect.top + scrollTop - getDistancePxToBottomOfHeader() - additionalOffset
				: rect.top + scrollTop - additionalOffset;
			window.scrollTo({
				top: topValue,
				behavior: 'smooth'
			});
		}
	} else {
		console.error('scrollToAnchor: Element not found by ID: ' + anchorIdPostProcessed);
	}
};

export const getIsWindowScrolledToBottom = () => {
	return window.innerHeight + window.scrollY === document.body.offsetHeight;
};

///
/// TIMELINE DATE UTILS
/// Shared date display logic for timeline events: approximate dates Jan 1 → year only; other 1st → month + year; else full.
///

/** Parse a date string (ISO date-only or with time) to a Date. Date-only strings are treated as UTC midnight. */
export function parseTimelineEventDate(dateStr) {
	if (dateStr == null || dateStr === '') {
		return { date: null, valid: false, utcMonth: 0, utcDate: 0, utcFullYear: 0 };
	}
	const normalized =
		typeof dateStr === 'string' && dateStr.length === 10 ? dateStr + 'T00:00:00.000Z' : dateStr;
	const date = new Date(normalized);
	const valid = date.toString() !== 'Invalid Date' && !Number.isNaN(date.getTime());
	return {
		date,
		valid,
		utcMonth: date.getUTCMonth(),
		utcDate: date.getUTCDate(),
		utcFullYear: date.getUTCFullYear()
	};
}

/** Display mode for approximate dates: yearOnly (Jan 1), monthYearOnly (other 1st), or full. */
export function getTimelineEventDateDisplayMode(date, isApprx) {
	if (!date || !(date instanceof Date) || Number.isNaN(date.getTime())) return 'full';
	if (!isApprx) return 'full';
	const m = date.getUTCMonth();
	const d = date.getUTCDate();
	if (m === 0 && d === 1) return 'yearOnly';
	if (d === 1) return 'monthYearOnly';
	return 'full';
}

/**
 * Format a timeline event date as a long, locale-friendly string for read-only display.
 * @param {string} dateStr - ISO date string (e.g. '2026-06-01')
 * @param {boolean} [isApprx=false] - whether the date is approximate (shortens Jan 1 → year, other 1st → month + year)
 * @param {{ yearOnlyPrefix?: string }} [options] - optional prefix when showing year only (e.g. 'Circa ' for captions)
 * @returns {string}
 */
const UTC_DATE_OPTS = { timeZone: 'UTC' };

export function formatTimelineEventDateLong(dateStr, isApprx = false, options = {}) {
	const { yearOnlyPrefix = '' } = options;
	const { date, valid } = parseTimelineEventDate(dateStr);
	if (!valid || !date) return dateStr ?? '';
	const mode = getTimelineEventDateDisplayMode(date, isApprx);
	// Format in UTC so the displayed month/year match getUTCMonth/getUTCDate (e.g. Aug 1 UTC stays August in all timezones)
	const baseOpts = { ...UTC_DATE_OPTS };
	if (mode === 'yearOnly') {
		return yearOnlyPrefix + date.toLocaleDateString(undefined, { ...baseOpts, year: 'numeric' });
	}
	if (mode === 'monthYearOnly') {
		return date.toLocaleDateString(undefined, { ...baseOpts, year: 'numeric', month: 'long' });
	}
	return date.toLocaleDateString(undefined, {
		...baseOpts,
		year: 'numeric',
		month: 'long',
		day: 'numeric'
	});
}
