import { BitmapData, SpriteSheet, Texture } from '@kurot/core';

function createSheet(video: HTMLVideoElement) {
    const data = BitmapData.fromPackedVideo(video);
    const page = new Texture();
    page.setBitmapData(data);
    const sheet = new SpriteSheet(page);
    return { sheet, onNewFrame: () => BitmapData.invalidate(data) };
}

export {};
