import type { UIDesignTokenType, UIResourceType } from '../model/UIReference.js';
import { UI_DESIGN_TOKEN_TYPES, UI_RESOURCE_TYPES } from '../model/UIReference.js';
import type {
	UIAppearanceDefinition,
	UIComponentEvent,
	UIChildrenPolicy,
	UIComponentDefinition,
	UIPropertyDefinition,
	UIPropertyFormat,
	UIPropertyValueType,
} from './UIComponentDefinition.js';
import { toValueTypes } from './UIComponentDefinition.js';
import { assertNonEmptyString } from '../shared/strings.js';

const CHILDREN_POLICIES = new Set<UIChildrenPolicy>(['multiple', 'none', 'single']);
const COMPONENT_EVENTS = new Set<UIComponentEvent>(['change', 'tap']);
const PROPERTY_VALUE_TYPES = new Set<UIPropertyValueType>([
	'array',
	'asset-reference',
	'boolean',
	'number',
	'object',
	'resource-reference',
	'string',
	'token-reference',
	'value',
]);
const PROPERTY_FORMATS = new Set<UIPropertyFormat>([
	'color', 'gradient-stops', 'layout', 'rectangle', 'resource', 'text-flow', 'token',
]);
const RESOURCE_TYPES = new Set<UIResourceType>(UI_RESOURCE_TYPES);
const TOKEN_TYPES = new Set<UIDesignTokenType>(UI_DESIGN_TOKEN_TYPES);

/**
 * Rejects malformed component metadata before it enters a registry.
 */
export function validateComponentDefinition(definition: UIComponentDefinition): void {
	assertNonEmptyString(definition.type, 'Component type');
	if (definition.extends !== undefined) {
		assertNonEmptyString(definition.extends, 'Base component type');
	}
	if (definition.abstract !== undefined && typeof definition.abstract !== 'boolean') {
		throw new Error('Component abstract flag must be a boolean.');
	}
	if (definition.displayName !== undefined) {
		assertNonEmptyString(definition.displayName, 'Component display name');
	}
	if (definition.description !== undefined) {
		assertNonEmptyString(definition.description, 'Component description');
	}
	if (definition.children !== undefined && !CHILDREN_POLICIES.has(definition.children)) {
		throw new Error(`Unsupported child policy "${String(definition.children)}".`);
	}
	validateAppearanceDefinition(definition.appearance);
	validateComponentEvents(definition.events);
	if (definition.allowUnknownProperties !== undefined && typeof definition.allowUnknownProperties !== 'boolean') {
		throw new Error('allowUnknownProperties must be a boolean.');
	}

	for (const [name, property] of Object.entries(definition.properties ?? {})) {
		assertNonEmptyString(name, 'Component property name');
		validatePropertyDefinition(name, property);
	}
}

function validateAppearanceDefinition(appearance: UIAppearanceDefinition | undefined): void {
	if (appearance === undefined) {
		return;
	}
	if (typeof appearance !== 'object' || appearance === null || Array.isArray(appearance)) {
		throw new Error('Component appearance definition must be an object.');
	}
	if (appearance.states !== undefined && !Array.isArray(appearance.states)) {
		throw new Error('Component appearance states must be an array.');
	}
	if (
		appearance.parts !== undefined &&
		(typeof appearance.parts !== 'object' || appearance.parts === null || Array.isArray(appearance.parts))
	) {
		throw new Error('Component appearance parts must be an object.');
	}
	const states = appearance.states ?? [];
	validateUniqueNames(states, 'Appearance state');
	for (const [name, part] of Object.entries(appearance.parts ?? {})) {
		assertNonEmptyString(name, 'Appearance part name');
		if (typeof part !== 'object' || part === null || Array.isArray(part)) {
			throw new Error(`Appearance part "${name}" must be an object.`);
		}
		if (part.required !== undefined && typeof part.required !== 'boolean') {
			throw new Error(`Appearance part "${name}" required flag must be a boolean.`);
		}
		if (part.type !== undefined) {
			assertNonEmptyString(part.type, `Appearance part "${name}" type`);
		}
	}
}

function validateComponentEvents(events: readonly UIComponentEvent[] | undefined): void {
	if (events === undefined) {
		return;
	}
	if (!Array.isArray(events)) {
		throw new Error('Component events must be an array.');
	}
	const uniqueEvents = new Set<UIComponentEvent>();
	for (const event of events) {
		if (!COMPONENT_EVENTS.has(event)) {
			throw new Error(`Unsupported component event "${String(event)}".`);
		}
		if (uniqueEvents.has(event)) {
			throw new Error(`Component contains duplicate event "${event}".`);
		}
		uniqueEvents.add(event);
	}
}

function validateUniqueNames(values: readonly string[], label: string): void {
	const names = new Set<string>();
	for (const value of values) {
		assertNonEmptyString(value, label);
		if (names.has(value)) {
			throw new Error(`${label} "${value}" is duplicated.`);
		}
		names.add(value);
	}
}

