# EditableText

Package: `@kurot/ui@5.5.0`. Generated from public declarations and JSDoc.

```ts
class EditableText extends Label implements IDisplayText
```

Editable text component with native UI layout participation and prompt support.

The native-input TextField lives inside this Component, just like Label's
display TextField. Consequently BasicLayout constraints are resolved on the
wrapper first and updateDisplayList passes the final bounds to StageText.

Related types: [Label](Label-class.md), [IDisplayText](IDisplayText-interface.md).

## Members

| Member | Scope | Reference |
| --- | --- | --- |
| `constructor` | public | [open](EditableText-class/constructor-constructor.md) |
| `isRenderGroup` | public, inherited | [open](EditableText-class/isRenderGroup-property.md) |
| `skinNameExplicitlySet` | public, inherited | [open](EditableText-class/skinNameExplicitlySet-property.md) |
| `ui` | public, inherited | [open](EditableText-class/ui-property.md) |
| `static defaultTouchEnabled` | public, inherited | [open](EditableText-class/static-defaultTouchEnabled-property.md) |
| `alpha` | public, inherited | [open](EditableText-class/alpha-accessor.md) |
| `anchorOffsetX` | public, inherited | [open](EditableText-class/anchorOffsetX-accessor.md) |
| `anchorOffsetY` | public, inherited | [open](EditableText-class/anchorOffsetY-accessor.md) |
| `blendMode` | public, inherited | [open](EditableText-class/blendMode-accessor.md) |
| `bold` | public, inherited | [open](EditableText-class/bold-accessor.md) |
| `bottom` | public, inherited | [open](EditableText-class/bottom-accessor.md) |
| `cacheAsBitmap` | public, inherited | [open](EditableText-class/cacheAsBitmap-accessor.md) |
| `cacheDigits` | public, inherited | [open](EditableText-class/cacheDigits-accessor.md) |
| `caretIndex` | public | [open](EditableText-class/caretIndex-accessor.md) |
| `contentHeight` | public, inherited | [open](EditableText-class/contentHeight-accessor.md) |
| `contentWidth` | public, inherited | [open](EditableText-class/contentWidth-accessor.md) |
| `currentState` | public, inherited | [open](EditableText-class/currentState-accessor.md) |
| `displayAsPassword` | public | [open](EditableText-class/displayAsPassword-accessor.md) |
| `enabled` | public, inherited | [open](EditableText-class/enabled-accessor.md) |
| `filters` | public, inherited | [open](EditableText-class/filters-accessor.md) |
| `flipX` | public, inherited | [open](EditableText-class/flipX-accessor.md) |
| `flipY` | public, inherited | [open](EditableText-class/flipY-accessor.md) |
| `fontFamily` | public, inherited | [open](EditableText-class/fontFamily-accessor.md) |
| `graphics` | public, inherited | [open](EditableText-class/graphics-accessor.md) |
| `height` | public, inherited | [open](EditableText-class/height-accessor.md) |
| `horizontalCenter` | public, inherited | [open](EditableText-class/horizontalCenter-accessor.md) |
| `hostComponentKey` | public, inherited | [open](EditableText-class/hostComponentKey-accessor.md) |
| `includeInLayout` | public, inherited | [open](EditableText-class/includeInLayout-accessor.md) |
| `inputType` | public | [open](EditableText-class/inputType-accessor.md) |
| `isCachedAsTexture` | public, inherited | [open](EditableText-class/isCachedAsTexture-accessor.md) |
| `italic` | public, inherited | [open](EditableText-class/italic-accessor.md) |
| `left` | public, inherited | [open](EditableText-class/left-accessor.md) |
| `lineSpacing` | public, inherited | [open](EditableText-class/lineSpacing-accessor.md) |
| `mask` | public, inherited | [open](EditableText-class/mask-accessor.md) |
| `matrix` | public, inherited | [open](EditableText-class/matrix-accessor.md) |
| `maxChars` | public, inherited | [open](EditableText-class/maxChars-accessor.md) |
| `maxHeight` | public, inherited | [open](EditableText-class/maxHeight-accessor.md) |
| `maxWidth` | public, inherited | [open](EditableText-class/maxWidth-accessor.md) |
| `measuredHeight` | public, inherited | [open](EditableText-class/measuredHeight-accessor.md) |
| `measuredWidth` | public, inherited | [open](EditableText-class/measuredWidth-accessor.md) |
| `minFontSize` | public, inherited | [open](EditableText-class/minFontSize-accessor.md) |
| `minHeight` | public, inherited | [open](EditableText-class/minHeight-accessor.md) |
| `minWidth` | public, inherited | [open](EditableText-class/minWidth-accessor.md) |
| `multiline` | public, inherited | [open](EditableText-class/multiline-accessor.md) |
| `name` | public, inherited | [open](EditableText-class/name-accessor.md) |
| `numChildren` | public, inherited | [open](EditableText-class/numChildren-accessor.md) |
| `numElements` | public, inherited | [open](EditableText-class/numElements-accessor.md) |
| `parent` | public, inherited | [open](EditableText-class/parent-accessor.md) |
| `percentHeight` | public, inherited | [open](EditableText-class/percentHeight-accessor.md) |
| `percentWidth` | public, inherited | [open](EditableText-class/percentWidth-accessor.md) |
| `prompt` | public | [open](EditableText-class/prompt-accessor.md) |
| `promptColor` | public | [open](EditableText-class/promptColor-accessor.md) |
| `renderedSize` | public, inherited | [open](EditableText-class/renderedSize-accessor.md) |
| `restrict` | public | [open](EditableText-class/restrict-accessor.md) |
| `right` | public, inherited | [open](EditableText-class/right-accessor.md) |
| `rotation` | public, inherited | [open](EditableText-class/rotation-accessor.md) |
| `scaleX` | public, inherited | [open](EditableText-class/scaleX-accessor.md) |
| `scaleY` | public, inherited | [open](EditableText-class/scaleY-accessor.md) |
| `scrollH` | public, inherited | [open](EditableText-class/scrollH-accessor.md) |
| `scrollRect` | public, inherited | [open](EditableText-class/scrollRect-accessor.md) |
| `scrollV` | public, inherited | [open](EditableText-class/scrollV-accessor.md) |
| `selectionBeginIndex` | public | [open](EditableText-class/selectionBeginIndex-accessor.md) |
| `selectionEndIndex` | public | [open](EditableText-class/selectionEndIndex-accessor.md) |
| `size` | public, inherited | [open](EditableText-class/size-accessor.md) |
| `skewX` | public, inherited | [open](EditableText-class/skewX-accessor.md) |
| `skewY` | public, inherited | [open](EditableText-class/skewY-accessor.md) |
| `skin` | public, inherited | [open](EditableText-class/skin-accessor.md) |
| `skinName` | public, inherited | [open](EditableText-class/skinName-accessor.md) |
| `skinParts` | public, inherited | [open](EditableText-class/skinParts-accessor.md) |
| `skinReady` | protected, inherited | [open](EditableText-class/skinReady-accessor.md) |
| `sortableChildren` | public, inherited | [open](EditableText-class/sortableChildren-accessor.md) |
| `stage` | public, inherited | [open](EditableText-class/stage-accessor.md) |
| `stroke` | public, inherited | [open](EditableText-class/stroke-accessor.md) |
| `strokeColor` | public, inherited | [open](EditableText-class/strokeColor-accessor.md) |
| `text` | public | [open](EditableText-class/text-accessor.md) |
| `textAlign` | public, inherited | [open](EditableText-class/textAlign-accessor.md) |
| `textColor` | public | [open](EditableText-class/textColor-accessor.md) |
| `textFit` | public, inherited | [open](EditableText-class/textFit-accessor.md) |
| `textFitOverflow` | public, inherited | [open](EditableText-class/textFitOverflow-accessor.md) |
| `tint` | public, inherited | [open](EditableText-class/tint-accessor.md) |
| `top` | public, inherited | [open](EditableText-class/top-accessor.md) |
| `touchChildren` | public, inherited | [open](EditableText-class/touchChildren-accessor.md) |
| `touchEnabled` | public, inherited | [open](EditableText-class/touchEnabled-accessor.md) |
| `verticalAlign` | public, inherited | [open](EditableText-class/verticalAlign-accessor.md) |
| `verticalCenter` | public, inherited | [open](EditableText-class/verticalCenter-accessor.md) |
| `visible` | public, inherited | [open](EditableText-class/visible-accessor.md) |
| `width` | public, inherited | [open](EditableText-class/width-accessor.md) |
| `wordWrap` | public, inherited | [open](EditableText-class/wordWrap-accessor.md) |
| `x` | public, inherited | [open](EditableText-class/x-accessor.md) |
| `y` | public, inherited | [open](EditableText-class/y-accessor.md) |
| `zIndex` | public, inherited | [open](EditableText-class/zIndex-accessor.md) |
| `addChild` | public, inherited | [open](EditableText-class/addChild-method.md) |
| `addChildAt` | public, inherited | [open](EditableText-class/addChildAt-method.md) |
| `addEventListener` | public, inherited | [open](EditableText-class/addEventListener-method.md) |
| `cacheAsTexture` | public, inherited | [open](EditableText-class/cacheAsTexture-method.md) |
| `childAdded` | public, inherited | [open](EditableText-class/childAdded-method.md) |
| `childRemoved` | public, inherited | [open](EditableText-class/childRemoved-method.md) |
| `childrenCreated` | public, inherited | [open](EditableText-class/childrenCreated-method.md) |
| `commitProperties` | public, inherited | [open](EditableText-class/commitProperties-method.md) |
| `contains` | public, inherited | [open](EditableText-class/contains-method.md) |
| `createChildren` | public, inherited | [open](EditableText-class/createChildren-method.md) |
| `dispatchEvent` | public, inherited | [open](EditableText-class/dispatchEvent-method.md) |
| `dispatchEventWith` | public, inherited | [open](EditableText-class/dispatchEventWith-method.md) |
| `getBounds` | public, inherited | [open](EditableText-class/getBounds-method.md) |
| `getChildAt` | public, inherited | [open](EditableText-class/getChildAt-method.md) |
| `getChildByName` | public, inherited | [open](EditableText-class/getChildByName-method.md) |
| `getChildIndex` | public, inherited | [open](EditableText-class/getChildIndex-method.md) |
| `getCurrentState` | protected, inherited | [open](EditableText-class/getCurrentState-method.md) |
| `getElementAt` | public, inherited | [open](EditableText-class/getElementAt-method.md) |
| `getLayoutBounds` | public, inherited | [open](EditableText-class/getLayoutBounds-method.md) |
| `getPreferredBounds` | public, inherited | [open](EditableText-class/getPreferredBounds-method.md) |
| `getSkinPartValidator` | protected, inherited | [open](EditableText-class/getSkinPartValidator-method.md) |
| `getTransformedBounds` | public, inherited | [open](EditableText-class/getTransformedBounds-method.md) |
| `getVirtualElementAt` | public, inherited | [open](EditableText-class/getVirtualElementAt-method.md) |
| `globalToLocal` | public, inherited | [open](EditableText-class/globalToLocal-method.md) |
| `hasEventListener` | public, inherited | [open](EditableText-class/hasEventListener-method.md) |
| `hitTestPoint` | public, inherited | [open](EditableText-class/hitTestPoint-method.md) |
| `invalidateDisplayList` | public, inherited | [open](EditableText-class/invalidateDisplayList-method.md) |
| `invalidateProperties` | public, inherited | [open](EditableText-class/invalidateProperties-method.md) |
| `invalidateSize` | public, inherited | [open](EditableText-class/invalidateSize-method.md) |
| `invalidateState` | public, inherited | [open](EditableText-class/invalidateState-method.md) |
| `localToGlobal` | public, inherited | [open](EditableText-class/localToGlobal-method.md) |
| `measure` | public, inherited | [open](EditableText-class/measure-method.md) |
| `notifyListener` | protected, inherited | [open](EditableText-class/notifyListener-method.md) |
| `once` | public, inherited | [open](EditableText-class/once-method.md) |
| `onSkinReady` | protected, inherited | [open](EditableText-class/onSkinReady-method.md) |
| `onSkinRemoved` | protected, inherited | [open](EditableText-class/onSkinRemoved-method.md) |
| `removeChild` | public, inherited | [open](EditableText-class/removeChild-method.md) |
| `removeChildAt` | public, inherited | [open](EditableText-class/removeChildAt-method.md) |
| `removeChildren` | public, inherited | [open](EditableText-class/removeChildren-method.md) |
| `removeEventListener` | public, inherited | [open](EditableText-class/removeEventListener-method.md) |
| `setChildIndex` | public, inherited | [open](EditableText-class/setChildIndex-method.md) |
| `setContentSize` | public, inherited | [open](EditableText-class/setContentSize-method.md) |
| `setFocus` | public | [open](EditableText-class/setFocus-method.md) |
| `setLayoutBoundsPosition` | public, inherited | [open](EditableText-class/setLayoutBoundsPosition-method.md) |
| `setLayoutBoundsSize` | public, inherited | [open](EditableText-class/setLayoutBoundsSize-method.md) |
| `setMeasuredSize` | public, inherited | [open](EditableText-class/setMeasuredSize-method.md) |
| `setSelection` | public | [open](EditableText-class/setSelection-method.md) |
| `setSkin` | protected, inherited | [open](EditableText-class/setSkin-method.md) |
| `setVirtualElementIndicesInView` | public, inherited | [open](EditableText-class/setVirtualElementIndicesInView-method.md) |
| `sortChildren` | public, inherited | [open](EditableText-class/sortChildren-method.md) |
| `swapChildren` | public, inherited | [open](EditableText-class/swapChildren-method.md) |
| `swapChildrenAt` | public, inherited | [open](EditableText-class/swapChildrenAt-method.md) |
| `updateCacheTexture` | public, inherited | [open](EditableText-class/updateCacheTexture-method.md) |
| `updateDisplayList` | public, inherited | [open](EditableText-class/updateDisplayList-method.md) |
| `validateDisplayList` | public, inherited | [open](EditableText-class/validateDisplayList-method.md) |
| `validateNow` | public, inherited | [open](EditableText-class/validateNow-method.md) |
| `validateProperties` | public, inherited | [open](EditableText-class/validateProperties-method.md) |
| `validateSize` | public, inherited | [open](EditableText-class/validateSize-method.md) |
| `willTrigger` | public, inherited | [open](EditableText-class/willTrigger-method.md) |
