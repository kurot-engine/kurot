import type { DisplayObject } from '@kurot/core';
import {
	BitmapLabel,
	Button,
	EditableText,
	EffectLabel,
	Group,
	Image,
	Label,
	ProgressBar,
	Rect,
	RichLabel,
	TextInput,
	ToggleButton,
} from '@kurot/ui';

const BUILT_IN_FACTORIES: Readonly<Record<string, () => DisplayObject>> = {
	'kui.BitmapLabel': () => new BitmapLabel(),
	'kui.Button': () => new Button(),
	'kui.EditableText': () => new EditableText(),
	'kui.EffectLabel': () => new EffectLabel(),
	'kui.Group': () => new Group(),
	'kui.Image': () => new Image(),
	'kui.Label': () => new Label(),
	'kui.ProgressBar': () => new ProgressBar(),
	'kui.Rect': () => new Rect(),
	'kui.RichLabel': () => new RichLabel(),
	'kui.TextInput': () => new TextInput(),
	'kui.ToggleButton': () => new ToggleButton(),
};

/**
 * Returns the built-in factory for one canonical Kurot UI component type.
 */
export function getBuiltInFactory(type: string): (() => DisplayObject) | undefined {
	return BUILT_IN_FACTORIES[type];
}
