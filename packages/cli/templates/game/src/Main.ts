import { createPlayer, Event, IOErrorEvent, resolveResourceUrl, resource, TextField } from '@kurot/core';
import { Button, Label, Rect, Theme, UILayer } from '@kurot/ui';
import { Tween } from '@kurot/game';
import { LifecycleHandler } from '@/LifecycleHandler';
import { LocaleManager } from '@/LocaleManager';
import { Preloader } from '@/Preloader';
import { StyleManager } from '@/StyleManager';

class Main extends UILayer {
	private _description!: Label;

	async load(preloader: Preloader): Promise<void> {
		await loadScene(preloader);
		preloader.destroy();
		this._createGameScene();
	}

	/**
	 * Play a looping text fade animation.
	 */
	startAnimation(): void {
		const texts = [
			LocaleManager.getString('label.description.open_source'),
			LocaleManager.getString('label.description.push_forward'),
			LocaleManager.getString('label.description.engine'),
		];
		let count = -1;
		const change = (): void => {
			count++;
			if (count >= texts.length) {
				count = 0;
			}
			this._description.text = texts[count];
			const tw = Tween.get(this._description);
			tw.to({ alpha: 1 }, 200);
			tw.wait(2000);
			tw.to({ alpha: 0 }, 200);
			tw.call(change);
		};
		change();
	}

	/**
	 * Create the game scene.
	 *
	 * Build a responsive view with Kurot UI components and constraint-based layout.
	 */
	private _createGameScene(): void {
		// Responsive background
		const sky = new Rect();
		sky.left = 0;
		sky.right = 0;
		sky.top = 0;
		sky.bottom = 0;
		sky.fillColor = 0x2d3436;
		this.addChild(sky);

		// Translucent header
		const topMask = new Rect();
		topMask.left = 0;
		topMask.right = 0;
		topMask.top = 33;
		topMask.height = 172;
		topMask.fillColor = 0x000000;
		topMask.fillAlpha = 0.5;
		this.addChild(topMask);

		// Title
		const colorLabel = new Label();
		colorLabel.textColor = 0xffffff;
		colorLabel.left = 0;
		colorLabel.right = 0;
		colorLabel.top = 80;
		colorLabel.height = 48;
		colorLabel.textAlign = 'center';
		colorLabel.verticalAlign = 'middle';
		colorLabel.text = LocaleManager.getString('label.title');
		colorLabel.size = 36;
		this.addChild(colorLabel);

		// Animated description
		const textfield = new Label();
		this.addChild(textfield);
		textfield.alpha = 0;
		textfield.left = 0;
		textfield.right = 0;
		textfield.top = 135;
		textfield.height = 36;
		textfield.textAlign = 'center';
		textfield.verticalAlign = 'middle';
		textfield.size = 24;
		textfield.textColor = 0xffffff;
		this._description = textfield;

		// UI button using the default theme
		const button = new Button();
		button.label = LocaleManager.getString('label.button');
		button.horizontalCenter = 0;
		button.top = 200;
		button.width = 200;
		this.addChild(button);
	}
}

async function loadScene(preloader: Preloader): Promise<void> {
	preloader.updateText('Loading resource configuration...');
	await resource.loadConfig('resource/default.res.json', 'resource/');

	preloader.updateProgress(1, 2);
	preloader.updateText('Loading theme...');
	await loadTheme();

	preloader.updateProgress(2, 2);
	if (resource.hasGroup('preload')) {
		preloader.updateText('Loading resources...');
		await resource.loadGroup('preload', 0, (loaded, total) => {
			preloader.onProgress(loaded, total);
		});
	}
	LocaleManager.init(
		resource.get('locale_json'),
		name => resource.get(name),
		new URLSearchParams(window.location.search).get('lang') ?? '',
	);
}

async function loadTheme(): Promise<void> {
	const theme = new Theme(resolveResourceUrl(new URL('resource/default.thm.json', document.baseURI)));
	await new Promise<void>((resolve, reject) => {
		const onLoaded = (): void => {
			theme.removeEventListener(IOErrorEvent.IO_ERROR, onFailure);
			resolve();
		};
		const onFailure = (): void => {
			theme.removeEventListener(Event.COMPLETE, onLoaded);
			reject(new Error('Could not load the game theme.'));
		};
		theme.once(Event.COMPLETE, onLoaded);
		theme.once(IOErrorEvent.IO_ERROR, onFailure);
	});
}

/**
 * The page can reveal the Player as soon as it has rendered the Preloader.
 * Load the game in parallel so fast loads go straight to the scene.
 */
export async function prepareGame(reveal: () => Promise<void>): Promise<void> {
	await StyleManager.init();
	TextField.default_fontFamily = StyleManager.fontFamily;
	const canvas = document.getElementById('gameCanvas');
	if (!(canvas instanceof HTMLCanvasElement)) {
		throw new Error('Missing gameCanvas.');
	}
	const app = createPlayer({ canvas });
	const preloader = new Preloader();
	let markRendered: () => void;
	const firstFrame = new Promise<void>(resolve => {
		markRendered = resolve;
	});
	const onFrame = (): void => {
		app.stage.removeEventListener(Event.ENTER_FRAME, onFrame);
		markRendered();
	};
	try {
		const main = new Main();
		await preloader.init();
		main.addChild(preloader);
		LifecycleHandler.init(app.stage);
		// The default ticker sends ENTER_FRAME after rendering the stage.
		app.stage.addEventListener(Event.ENTER_FRAME, onFrame);
		app.start(main);
		await Promise.all([firstFrame.then(reveal), main.load(preloader)]);
		main.startAnimation();
	} catch (error) {
		app.stage.removeEventListener(Event.ENTER_FRAME, onFrame);
		preloader.destroy();
		LifecycleHandler.clear();
		app.destroy();
		throw error;
	}
}