function validatePropertyDefinition(name: string, definition: UIPropertyDefinition): void {
	const valueTypes = toValueTypes(definition.valueType);
	if (valueTypes.length === 0) {
		throw new Error(`Property "${name}" must accept at least one value type.`);
	}
	const uniqueValueTypes = new Set<UIPropertyValueType>();
	for (const valueType of valueTypes) {
		if (!PROPERTY_VALUE_TYPES.has(valueType)) {
			throw new Error(`Unsupported value type "${String(valueType)}" for property "${name}".`);
		}
		if (uniqueValueTypes.has(valueType)) {
			throw new Error(`Property "${name}" contains duplicate value type "${valueType}".`);
		}
		uniqueValueTypes.add(valueType);
	}
	if (definition.format !== undefined && !PROPERTY_FORMATS.has(definition.format)) {
		throw new Error(`Unsupported format "${String(definition.format)}" for property "${name}".`);
	}
	if (
		(definition.format === 'text-flow' || definition.format === 'gradient-stops') &&
		(valueTypes.length !== 1 || valueTypes[0] !== 'array')
	) {
		throw new Error(`Property "${name}" ${definition.format} format requires only the array value type.`);
	}
	validateReferenceTypes(
		name,
		'resourceTypes',
		definition.resourceTypes,
		RESOURCE_TYPES,
		uniqueValueTypes,
		'resource-reference',
	);
	validateReferenceTypes(name, 'tokenTypes', definition.tokenTypes, TOKEN_TYPES, uniqueValueTypes, 'token-reference');
	if (definition.required !== undefined && typeof definition.required !== 'boolean') {
		throw new Error(`Property "${name}" required flag must be a boolean.`);
	}
	if (definition.description !== undefined) {
		assertNonEmptyString(definition.description, `Property "${name}" description`);
	}
	if (definition.integer !== undefined && typeof definition.integer !== 'boolean') {
		throw new Error(`Property "${name}" integer flag must be a boolean.`);
	}
	if (definition.integer && !uniqueValueTypes.has('number') && !uniqueValueTypes.has('value')) {
		throw new Error(`Property "${name}" integer flag requires a numeric value type.`);
	}
	validateNumericConstraint(name, 'minimum', definition.minimum, uniqueValueTypes);
	validateNumericConstraint(name, 'maximum', definition.maximum, uniqueValueTypes);
	if (
		definition.minimum !== undefined &&
		definition.maximum !== undefined &&
		definition.minimum > definition.maximum
	) {
		throw new Error(`Property "${name}" minimum cannot exceed its maximum.`);
	}
	validateEnumValues(name, definition, uniqueValueTypes);
	if (
		definition.defaultValue !== undefined &&
		!matchesPropertyConstraints(definition.defaultValue, definition, uniqueValueTypes)
	) {
		throw new Error(`Property "${name}" default value does not satisfy its schema.`);
	}
}

function validateReferenceTypes<TType extends string>(
	name: string,
	label: 'resourceTypes' | 'tokenTypes',
	values: readonly TType[] | undefined,
	knownValues: ReadonlySet<TType>,
	valueTypes: ReadonlySet<UIPropertyValueType>,
	requiredValueType: UIPropertyValueType,
): void {
	if (values === undefined) return;
	if (!Array.isArray(values) || values.length === 0) {
		throw new Error(`Property "${name}" ${label} must be a non-empty array.`);
	}
	if (!valueTypes.has(requiredValueType)) {
		throw new Error(`Property "${name}" ${label} requires value type "${requiredValueType}".`);
	}
	const uniqueValues = new Set<TType>();
	for (const value of values) {
		if (!knownValues.has(value)) {
			throw new Error(`Property "${name}" contains unsupported ${label} value "${value}".`);
		}
		if (uniqueValues.has(value)) {
			throw new Error(`Property "${name}" contains duplicate ${label} value "${value}".`);
		}
		uniqueValues.add(value);
	}
}

function validateEnumValues(
	name: string,
	definition: UIPropertyDefinition,
	valueTypes: ReadonlySet<UIPropertyValueType>,
): void {
	const enumValues = definition.enumValues;
	if (enumValues === undefined) return;
	if (!Array.isArray(enumValues) || enumValues.length === 0) {
		throw new Error(`Property "${name}" enumValues must be a non-empty array.`);
	}
	for (const value of enumValues) {
		if (!matchesPrimitiveType(value, valueTypes)) {
			throw new Error(`Property "${name}" has an enum value outside its accepted types.`);
		}
	}
	for (let index = 0; index < enumValues.length; index++) {
		if (enumValues.slice(0, index).some(value => Object.is(value, enumValues[index]))) {
			throw new Error(`Property "${name}" contains duplicate enum values.`);
		}
	}
}

function validateNumericConstraint(
	name: string,
	label: 'maximum' | 'minimum',
	value: number | undefined,
	valueTypes: ReadonlySet<UIPropertyValueType>,
): void {
	if (value === undefined) return;
	if (!Number.isFinite(value)) {
		throw new Error(`Property "${name}" ${label} must be a finite number.`);
	}
	if (!valueTypes.has('number') && !valueTypes.has('value')) {
		throw new Error(`Property "${name}" ${label} requires a numeric value type.`);
	}
}

function matchesPropertyConstraints(
	value: boolean | number | string,
	definition: UIPropertyDefinition,
	valueTypes: ReadonlySet<UIPropertyValueType>,
): boolean {
	if (!matchesPrimitiveType(value, valueTypes)) return false;
	if (definition.enumValues && !definition.enumValues.some(item => Object.is(item, value))) {
		return false;
	}
	if (typeof value !== 'number') return true;
	if (definition.minimum !== undefined && value < definition.minimum) return false;
	if (definition.maximum !== undefined && value > definition.maximum) return false;
	return !definition.integer || Number.isInteger(value);
}

function matchesPrimitiveType(value: boolean | number | string, valueTypes: ReadonlySet<UIPropertyValueType>): boolean {
	if (typeof value === 'number' && !Number.isFinite(value)) return false;
	return valueTypes.has('value') || valueTypes.has(typeof value as UIPropertyValueType);
}
