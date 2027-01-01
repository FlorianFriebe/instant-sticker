# Code-Karte

<!-- Automatisch erzeugt von scripts/code-map.js (npm run codemap). Nicht von Hand ändern. -->

Jede Quelldatei mit dem ersten Satz ihres Doku-Kommentars. Neue Dateien beginnen deshalb mit
einem kurzen `/** … */`, das sagt, wofür sie da sind.

## App (TypeScript)

### `src/`

- `ThemeContext.tsx` – ThemeProvider and useTheme(): the active colour palette (Hell, Dunkel or System, in the chosen colour) for all screens.
- `errorMessage.ts` – Readable text for a caught error of unknown type (native rejections carry `message`).
- `icons.ts` – Every Phosphor icon the app uses, imported one by one.
- `openWhatsAppStore.ts` – Opens WhatsApp in the Play Store app, or in the browser without Play Store.
- `theme.ts` – Instant-Sticker design tokens.
- `types.ts` – Types shared by the UI and the native bridge: media, sticker style, packs, gallery and export options.

### `src/app/`

- `appChoice.ts` – Small shared choices kept as app values (e.g.
- `driveSyncLogic.ts` – Google-Drive-Sync without React: when packs changed, and the texts under the switch.
- `editorDraft.ts` – Serializes native editor checkpoint operations and validates the stored envelope.
- `handSide.ts` – "Bedienseite": on tablets the editor panel and the pack list sit on this side (right by default, left for left-handers).
- `noticeTime.ts` – How long notices stay on screen: two times for the whole app.
- `photoAccess.ts` – "Nur ausgewählte Fotos" (Android 14+): the app then sees just those, so Sticker-Magnet misses every new screenshot.
- `soundRejection.ts` – Recognises WhatsApp refusing a pack because of a sticker sound, and the dialog offered then.
- `stickerSoundWarning.ts` – Warns once per installed WhatsApp version when sticker sounds are not supported yet.
- `updateLogic.ts` – Pure logic for the "Neue Version da" hint: reads GitHub's latest release and decides whether to offer it.
- `useAppActive.ts` – Tracks whether the app is in the foreground so previews and recordings pause when leaving the app.
- `useAppBootstrap.ts` – Start-up and app-wide native events: loads settings and data, opens media shared to the app, follows the Sticker-Magnet state and refreshes when the app come…
- `useClipboardSticker.ts` – "Aus Zwischenablage" with visible feedback: a notice while reading, the editor when something was found, otherwise a notice that says why nothing opened.
- `useDriveSync.ts` – Google-Drive-Sync for the whole app: status, connect / switch off for the settings, and the automatic sync (on start, when the app comes back, and a few seco…
- `useEditorCover.ts` – `editorId` = the open editor or null; `ready` = the pages may be shown at all (the intro is done).
- `useEditorLauncher.ts` – Which media the editor shows (null = closed) and the ways to open it.
- `useInboxClear.ts` – [reload] fetches the inbox again; hidden captures show again when removing them failed.
- `useMainTabs.ts` – The open main tab and what the app asks its pages to do (open a pack, scroll up, new pack …).
- `usePackArrival.ts` – "Zum Pack" without a hard cut: the pack page is laid out under the finished sticker first (#427).
- `usePacks.ts` – All sticker packs plus the pack actions shared by the editor and the Packs tab.
- `useStableHandlers.ts` – Returns an object with the same functions as `handlers`, but each one keeps its identity for the whole life of the component and always calls the latest vers…
- `useStickerCatch.ts` – "Sticker-Magnet": captured inbox, watcher on/off, its settings and the quick tile.
- `useUpdateCheck.ts` – Looks on GitHub for a newer release at start and when the app comes back after a few hours.
- `waSynced.ts` – Remembers which stickers each pack had when it last went to WhatsApp (app value "waSynced"), so the pack view can say "3 neue Sticker noch nicht drin" or "In…
- `waSyncedMath.ts` – Which stickers of a pack WhatsApp already has: the app remembers the sticker files of each pack when it was last sent to WhatsApp, and compares them with the…

### `src/components/AllStickers/`

- `AllStickersBar.tsx` – Dark bar while stickers are selected in "Alle Sticker": Favorit, In Pack kopieren, Fertig.
- `CopyPickSheet.tsx` – "In Pack kopieren" from "Alle Sticker": pick the pack of the same kind that gets copies.
- `DuplicateGroupCard.tsx` – A group of identical stickers with a selectable copy to keep.
- `LibraryFilters.tsx` – A horizontally scrollable, softly clipped row of sticker-library filters.
- `allStickers.ts` – All real stickers (no placeholders), newest first.
- `index.tsx` – "Alle Sticker" in the Packs tab: every sticker of every pack in one grid, with search, favourites, recently opened and GIF / picture filters; long press sele…
- `stickerMarks.ts` – Favourite and recently used stickers, kept as app values and shared by every screen that shows them.
- `useAllStickers.ts` – State of "Alle Sticker": search, filter, selection, favourites and copying into another pack.

### `src/components/`

- `BottomNav.tsx` – Floating bottom navigation pill that fluidly morphs its width to host contextual action bars.
- `CrashNoticeDialog.tsx` – After a crash, asks once on the next start whether to send the report.
- `HeaderMorph.tsx` – One orange header surface behind the main tabs, seen where no page covers it (pulling past the first or last tab); on the pages themselves HeaderShield draws…
- `HeaderShield.tsx` – Every main tab draws this surface between its list and its header buttons.
- `LoopingVideoPreview.tsx` – Video of the trimmed range, played the way the sticker will run: loop, bounce or once (holds the last frame, then starts again so it can be watched again), f…
- `NavTabLabel.tsx` – Icon and name of a tab: solid on the chosen colour inside the marker, a grey line outside.
- `PlusSquareSolid.tsx` – Solid "Erstellen" icon of the open tab: a square with a cut-out plus, whose plus is as thick as the other icons' lines.
- `SettingsRow.tsx` – One row in a settings card: icon badge, title + subtitle, control on the right.
- `UpdateDialog.tsx` – "Neue Version da": opens the APK download from GitHub; "Später" waits for the next version.
- `WhatsAppMissingDialog.tsx` – "WhatsApp nicht gefunden": the sticker is saved in the app; offer the Play Store.
- `WhatsNewDialog.tsx` – "Neu in Version …": a short bullet list, shown once after an update.
- `navMetrics.ts` – Sizes shared by the floating bottom bar's contents (tabs and contextual actions), so every capsule is equally tall.
- `useCrashLogStatus.ts` – Crash-log status, re-read whenever [active] turns true (e.g.
- `usePackBackup.ts` – "Alle Packs sichern" and "Packs wiederherstellen": restoring first reads the file into a preview (`preview`), and only `apply` changes packs and settings.
- `useWidgetTabRequests.ts` – Opens a tab or a sticker when the app is opened from a homescreen widget.
- `widgetRequest.ts` – What a home-screen widget tap asks the app to open (a tab or one sticker), parsed from the native extra.

### `src/components/CreateTab/`

- `AnimationOrderSheet.tsx` – "Animation erstellen" sheet: the picked photos as a numbered strip, reorderable, before the slideshow is built.
- `CaptureInbox.tsx` – Card with the screenshots/recordings caught by "Sticker-Magnet" (up to 2 rows).
- `EmptyState.tsx` – Centered illustration (sticker with the magnet) with title, text and one button.
- `GalleryCell.tsx` – One cell of the gallery list: fixed row height (tile + gap below), so the list cannot drop the gap between rows.
- `GalleryFilterBar.tsx` – One row like a phone gallery: the kind of media as chips that scroll sideways, and (on the main page) a fixed filter button on the right for the time range a…
- `GalleryFilterSheet.tsx` – Gallery options for media type, date range, filename and display order.
- `GalleryGridFallback.tsx` – React-side FlashList grid kept as non-Android/Jest fallback when NativeGalleryGridView is absent.
- `GalleryListEmpty.tsx` – What the gallery grid shows without tiles: grey loading tiles, the full empty state, or "nothing for this filter".
- `GalleryPickerSheet.tsx` – The app's gallery as a sheet (pack "+ Neu"), with a way out to the system picker.
- `GalleryScrollView.tsx` – Scroll view of the gallery list.
- `GalleryScrubber.tsx` – Draggable vertical scroll thumb matching the native gallery pill scrubber (auto-fades when idle).
- `GallerySelectionBar.tsx` – Content of the floating bottom bar while gallery media is picked: ×, count, main action and "⋯".
- `GalleryTile.tsx` – One rounded square in the gallery grid: steady placeholder underneath, native crossfade when decoded.
- `GalleryZoomLayer.tsx`
- `MagnetParticles.tsx` – Stream of small dots that the running Sticker-Magnet pulls into its poles, so you can see from which side it attracts.
- `MagnetSwallowText.tsx` – Text of the Sticker-Magnet pill that the magnet swallows: every letter is its own view and flies, nearest first, into the poles while `pull` runs (and back o…
- `MainHeader.tsx` – Header of the main view: new sticker (+), the big Sticker-Magnet toggle, settings.
- `NativeGalleryGrid.tsx` – Native Android gallery grid with persisted column count, RAM thumbnails, focal zoom and drag-select.
- `NewStickerSheet.tsx` – Header "+" on both tabs: one sheet for everything new.
- `NoAccessCard.tsx` – "Kein Zugriff auf Fotos": card with both ways forward and a greyed-out grid.
- `OrderThumb.tsx` – One numbered photo in the animation order strip: long press lifts it, drag sideways moves it, × removes it.
- `PartialAccessCard.tsx` – Above the gallery while Android shares only single photos: says what is missing, and how to change it.
- `StickerFangToggle.tsx` – Large pill in the header that switches "Sticker-Magnet" on and off (Variante A „Einsaugen“): switching on turns the magnet 45° so its poles face the text, it…
- `animationOrder.ts` – Pure id operations for the order of a photo animation: move, remove, drop target and the reorder actions.
- `galleryColumnsStore.ts` – In-memory cache of persisted gallery column counts so cold start and remounts use the saved grid immediately.
- `galleryDates.ts` – "Zeitraum" of the gallery: date chips, quick ranges and month choices with their date bounds.
- `galleryLayout.ts` – Gallery grid constants: filters, page size, gaps, columns and tile size.
- `galleryScrub.ts` – Math of the gallery's month bar: thumb position for a scroll offset and the other way round.
- `gallerySelection.ts` – Gallery multi-select: tap order is kept, the first one opens in the editor.
- `galleryThumbs.ts` – Which gallery thumbnails to load next for the visible part of the grid, and which source a tile shows.
- `index.tsx` – Memoised: App passes stable callbacks, so the tab redraws only when its own data changes.
- `magnetAttractMath.ts` – Pure math of the Sticker-Magnet pill animation: how far each letter is pulled into the poles and where each particle of the endless stream is.
- `mediaLabel.ts` – What TalkBack reads for a gallery or inbox tile, e.g.
- `selectionBarLogic.ts` – Pure texts and modes of the gallery selection bar, plus the typed contract between CreateTab and the bottom nav.
- `useAnimationOrder.ts` – State of the "Animation erstellen" order sheet: open/close, reorder and remove on the selection, confirm.
- `useGallery.ts` – Paged device gallery with filter, sort, permission state and manual refresh.
- `useGalleryDragSelect.ts` – Long press on a gallery tile, then drag over others without lifting the finger: every tile between the first and the current one is marked (or unmarked, when…
- `useGalleryThumbs.ts` – Small tiles for the gallery grid: Android's own thumbnails, cached as files by the native side.
- `useGalleryZoom.ts` – Gallery columns, changed with two fingers like in the system galleries: every photo glides from its place in the current grid to its place in the next, follo…
- `useLiveScroll.ts` – Scroll offset of the gallery list, read on the UI thread straight from the native scroll view.
- `useMagnetAttract.ts` – `longestLine` = letters of the longest swallowed line, so the pull timeline fits every letter.
- `useMonthBar.ts` – State of the month bar on the gallery's right edge: scroll position, list and content height.
- `usePartialAccess.ts` – `ready`: the first permission question is answered (before that there is nothing to look up).
- `useSelectionBarReport.ts` – Pushes the selection to `report` whenever its kinds or busy flag change.
- `useSlideshow.ts` – "Als Animation" in the gallery selection: photos in tap order become one animated sticker in the editor.
- `zoomMorph.ts` – Math of the gallery pinch zoom: keeps the photo under the fingers in place when the columns change.

### `src/components/CropCanvas/`

- `AreaFrames.tsx` – Dashed frames around the other moving areas of a recording (#462): a tap on one puts the crop there.
- `BorderPreview.tsx` – Live outline drawn outside a rectangular picture, matching the native frame geometry.
- `BrushLayer.tsx` – Touch layer of the "Freistellen" pen: one finger paints or draws a ring, two fingers zoom.
- `CanvasLoupe.tsx` – Shared circular loupe frame for sampling colours and magnifying the crop.
- `CropEdgeGuides.tsx` – Draws the nearby image-edge guides during a free-crop drag.
- `CropFramePreview.tsx` – Live preview of the sticker frame: corners, border and thirds grid.
- `CropHandles.tsx` – Visual corner + edge handles (touch handling lives in useCropGestures).
- `CropLoupe.tsx` – Shows the picture and its actual crop line at three times the current canvas scale.
- `CropMasks.tsx` – Dims everything of the picture that will not be in the sticker: around the crop area and the corners cut off by the rounding, so the rounding in use is easy …
- `CutoutStage.tsx` – Drawings over the photo in "Freistellen": glowing outlines of the found subjects, strokes that cut live under the finger, and "Punkte".
- `CutoutSubjectLayer.tsx` – The editor picture and, on top of the dimmed photo, the cut-out subject with its outline.
- `DraggableText.tsx` – Touch area, frame and handles of one layer (drawn by TextContent); a line is grabbed along its stroke.
- `HorizonLayer.tsx` – Interactive image-space horizon line, with endpoint and whole-line dragging.
- `LineDrawing.tsx` – Fills its (turned, mirrored) box; the drawing is a bit bigger than the box so the round ends never get cut when the box was squeezed.
- `MemeTextLayer.tsx` – All meme texts over the crop.
- `PaintLayer.tsx` – "Text → Stift" on the canvas: turns touches into new strokes (the lines themselves are layers, #307).
- `PenSizeHint.tsx` – "Größe" of the "Freistellen" pen: while the ruler moves, the pen shows in the middle of the canvas as big as it paints.
- `PipetteLayer.tsx` – Covers the canvas while the pipette is on.
- `SubjectOutline.tsx` – Preview of the sticker outline: the cut-out tinted in the outline colour and stamped around a circle, like WebpStickerEngine does on the 512 canvas.
- `SwapImage.tsx` – A picture that changes without a flash: the old one stays until the new one is loaded, then they cross over.
- `TextContent.tsx` – The drawn text, sticker, picture or line of one layer at its box (no touch handling).
- `TextMotion.tsx` – Plays "Text → Effekt" on the drawn text in the editor, like the sticker will.
- `ZoomHud.tsx` – Floating top-left badge with the crop size in pixels.
- `borderPreviewMath.ts` – Deterministic wobbly rounded-rectangle paths for the two strokes of a scribbled outline.
- `boxGlideMath.ts` – The picture glides instead of jumping when the canvas gets taller or shorter (tool sheet folded or opened): from the old picture box to the new one as a tran…
- `cropMagnetMath.ts` – Aligns the dragged free-crop edges with nearby image edges in screen coordinates.
- `cropMath.ts` – Pure crop geometry: crop box, drag modes, aspect lock, view zoom and pan limits.
- `index.tsx` – Editor canvas: the media with crop frame, handles, texts, pen and cut-out preview, plus its gestures.
- `liveStroke.ts` – The pen stroke under the finger, outside React state so only its drawing follows the finger, not the whole canvas.
- `loupeMath.ts` – Places a crop loupe away from the finger and inside the visible canvas.
- `memeTextMath.ts` – Pure math of meme text boxes (size limits, drag, pinch, rotate), matching MemeTextStyle.kt.
- `snapMath.ts` – Snapping of a moved text or sticker: its edges or middle catch on the middle and the edges of the picture and on the other elements.
- `strokeCurveMath.ts` – Shared midpoint curve geometry for the live pen and saved line preview.
- `textAnimMath.ts` – Moving text on the canvas: what a text looks like at each moment of its animation loop.
- `useBoxGlide.ts` – Lets the picture glide from its old box to the new one (tool sheet folds or opens) instead of jumping.
- `useCropGestures.ts` – Layout, viewport zoom/pan and touch handling of the crop canvas.
- `useCropLoupeGesture.ts` – Shows the crop loupe on the second touch of a handle double tap.
- `useCutoutArrival.ts` – Shared values of the cut-out layer: arrival (fade or "Punkte" with lift), "Vorher" crossfade, reduced motion.
- `useLayerGesture.ts` – Continuous layer manipulation on the UI thread; editor state is committed on release.
- `useLoupeFrame.ts` – Takes one animated source frame per loupe drag without touching the editor's still caches.
- `useSubjectLiftGate.ts` – Tracks cutout URIs across tab switches so Subject Lift only fires once when a genuinely new cutout result arrives while not peeking (never on restored drafts…
- `useTapTracker.ts` – Tells a short tap from a drag: `start` on touch down, `move` on every move, `end` returns where the tap began (container coordinates) or null.
- `useTextAnimClock.ts` – Loop position (0..1) for the effect preview of the texts.
- `useViewGlide.ts` – Glides the crop canvas view: to the crop outside the crop tab (it fills `FIT_FILL`), close to the crop for "Zoom" (#301; again when the canvas changes size, …

### `src/components/EditorScreen/`

- `CanvasWorking.tsx` – Pill in the middle of the editor picture while native code works on it (e.g.
- `EditorCanvas.tsx` – The image area of the editor: crop canvas with texts, cut-out, pen and video, plus its badges.
- `EditorExportModal.tsx` – The 512×512 preview and save flow of the editor, wired to the export state.
- `EditorHeroWrap.tsx` – Wrappers around the editor's canvas, side panel and page that follow `useEditorHeroTransition`.
- `EditorToolPanels.tsx` – The tools of the active editor tab, shown inside the ToolSheet.
- `EditorTopBar.tsx` – Home, undo/redo, the "Mein Stil" star and the orange "Fertig" button; the tab names sit in the sheet below.
- `ModeBar.tsx` – Editor tabs at the top of the sheet: equal cells with an icon over a small name.
- `ToolIcons.tsx` – Editor tool icons that Phosphor lacks: "Rundung" (CornerIcon), "Kontur" (RingIcon), "Kurven" (CurveIcon) the "Schere" switch (ScissorIcon, plain or crossed o…
- `ToolSheet.tsx` – Editor tools as a bottom sheet with a grab handle; collapses to the tab row.
- `editHistory.ts` – Undo/redo stack of serialized editor states; `index` points at the current one.
- `editorOptions.ts` – Editor tabs, their labels and order, and all ScrubRuler ranges (*_RULER) and option lists.
- `heroMath.ts` – Where the picture lies in the editor's canvas area: this part flies from and to its gallery tile.
- `index.tsx` – Memoised: App passes stable callbacks, so bringing up the pack page underneath does not redraw it.
- `toolBudget.ts` – Height budget of the editor tool tabs: which rows each tab stacks, so a test can check that every tab fills the fixed `EditorLayout.toolsHeight` exactly on t…
- `unsavedLogic.ts` – What counts as a change to the sticker: everything that ends up in it, not which tab is open.
- `useEditHistory.ts` – "Rückgängig" / "Wiederholen" for the editor: records `value` (JSON) once it settles and restores earlier ones.
- `useEditorBack.ts` – System back inside the editor: first ends text editing, then asks "Bearbeitung verlassen?" when something would be lost (the preview is a Modal and handles b…
- `useEditorCheckpoint.ts` – Saves the latest editor state periodically and flushes it as the app goes to the background.
- `useEditorHeroTransition.ts` – The editor's way in and out.
- `useEditorSettings.ts` – Everything the user edits on a sticker (crop, style, text, trim, speed), plus smart auto-crop and timeline thumbnails loaded when the media opens.
- `useEditorSource.ts` – The picture the editor works on.
- `useSavedReport.ts` – Reports after the dot matrix has cleared: laying out the pages must not disturb that motion.
- `useStickerExport.ts` – State of the 512×512 preview sheet: rendering, target pack, emoji, saving.
- `useToolSheet.ts` – State and gesture for the editor's tool sheet.
- `useUnsavedWork.ts` – Whether leaving the editor now would lose something, also after the sticker was saved once.

### `src/components/EditorScreen/color/`

- `ColorPanel.tsx` – Squares with `Radii.swatch`; the selected one gets an orange ring (`colors.selection`).
- `ColorPicker.tsx` – "Eigene" colour: hue and shade sliders, hex field and recently used colours.
- `ColorSheet.tsx` – Colour field, hex code, recent colours and "Fertig" (plus "Standardfarben" for a square).
- `GradientSlider.tsx` – Colour track with a round thumb, used by the custom colour picker.
- `colorMath.ts` – Colour helpers for the custom colour picker (pure, no React).
- `paletteMath.ts` – The user's own colour squares: parsing the stored list and changing one square (no React).
- `pipette.ts` – Pipette between a colour row and the canvas: a row starts it with what to do with the picked colour; the canvas shows the loupe while it is on and hands the …
- `usePalette.ts` – Current squares plus changing one (live while the picker moves) and going back to the defaults.
- `usePipetteSample.ts` – `sample(nx, ny)` for the canvas pipette.

### `src/components/EditorScreen/crop/`

- `BackToVideoChip.tsx` – Pill on the canvas after "Als Standbild": back to the whole video or GIF.
- `BorderKindButtons.tsx` – `value` null = outline off, no kind looks chosen; tapping the chosen kind again is handled by the caller (`tapBorderKind`).
- `CornerFillTools.tsx` – "Ecken füllen" window (#316), shown in place of the crop controls: Füllen (Aus, Verlauf, Weiterziehen, Farbe), Weichheit (0..100 %), Tiefe (0..100 % into the…
- `CornerSelection.tsx` – The all-corners and individual-corner selection shared by rounding controls.
- `CornerTools.tsx` – "Rundung": three quick buttons (Eckig, TikTok, and the own value shown as icon + %) above the ruler.
- `CropTools.tsx` – "Zuschnitt": sub-tabs (Zuschnitt, Drehen for photos, Rundung, Kontur) with the active tool's rows below; on a tablet every tool in its own card.
- `FormatTiles.tsx` – "Zuschnitt → Zuschnitt" (#299): four rows on the grid.
- `RatioCard.tsx` – Card for an own ratio on one "Verhältnis" button (#299): opens with a long press, covers the sub-tabs and the first row, Breite and Höhe −/+ (applied right a…
- `TapHintChip.tsx` – One-time hint at the top of the crop canvas (#299, HA): a tap into the picture finds the frame.
- `TurnTools.tsx` – Photo rotation, manual/automatic alignment and the treatment of empty corners.
- `borderKindMath.ts` – What a tap on an outline kind does: another kind switches on, the chosen kind again turns the outline off.
- `cornerFillMath.ts` – "Ecken füllen" (#316): default value, old saved values, names and the "found" chip text.
- `cornerPresets.ts` – "Rundung" quick buttons (Eckig, TikTok, Eigene) and which one a value belongs to.
- `cornerRoundingMath.ts` – Shared four-corner rounding calculations for the controls, style and live canvas.
- `cornerStart.ts` – "Neue Sticker starten mit": the rounding every new sticker opens with (Eckig, TikTok or the user's own), chosen in the settings and kept as an app value.
- `editorFormat.ts` – German number formatting for the editor (pure, no React).
- `gifAreaMath.ts` – Areas of a screen recording that may be the GIF (#462): which one the crop stands on, which comes next.
- `horizonMath.ts` – Math for aligning a line drawn on a photo to its nearest horizontal or vertical axis.
- `insetMath.ts` – Centered source-pixel adjustments for free and fixed-aspect crop frames.
- `orientMath.ts` – "Drehen": quarter turns, mirroring and a small tilt of the photo, and how crop boxes move with them.
- `ratioMath.ts` – Ratio buttons of "Zuschnitt → Verhältnis" (#299): own values per button, Hoch/Quer and the "Motiv" frame.
- `useCornerFill.ts` – "Ecken füllen" state (#316): the fill, its window, the detection after each crop with the chip "2 helle Ecken gefunden · Füllen", and "Ecken gefüllt · Rückgä…
- `useCornerOwn.ts` – The "Eigene" rounding (%): loaded once, follows the ruler while it moves away from Eckig/TikTok and is stored when the ruler settles.
- `useCornerRepairPreview.ts` – Debounced native corner-fill previews (#316): the filled picture while the fill is shown, and in the crop tab what the detection found (empty corners, side s…
- `useCornerRounding.ts` – Preserves independent rounding choices in the editor and old uniform styles.
- `useCropEdges.ts` – Loads edge candidates once for the current picture when free crop is opened.
- `useCropHelp.ts` – "Zuschnitt → Hilfe" (#299, #301, #314): Kanten-Magnet, Raster and Zoom, the short name pill on the canvas, and the one-time hint "Tippen = Rahmen finden".
- `useCropInset.ts` – Stores a crop and the source-pixel offset from its last manual or automatic placement.
- `useHorizon.ts` – Holds the manual horizon line and runs native automatic straightening.
- `useRatioPills.ts` – The three ratio buttons of "Zuschnitt → Verhältnis" with their own values, kept on the phone (#299).
- `useStartCorner.ts` – Puts the rounding chosen under "Neue Sticker starten mit" on a newly opened sticker.
- `useSubjectCrop.ts` – "Zuschnitt → Motiv" (#300): finds the subject (person, animal, thing) inside the current frame with the same on-device recognition as "Freistellen" and puts …
- `useTapToFrame.ts` – "Tippe aufs GIF" in the crop tab: a tap on the picture asks native code for the frame around that point and puts the crop there (still adjustable by hand).
- `useTilt.ts` – Keeps the ruler's value while the tilted copy of the photo is made.

### `src/components/EditorScreen/cutout/`

- `CutButton.tsx` – The big orange button of "Freistellen": one tap cuts out what was found.
- `CutoutPrompt.tsx` – Explains how to unlock the edge controls and cuts the subject out.
- `CutoutTabs.tsx` – Frame of "Freistellen" for photos and clips: sub-tabs "Motiv" and "Rand", on tablets two cards side by side.
- `CutoutTools.tsx` – "Freistellen" for photos: "Motiv" cuts out and changes what stays, "Rand" sets outline, smoothness, background and the scissor.
- `EdgeTools.tsx` – "Freistellen → Rand": outline around the subject, how smooth the cut edge is, the colour behind the subject (first square = transparent) and the scissor: the…
- `FrameCutoutPreviewPage.tsx` – Plays the rendered video cut-out in a preview page without opening the save flow.
- `FrameCutoutTools.tsx` – "Freistellen" for videos and GIFs, built like the photo tab: "Motiv" cuts the subject out with one button (afterwards: bring the background back, "Vorher" to…
- `PeekButton.tsx` – Lies in the sheet, never on the picture.
- `SubjectTools.tsx` – "Freistellen → Motiv": first one big button (or painting yourself), afterwards the found subjects to switch on and off, and the pen with "Behalten" and "Entf…
- `cutoutMath.ts` – Pure helpers for "Freistellen" (no React): which subject was tapped, what is kept, which strokes are new.
- `cutoutQueue.ts` – Orders the making of cut-out pictures: one at a time, only the newest wish counts, first a small quick one for the screen and, once the user pauses, the full…
- `useCutout.ts` – "Freistellen" for photos: the subjects found by the phone, which of them stay, the pen strokes on top, the edge settings, and the finished picture.
- `useCutoutEdge.ts` – "Freistellen → Rand": outline, smoothness and what lies behind the subject.
- `useCutoutPicture.ts` – `job` null = nothing is cut out.
- `useFinishCutout.ts` – "Fertig" in the editor: waits until the cut-out picture has every change in full size, then goes on.
- `useFrameCutoutPreview.ts` – "Freistellen" on a video or GIF, already in the editor: cuts out the middle frame of the trimmed clip (ML Kit, on device), so the removed background shows on…
- `useSubjectSearch.ts` – Finds the subjects of the photo once, as soon as "Freistellen" opens.

### `src/components/EditorScreen/look/`

- `LookTools.tsx` – Preset thumbnails, strength, vignette and four colour-adjustment rulers.
- `eraseMath.ts` – "Stift → Radierer" on the drawn lines (pure, tested).
- `paintMath.ts` – Pen strokes from screen touches, normalized to the picture.
- `penShapeMath.ts` – "Stift" brushes and shapes (#278 S6): marker look and the points of a circle or rectangle drawn by dragging.
- `useLookAndPaint.ts` – State of "Look", "Text → Stift" and "Freistellen" for videos: colour look, pen, per-frame cut-out (lines are layers, #307).

### `src/components/EditorScreen/myStyle/`

- `MyStyleMenu.tsx` – Star in the editor's top bar: apply, remember or adjust "Mein Stil".
- `MyStyleOverlays.tsx` – The star's menu and the "Stil anpassen" page.
- `MyStylePanel.tsx` – Tablet (M1): "Mein Stil" inside the settings card in place of the tools, with a back arrow and "Speichern".
- `livePreview.ts` – What goes onto the sticker while the draft is open.
- `myStyle.ts` – "Mein Stil": which settings a saved style carries, and applying it to a new sticker.
- `useMyStyle.ts` – "Mein Stil" (star in the editor's top bar): saves the look on the phone, applies the switched-on parts to a sticker, and backs the overview where parts and v…

### `src/components/EditorScreen/sound/`

- `HoldMic.tsx` – The microphone of "Trimmen → Ton" (#419): big in the middle of the recorder, or a small button beside the finished sound.
- `OwnSoundPlayer.tsx` – "Eigener Ton" once there is one: the dark button plays it and shows its wave and length.
- `RecordSurface.tsx` – The recorder of "Trimmen → Ton" (#419).
- `SideButton.tsx` – Round button with its word below, left and right of the microphone; the held microphone can be slid onto it.
- `SlideArrows.tsx` – Three arrows beside the held microphone that light up one after the other: it can be slid this way.
- `SoundLane.tsx` – A sound track with handles of its own: under the pictures of "Trimmen" while the chain is open, and alone under a still image.
- `SoundTab.tsx` – "Trimmen → Ton" (#419): where the sound comes from and how it sounds, in three equal columns in every state.
- `SoundWave.tsx` – Memoised: the strip redraws with every step of the white line, the bars stay.
- `StillSoundTools.tsx` – "Ton" for a still image (#346): the same two sub-tabs as "Trimmen".
- `StillTimeline.tsx` – "Ton → Zeitleiste" of a still image: like the timeline of "Trimmen", with the sound track as high as both tracks there.
- `VoiceRows.tsx` – Volume, "Gleich laut | Rauschen weg | Stimme klar" and the voice effects, in the columns of the Ton tab.
- `fadePoints.ts` – Turns "Einblenden" and "Ausblenden" of older projects into points on the volume curve (#420).
- `ownSoundLayout.ts` – Where the microphone and the round buttons beside it stand in "Trimmen → Ton" (#419).
- `recordMath.ts` – Rules of the microphone gesture (#345), the timer text and the recording's track.
- `soundClock.ts` – One clock for the editor's preview (#417): where the sticker's sound has to be while the picture shows a moment of the video, and when the sound player must …
- `soundTrackMath.ts` – Where the sound sits under the video in "Trimmen" (#344): which part of the sound plays for the trimmed range, how far it may slide, and how the waveform lin…
- `useHoldToRecord.ts` – [reach]: distance from the microphone to the trash and the lock.
- `useRecorder.ts` – "Aufnahme" (#345): answers the finger at once.
- `useSoundPlayback.ts` – [uri] is the sound to hear, or null for silence.
- `useStickerSound.ts` – State of the sticker's sound (#344): source (Aus / Original / Datei / Aufnahme), its waveform, where it sits under the video, volume and the finer settings, …

### `src/components/EditorScreen/text/`

- `ElementStrip.tsx` – Draws the editor's layers in paint order and lets users select, reorder, and open them.
- `FontRows.tsx` – "Schrift" and "Stil" rows of the text look (font, B I U S AA), shared by Text and Mein Stil.
- `LayerCard.tsx` – Layer card (long press on a text, sticker or line chip): takes the place of the tools, in the same fixed height, with every setting of the layer in a strict …
- `LayerCards.tsx` – Tablet upright, "Text" tab (W1): the strip of everything on the sticker on top, below it the open part (Text, Stift or Sticker) as a big card and the other t…
- `LayerMinis.tsx` – Small cards of Text / Stift / Sticker on the tablet (W1): a few live settings each, so the part that is not open can still be used.
- `LayerPanel.tsx` – Wires the "Text" tab (Text / Stift / Sticker and the element strip) to the editor state.
- `LayerTools.tsx` – "Text" tab: the strip of everything on the sticker (with "+"), then the tools of Text, Stift or Sticker (one fixed height for all three).
- `PenTools.tsx` – Rows: "Dicke" (pen, or the eraser while it is on, shown as a ring), "Farbe" (greyed while erasing; a tap on a colour draws again) and "Radierer": Strich (who…
- `PictureGrid.tsx` – Square tiles (picture shown whole); the grid fills the rest of the fixed tab height and scrolls inside it.
- `RemovedChip.tsx` – Tapping it puts the layer back at its place in the order; it goes away on its own after a few seconds.
- `StickerBar.tsx` – Hairline on top, then one row that never wraps.
- `StickerSearch.tsx` – Search every emoji by German words ("katze", "herz rot") or browse the categories; a tap puts it on the sticker as a movable layer.
- `StickerSources.tsx` – Emojis as before; "Galerie" and "Meine Sticker" place pictures the same way.
- `TextEditBar.tsx` – Typing bar that sits right above the keyboard: the text (Enter = line break), "Fertig", and quick font and colour for the text being typed.
- `TextGrid.tsx` – "Text" in the big tablet card (R1/F2): four rows with nothing folded away.
- `TextTools.tsx` – "Text → Text": every setting of the selected text on one page, row by row (Schrift, Stil, Farbe, Effekt).
- `elementList.ts` – The element strip above Text / Stift / Sticker: which texts, emoji stickers, pictures and drawn lines are on the sticker, in their drawing order (left = back).
- `elementTransformMath.ts` – Computes precise layer alignment and rotation in crop-relative coordinates.
- `emojiSearch.ts` – Emoji search for "Sticker": all emojis with German names and words, groups and the search itself.
- `gridRows.ts` – Splits a list into rows for the emoji and picture grids, which scroll up and down inside the fixed tab height.
- `layerCardMath.ts` – Pure helpers of the layer card: its 6-column grid and the align buttons that cycle on each tap.
- `layerCycle.ts` – Order and names of Text / Stift / Sticker: tapping the open "Text" tab again moves on to the next one, and the tab shows the current one's icon and word with…
- `layerOrder.ts` – Element menu: pure helpers to move a layer forward/back and to copy it.
- `lineMath.ts` – Drawn lines as normal layers (#307, #310): a pen stroke becomes a layer whose box is the line's hull on the crop; its points are kept relative to that box, s…
- `pictureSources.ts` – Pictures that can go on a sticker like an emoji: the list of the user's own stickers (no React).
- `useLineLayers.ts` – "Stift" on line layers (#307): new lines, the eraser, "Letzte weg" and "Alles löschen".
- `useMemeTextLayouts.ts` – Native rendering (picture, text size and line breaks) of every meme text, so the editor shows exactly what the export draws.
- `useMemeTexts.ts` – The sticker's meme texts: a list where each text has its own look and box.
- `useMissingEmojis.ts` – Empty until the answer is there (usually a few milliseconds), then the emojis to hide.
- `usePictureSources.ts` – Pictures of `source` (null = nothing to load yet).
- `useRecentEmojis.ts` – Reads the list again whenever `refresh` changes (e.g.

### `src/components/EditorScreen/trim/`

- `ClipCard.tsx` – What the tracks of "Trimmen" are drawn from: the orange card of the part that is kept, its white handles (one pair through both rows while picture and sound …
- `CurveLines.tsx` – What the curve view draws (#420): pictures of the trimmed range, guide lines, both curves and their points.
- `CurveRow.tsx` – The row under the curves (#420): ruler and trash for the selected point, or the ruler for the whole clip.
- `CurveView.tsx` – "Kurven" (#420): the timeline zoomed to the trimmed range, with the tempo as a white line on the pictures and the volume as a dark line on the sound.
- `FineRows.tsx` – "Feinschnitt" (#460): one handle set frame by frame, on the same screen.
- `FlowRows.tsx` – "Ablauf" (#460): direction, how many runs of a GIF and "Endlos", in place of the two button rows.
- `RunMarks.tsx` – "1 Durchlauf" on the timeline: a dashed line at every run's edge and its number; a tap takes that run.
- `SeamCheck.tsx` – "Naht prüfen" (#418): the last and the first picture of the sticker side by side, each moved by exactly one frame with ‹ ›, so the loop closes without a jump.
- `SmoothnessGauge.tsx` – Only shows, nothing to tap; as wide as one of three columns.
- `StripFrames.tsx` – The strip of "Trimmen" as drawn: pale pictures and wave of the whole recording, over them the card that is kept.
- `Timeline.tsx` – "Zeitleiste" of "Trimmen" (#460): the tracks and two rows of buttons under them.
- `TimelineRows.tsx` – The button rows under the timeline (#418, #460) in three equal columns: Feinschnitt, Alles zeigen and Ablauf; below them Standbild, Kurven and the smoothness…
- `TimelineTracks.tsx` – The timeline of "Trimmen" (#418, #460): play and speaker on the left, picture and sound track in one card with common handles, or each with its own while the…
- `TrimBadge.tsx` – Small pill on the canvas showing the trimmed range or the current frame.
- `TrimStrip.tsx` – The pictures of "Trimmen" with the white handles of the clip and, while the chain is closed, the sound in the same card.
- `TrimTools.tsx` – "Trimmen" (#418, #460): the sub-tabs "Zeitleiste" and "Ton"; on tablets both stand one below the other as cards.
- `autoLoopSetting.ts` – Saved switch "Start und Ende erkennen" (on by default) for the trim tab and Einstellungen.
- `curveMath.ts` – Tempo and volume that change over the clip ("Kurven", #420): the value at a moment, and when each moment plays in the sticker.
- `curveTouch.ts` – Points of the curve view under the finger (#420): where a value sits on its track, which point is hit, and how points are set, moved and switched between "Ku…
- `frameEditMath.ts` – "Trimmen → Frames": pure helpers for taking frames out and showing them longer (by start time).
- `loopRuns.ts` – The runs of a looping GIF on the timeline ("1 Durchlauf"): where each one lies and which are chosen.
- `playbackMath.ts` – "Vorwärts | Rückwärts | Hin & her" and "Endlos" as the timeline shows them, and the saved values behind them (`playback` and `reverse`).
- `rowStyles.ts` – Columns of the button rows under the timeline: three equal ones, whatever stands in them.
- `smoothMath.ts` – How smooth an animated sticker will play (pure, no React).
- `trackTouch.ts` – Where the finger is on a track, measured from where it touched down.
- `trimMath.ts` – Pure helpers for the "Trimmen" filmstrip (no React).
- `useAutoLoop.ts` – "Start und Ende erkennen": when a screen recording or a GIF opens and the crop has been found, look for one clean loop of the GIF in it and preset the trim h…
- `useBackGestureGuard.ts` – Keeps Android's edge back gesture (left and right) away from a control near the screen edge, such as the trim strip: attach `ref` and `onLayout` to its view.
- `useCurves.ts` – Both curves of the timeline (#420) behind one door: their points, the selected one, and what the ruler sets.
- `useFrameEdits.ts` – State of removed frames, per-frame duration, and compatibility with older projects.
- `useGifTrimFrame.ts` – Tracks a looping GIF's source time and decodes the still chosen in the trim strip.

### `src/components/EditorScreen/wide/`

- `CardPager.tsx` – Circular tablet card pages with finger-tracked swipes and accessible page dots.
- `SheetActions.tsx` – Tablet upright: undo / redo at the bottom left and "Fertig" at the bottom right of the wide sheet, where the thumbs hold the device (mirrored for left-handers).
- `SidePanel.tsx` – Editor on a tablet across: one side panel with everything on the control side (right, or left for left-handers): tab rail at the outer edge, settings column …
- `SideRail.tsx` – Tab rail of the tablet side panel, at the outer screen edge under the thumb: back, home, "Mein Stil", the editor tabs (icon over name), and undo / redo at th…
- `editorFrame.ts` – Which editor layout fits the window: phone sheet, tablet side panel (across) or wide sheet (upright).
- `useWideEditor.ts` – State of the tablet editor: which layout fits the window, the control side and the folded side panel (folds itself while a text is typed).

### `src/components/ErrorBoundary/`

- `ErrorFallback.tsx` – Full screen shown by ErrorBoundary instead of a blank app.
- `index.tsx` – Catches render errors anywhere below it, logs them to the local crash log and shows a friendly screen instead of a blank one.

### `src/components/FangRules/`

- `AppSearchSheet.tsx` – "Andere App suchen": search the installed apps by name and tick the ones Sticker-Magnet should catch.
- `appPickerMath.ts` – "Nur bestimmte Apps": suggestions and the search in installed apps.
- `fangRules.ts` – Sticker-Magnet rules, read by CaptureRules.kt from app value `fangRules`.
- `index.tsx` – Sticker-Magnet rules in the settings card: "Express-Magnet" and "Nur bestimmte Apps".
- `useFangRules.ts` – Sticker-Magnet rules and the apps seen in screenshots, reloaded whenever settings open.

### `src/components/MyStyle/`

- `MyStyleEditor.tsx` – The control under an opened "Mein Stil" row: one per style part, built from the editor's own pieces.
- `MyStylePage.tsx` – "Stil anpassen": every setting a style can carry, with its value and a switch.
- `MyStyleRow.tsx` – One setting in the "Mein Stil" overview: name, value, switch; tap opens its control.
- `MyStyleRows.tsx` – The rows of "Mein Stil" (every part with its value, switch and editor) and the draft behind them; shared by the full page (phone, settings) and the panel in …
- `StylePreview.tsx` – Sample sticker on top of "Mein Stil": format, corners, outline and text look as "Anwenden" would set them, with the look as a filter.
- `stylePreviewMath.ts` – Sample sticker on the "Mein Stil" page: its size per format and which values it shows.
- `useSavedMyStyle.ts` – Reloads whenever [visible] turns true (the settings open), so edits from the editor show up.

### `src/components/NavDrop/`

- `index.tsx` – Smooth drop behind the open tab of the bottom nav with the dark labels inside it; drawn by Android (NavDropView.kt), nothing elsewhere.
- `navDropMath.ts` – Pure maths of the bottom nav's drop: where it is between the tabs and when it is felt.
- `useNavDrop.ts` – Moves the bottom nav's drop: one position for tap, drag and page swipe, plus its haptics.

### `src/components/Onboarding/`

- `CatchArt.tsx` – Onboarding 3: notification for a new screenshot plus the two quick-settings tiles.
- `GalleryArt.tsx` – Onboarding 2: a card asking for access to photos and videos.
- `PhoneShot.tsx` – Stylised dark app screenshot with an orange subject, filling its parent.
- `WelcomeArt.tsx` – Onboarding 1: a screenshot turns into a sticker.
- `index.tsx` – Three intro screens shown once on first start.
- `useOnboardingActions.ts` – Native steps behind the onboarding buttons; errors become short alerts.

### `src/components/PackReceive/`

- `index.tsx` – "Pack empfangen": preview of a received pack file with "Pack übernehmen".
- `useIncomingPack.ts` – Listens for received pack files and imports or discards them.

### `src/components/PacksTab/`

- `CopyToPackSheet.tsx` – "Kopieren": pick the pack that gets the stickers, or a new one; "Verschieben" takes them out of this pack (into a new pack that splits it).
- `CreatePackSheet.tsx` – Bottom sheet for a new pack: name + static/animated type.
- `DraggableSticker.tsx` – Starts a global drag from a held sticker in the full-screen viewer.
- `EditStickerSheet.tsx` – "Bearbeiten": emoji tags for WhatsApp search and "Als Pack-Symbol".
- `EmptyPacks.tsx` – Shown when there are no packs yet.
- `GrowFromCard.tsx` – The whole page, scaled down to the card's width, grows from the card to full size.
- `MoveTray.tsx` – "Auf ein Pack ziehen" (D2): after "Sortieren" this dark tray takes the action bar's place (same width and shape); "Fertig" brings the action bar back.
- `MoveTraySlot.tsx` – One target slot ("+ Neu" or a pack mosaic) in the dark MoveTray with magnetic hover feedback.
- `PackCard.tsx` – One pack: preview, name, kind and WhatsApp state, fill bar, refresh and ⋮; dashed edge while not in WhatsApp.
- `PackDeleteDialog.tsx` – "Pack löschen?" in the app's own dialog style (system alerts got lost after the pack menu closed).
- `PackDetailHero.tsx` – Compact pack card on top of the pack view: cover, name and count in one row, then the one big WhatsApp button.
- `PackDetailOverlays.tsx` – Full-screen view and the sheets of the pack detail view (share, copy, edit).
- `PackDetailView.tsx` – One pack: sticker grid, selection, WhatsApp update, share and the actions on stickers.
- `PackDisplaySheet.tsx` – Shared entry point to pack filters, sticker search, sorting and the layout switch.
- `PackEditView.tsx` – "Pack bearbeiten": rename the pack, see its type and status, delete it.
- `PackFilterBar.tsx` – Scrollable pack filters with the same fixed options button as the gallery.
- `PackInfoColumn.tsx` – Tablet (P2): the open pack like an album.
- `PackListView.tsx` – List of all packs with header, search, multi-select and the "+" button.
- `PackMenuSheet.tsx` – Long press or ⋮ on a pack card: select several, rename, share, split, update in WhatsApp, delete.
- `PackMoveLayer.tsx` – The open pack's move layer: the dark "Auf ein Pack ziehen" tray (in the action bar's place) and the lifted sticker(s).
- `PackSelectionBar.tsx` – Dark bar while several packs are selected: Teilen, Sichern, Zusammenführen, Löschen.
- `PackSortSheet.tsx` – Sheet behind the sort button of the pack list: last edited first, as created, or by name.
- `PackViews.tsx` – "Pack-Liste" and "Alle Sticker" side by side: the switch slides from one to the other, they never overlap.
- `StatusPill.tsx` – Small WhatsApp status pill: green when the pack is in WhatsApp, neutral otherwise.
- `StickerActionBar.tsx` – Dark bar with the sticker actions (action mode and full-screen view): Teilen, Kopieren, Bearbeiten (Editor), Löschen.
- `StickerDragGap.tsx` – Leaves a dashed placeholder in the grid and glides the sticker back when a drag ends.
- `StickerGrid.tsx` – Grid of the pack's stickers (4 across on phones, pinch for 3 to 6); tap opens the large view, in the action mode it selects.
- `StickerSearchSheet.tsx` – Search over all packs by emoji word (e.g.
- `StickerSoundPlayer.tsx` – Foreground playback with elapsed time for the selected sticker in the full-screen viewer.
- `StickerViewer.tsx` – Full-screen view after a short tap: grows out of the tapped tile, swipe sideways between the stickers, pull down (or back) to close, actions at the bottom.
- `TrashPage.tsx` – "Mülleimer": full page with every deleted pack and sticker of the last 30 days.
- `TrashRow.tsx` – "Mülleimer (3)" under the pack overview; only there while something is in the trash.
- `TrashTile.tsx` – Same build as a tall PackCard: 3 × 3 pictures (in grey), name, one line below.
- `UndoBar.tsx` – "Sticker gelöscht · Rückgängig" inside the bottom bar, which morphs into it for a moment (#425).
- `arrivalScrollMath.ts` – How far a pack page has to be scrolled so that the tile of a new sticker is in view.
- `emojiTags.ts` – Emoji tags offered in "Bearbeiten"; WhatsApp search uses 1–3 per sticker.
- `format.ts` – Sticker file size in whole KB, never below 1.
- `index.tsx` – Memoised: App passes stable callbacks, so the tab redraws only when its own data changes.
- `packFilter.ts` – "Packs" filter row: which packs show (all, animated, still) and list or grid (pure, tested).
- `packGridMath.ts` – Size of the sticker tiles when a whole pack (30 places) should fit without scrolling.
- `packMoveMath.ts` – "Auf ein Pack ziehen" (pure, tested): which packs can take the stickers, how many rows the dark tray shows, its pages, and which tile or tray target lies und…
- `packSelection.ts` – Pure helpers for selecting several packs and for the list's card positions.
- `packSort.ts` – Order of the pack list: last edited first (default), as created, or by name.
- `reorderMath.ts` – Dragging stickers inside the open pack (pure, tested): the order while the finger moves, and which place in the grid lies under it.
- `sharedStyles.ts` – Layout shared by the pack list, pack detail and edit views.
- `stickerSearch.ts` – Search over all stickers of all packs by their emojis and words.
- `stickerSpoken.ts` – What TalkBack says and offers for a sticker in a pack: its place, emojis and the two moves in the order.
- `stickerUri.ts` – Sticker image URIs: still first frame (for calm lists/paused packs) vs live animated file.
- `trashLabels.ts` – "Mülleimer": title and subtitle of one row (pure, tested).
- `useArrivalScroll.ts` – Scrolls the pack page to the new sticker's tile while the page is still hidden under the save flow.
- `useMoveStickers.ts` – Moves stickers of the open pack into another pack or a new one ("Auf ein Pack ziehen").
- `usePackDragSelect.ts` – Long press on a pack card starts selecting it; dragging on over other cards without lifting the finger selects every pack between the first and the current o…
- `usePackGridFit.ts` – Tablets and wide windows: measures the free space below the pack header so all 30 places of a pack fit as large as possible without scrolling.
- `usePackLayout.ts` – List or grid in "Packs", kept in the app (default: grid on tablets, list on phones).
- `usePackMove.ts` – Moving stickers in the open pack: dragging to a new place, and "Auf ein Pack ziehen" (targets, tray rows, the drag).
- `usePackPinch.ts` – Phone pack grid: pinch to show fewer, bigger or more, smaller stickers (3 to 6 across).
- `usePackPlayAnimated.ts` – Play or pause animated stickers inside open packs, remembered in the app (starts playing).
- `usePackScrubber.ts` – Measured scrolling range and live position for pack list and sticker grid scrubbers.
- `usePackSelection.ts` – Several packs at once (long press on a card, or "Auswählen" in the pack menu): Teilen, Sichern, Zusammenführen and Löschen.
- `usePackSort.ts` – Chosen order of the pack list, kept in the app (default: last edited first).
- `usePacksTab.ts` – All state and actions of the Packs tab (list view + pack detail view).
- `usePendingDelete.ts` – Deletes stickers with a delay so the user can undo.
- `useStickerActions.ts` – Actions on selected stickers of a pack: copy, move, delete, emojis, tray icon, adjust.
- `useStickerDrag.ts` – Long press on a sticker of the open pack and drag it (with the other selected ones): over the grid the others glide aside and it lands where it is released (…
- `useStickerDragOut.ts` – Connects a held sticker's native view to the Android drag session.
- `useStickerDragSelect.ts` – Long press on a sticker tile, then swipe over other stickers without lifting the finger: every sticker between the first and the current one is selected (or …
- `useTrash.ts` – [packs] changing (something was deleted, or the sync brought it back) reloads the trash.

### `src/components/PreviewExportModal/`

- `ChoosePanel.tsx` – "Wohin damit?": filter, packs, emoji tag and the big save button.
- `CreatingPanel.tsx` – Lower part of the card while the sticker is made: percent and "Abbrechen", only when it takes longer.
- `DiscardDialog.tsx` – "Sticker verwerfen?" (or the editor's "Bearbeitung verlassen?") before leaving with the arrow or the home button.
- `DotMatrix.tsx` – Dot matrix behind the sticker while it is being made; drawn by Android (DotWaveView.kt), nothing elsewhere.
- `EmojiPicker.tsx` – Emoji tag that WhatsApp uses for sticker search; suggestions from the text come first.
- `FlowButton.tsx` – Big button at the bottom of the save card ("In … speichern", "Ersetzen").
- `FlowCard.tsx` – White card of the save flow with exactly two heights; it slides, its content cross-fades.
- `FlowNotice.tsx` – Dark pill just above the card: a full pack with "Ersetzen", or that WhatsApp said no.
- `FlowSticker.tsx` – The sticker of the save flow: one element that glides from its small place to its large one.
- `OriginalPill.tsx` – "Original löschen" under the finished sticker; afterwards it says that it is gone.
- `PackCard.tsx` – Pack in "Wohin damit?": four large still pictures fill the card, name and count below.
- `PackFilterRow.tsx` – Top row of "Wohin damit?": filter chips, or in their place the search or the name of a new pack.
- `PackLine.tsx` – The pack the sticker goes into: picture, name, "7 von 30" and, once saved, a filling bar.
- `PackStrip.tsx` – Packs side by side to swipe through; one orange frame glides to the chosen pack.
- `PreviewHeader.tsx` – Preview navigation and contrast under Android's light status bar icons.
- `PreviewStage.tsx` – Large sticker preview that grows into the free space (freestanding preview of a cutout).
- `ReplacePanel.tsx` – "Sticker ersetzen": all stickers of the full pack as stills; the chosen one makes room.
- `SaveFlow.tsx` – The one screen of the save flow: sticker, dot matrix and the card with its steps.
- `SavedPanel.tsx` – Lower part of the card once the sticker is saved: the pack goes to WhatsApp, then Home, Zum Pack, WhatsApp.
- `StickerFrames.tsx` – Sticker frames stacked on top of each other; only the active one is opaque.
- `StickerStage.tsx` – Square with the finished sticker that tilts under the finger and catches the light.
- `TooLargeOverlay.tsx` – Dims the save flow and shows "Zu groß für WhatsApp" on top.
- `TooLargeSheet.tsx` – "Zu groß für WhatsApp": size bar against the 500 KB limit and a one-tap fix.
- `index.tsx` – "Fertig" in the editor: choose a pack, watch the sticker being made, pass it on, all on one screen (#426).
- `packFilter.ts` – Which packs "Wohin damit?" shows and in which order: "Mit Platz", "Zuletzt", "Alle" or a search.
- `packLimits.ts` – Pack limits when saving: is a pack full, and the name for the next pack.
- `previewStageMath.ts` – Fits the square preview into the measured area.
- `saveFlowLayout.ts` – Places sticker and card of the save flow on any screen; the card only has two heights (#426).
- `targetPack.ts` – The pack to suggest, always one with enough room; undefined when a new one is needed.
- `tooLargeMath.ts` – WhatsApp limit for animated stickers (KB).
- `useExportProgress.ts` – Latest "onExportProgress" event; null before the first one.
- `useFlowArea.ts` – Size of the save flow's window, unmoved by the keyboard, and the layout that follows from it.
- `useFlowExit.ts` – `reveal` and `onGone` are the usual way out ("Zum Pack"); `start` takes another one ("Startseite").
- `useFrameLoop.ts` – Index of the frame to show while `visible`, advancing every frameDurationMs (min 33 ms) or each GIF frame's own duration.
- `useSaveFlow.ts` – Steps of the save flow and when each one shows (#426).
- `useWhatsAppStep.ts` – [activate] opens WhatsApp's dialog and resolves true once WhatsApp confirms.

### `src/components/RestorePreview/`

- `index.tsx` – "Packs wiederherstellen" preview: what the backup holds and, per pack, add / replace / leave out before anything changes.
- `restoreLogic.ts` – "Packs wiederherstellen" preview: choices per pack, the note under each pack and the result message.

### `src/components/Settings/`

- `AboutSection.tsx` – Settings section "ÜBER DIE APP": installed version, the news again and "Nach Update suchen".
- `CatchSection.tsx` – "Sticker-Magnet" page under the big on/off card: open right away, the catch rules and the quick tile.
- `ColorWayPicker.tsx` – "Farbe" in the settings: one square per app colour, the chosen one has a ring and a check mark.
- `CornerStartRow.tsx` – Settings row "Neue Sticker starten mit": the rounding a new sticker opens with (Eckig, TikTok, Eigene).
- `DesignSection.tsx` – Settings section "DESIGN": light/dark/system, the app's colour and the vibration switch.
- `DrivePage.tsx` – "Google Drive" page (S1): a status card (state, last sync, packs, "Jetzt abgleichen" / "Konto"), then how it syncs.
- `EditorSection.tsx` – Settings page "Editor": the rounding new stickers start with, start/end detection and the tablet control side.
- `ExportQualityRow.tsx` – Shows the four export priorities on the Editor settings page.
- `HelpSection.tsx` – Settings section "HILFE": replay the intro, the guide in the wiki, the crash report and privacy.
- `MagnetCard.tsx` – Big card at the top of the "Sticker-Magnet" page: on/off with one tap, orange while it listens.
- `PacksSection.tsx` – Settings pages "Sichern und Wiederherstellen" (creator name, backup, restore) and "Speicherplatz" (used, empty the cache).
- `PublisherNameRow.tsx` – "Dein Name": text field for the creator name WhatsApp shows under every pack.
- `QuickTiles.tsx` – Four quick tiles at the top of the settings, like Android's quick settings: Sticker-Magnet, Aussehen (System → Hell → Dunkel), Vibration and Google-Drive-Sync.
- `SettingsHome.tsx` – Non-scrolling settings overview: quick tiles, grouped navigation cards and explicit pages in very short windows.
- `SettingsSection.tsx` – Building blocks of the settings screen: a labelled card section, the divider between rows and the animated on/off switch.
- `ShortcutTips.tsx` – Manufacturer-specific shortcuts for opening the app or starting the Sticker-Magnet.
- `WidgetsSection.tsx` – Settings section "Widgets": every widget on the home screen with its own colour; a tap opens its page.
- `exportQuality.ts` – Shared export quality choice stored with the app's editor settings.
- `index.tsx` – "Einstellungen" (E1): non-scrolling adaptive overview and separately scrollable detail pages.
- `settingsLogic.ts` – Pure helpers for "Einstellungen": the creator name WhatsApp shows ("Dein Name") and byte sizes ("Speicherplatz").
- `settingsSummary.ts` – Screen-reader summaries, appearance cycling and the adaptive settings overview layout.
- `usePlacedWidgets.ts` – The widgets on the home screen for the settings; read again when the app comes back or its colour changes.
- `usePublisherName.ts` – Reloads when the settings open; [save] stores the cleaned-up name (empty = back to "Instant Sticker").
- `useStorageUsage.ts` – "Speicherplatz": measures packs and cache when the settings open and empties the cache on request.

### `src/components/share/`

- `ShareDestinations.tsx` – "Wohin" row: WhatsApp, Telegram, Galerie, Andere.
- `ShareSheet.tsx` – The one share sheet for a sticker, a selection and a whole pack (docs/Design-Regeln.md): preview, "Wohin" (the app), "Als" (only the ways that app takes), on…
- `ShareSheetModal.tsx` – The share sheet in a modal with a dimmed backdrop; back and backdrop tap close it.
- `index.ts` – The one share sheet for a sticker, a selection and a whole pack.
- `shareLogic.ts` – Pure rules for "Teilen": which files a choice shares, the sheet title and the ways a pack goes to each app.
- `useShareSheet.ts` – State and native calls of the one share sheet (sticker, selection, pack).

### `src/components/ui/`

- `BottomSheet.tsx` – Docked sheet at the bottom of a screen (share, pack menu, save flow …).
- `Button.tsx` – Pill button: orange primary, neutral secondary, red danger, or plain text.
- `Card.tsx` – Rounded surface for grouped content (packs, settings sections, captures).
- `ChainButton.tsx` – Chain for the width/height ratio of a text or sticker layer: closed = orange with a white chain, open = white with a broken orange chain.
- `Chip.tsx` – Filter or option chip; selected chips are anthracite (light) / white (dark).
- `Confetti.tsx` – Small confetti burst from the centre of its parent (E5).
- `ConfirmDialog.tsx` – App-style question dialog (centred card, round icon, title, text, orange and grey button); replaces system alerts.
- `DialogCard.tsx` – The one frame of every dialog (ConfirmDialog, DialogHost): the backdrop fades in while the card grows from `Motion.dialogFromScale` (`quickGlide()`); closing…
- `DialogHost.tsx` – One host for every app dialog: the card with a round icon, title, text and the app's buttons.
- `EditorButton.tsx` – Grey rounded button of `Control.height`; selected = `controlOn` (anthracite in light, white in dark).
- `FilterBarEnd.tsx` – Fixed filter action with a themed fade over chips that slide underneath.
- `GlassButton.tsx` – Round icon button: translucent ("glass") on media and pages, a solid white circle on the orange header.
- `HeaderPlusIcon.tsx` – Plus of the header buttons: two bars with round ends, a little heavier than the line icons so it holds up beside the solid gear.
- `LookLayer.tsx` – Applies the sticker colour and edge effects to the picture layer in the editor.
- `PageModal.tsx` – The one way a full page opens over the app: it glides in from the right on the app's curve and leaves the same way, a little quicker (Android's own Modal sli…
- `RollingNumber.tsx` – A number that rolls up to its new value like an odometer (E3 counter).
- `ScrubField.tsx` – A precise editor value that can be scrubbed, typed, or changed through accessibility actions.
- `ScrubRuler.tsx` – The control for every numeric value (Rundung, Kontur, Textkontur, Tempo, Pinsel): the value in large type and a scale that slides under a fixed orange needle.
- `SectionLabel.tsx` – The one small heading above a group (settings card, part of a sheet): normal spelling, never capitals.
- `SegmentedTabs.tsx` – Equal-width segments with centred labels (editor tabs, format and preset pickers).
- `SheetModal.tsx` – Modal for a `BottomSheet`: dimmed backdrop, drawn edge to edge under the status and navigation bar, with its own safe-area and gesture roots.
- `SideHandle.tsx` – Handle of a tablet side panel (editor tools, pack list).
- `Skeleton.tsx` – Loading placeholders: grey tiles that breathe slowly until the real content is there, so screens keep their shape instead of showing an empty area or a spinner.
- `StickerFangIcon.tsx` – Same shape as the Android drawables ic_magnet and ic_magnet_outline (source: assets/brand/symbols).
- `StickerTile.tsx` – A sticker as a square tile (pack detail, pack edit, received pack).
- `Text.tsx` – Text and TextInput with a capped font scale: large system fonts make text bigger, but never past `MAX_FONT_SCALE`, so layouts keep their shape.
- `TextField.tsx` – The one text field for names and searches: 52 high, orange frame while typing, optional counter "4 / 32".
- `Toast.tsx` – Floating status pill above the bottom bar with accent icon badge (confirmations, refresh feedback, short notices).
- `ToolCard.tsx` – Tablet editor cards: every part of a tool tab (Zuschnitt, Drehen, Rundung …) in its own grey card with an orange icon, name and current value, two cards per …
- `ToolRow.tsx` – Label column of `Control.labelWidth`, then the controls with `Control.gap` between them.
- `appDialog.ts` – App-wide dialogs in the app's own design, called like Alert.alert (shown by DialogHost).
- `contentColumn.ts` – A page column (settings, success, onboarding): full width on phones, centred at most 640 dp on tablets.
- `controlSize.tsx` – Size of the editor controls: `Control` on phones, the bigger `WideControl` on tablets.
- `index.ts` – Shared building blocks of the redesign.
- `narrow.ts` – Labels that must fit: one step smaller in very narrow windows, and no more system font growth than there is room for.
- `rulerMath.ts` – Pure maths of `ScrubRuler` (scale moving under a fixed needle).
- `sheetMath.ts` – Pure gesture maths of `BottomSheet`, usable on the UI thread and in tests.
- `sideHandleMath.ts` – What letting go of the side-panel handle does: move the panel across, fold it in or out, or nothing.

### `src/emoji/`

- `emojiKeywords.ts` – Words (German, common English and chat slang) for the emojis WhatsApp uses as sticker tags.

### `src/look/`

- `lookMath.ts` – "Look": filter presets and sliders as colour steps, the same that LookColors.kt applies.

### `src/motion/`

- `AnimatedCount.tsx` – Direction-aware rolling label for live counters (e.g.
- `IconSwap.tsx` – Animated icon transition whenever an icon swaps in place (e.g.
- `PressableScale.tsx` – Pressable that sinks in slightly while held and glides back on release, without bouncing.
- `SelectionCheck.tsx` – Animated selection checkmark that spins/pops cleanly between an open ring and filled check.
- `SlidingPill.tsx` – Draws `useSlidingIndicator`'s pill as two half-circle ends and a stretched middle.
- `TabContent.tsx` – Content of the active tab; slides in from the side the user moved towards.
- `TabPager.tsx` – Main tabs side by side: switching slides the whole visible screen (header included) to the side and the next one follows right behind it.
- `afterPaint.ts` – Mounting a full page takes longer than a frame.
- `glide.ts` – Moves a shared value to `to` on the app's base curve (`Motion.glide`): quick start, smooth ease-out, no overshoot.
- `haptics.ts` – haptic(): semantic vibration (tick, snap, success …) that respects the "Vibration" setting.
- `index.ts` – Motion and haptics building blocks; import them from here.
- `listMotion.ts` – List animations: items gliding to new places, popping in and shrinking out.
- `measure.ts` – Measures a view's place on screen (for morphs), with a timeout.
- `morphMath.ts` – Geometry of a page or picture that grows out of its tile or card and shrinks back into it.
- `rubberBand.ts` – Clamp `value` to [min, max] with resistance past the edges: the further the finger goes, the less the element follows (iOS-style rubber band).
- `useDragToSelect.ts` – Horizontal drag across a tab row: the indicator follows the finger, is squeezed against the row edge (never leaves it) and resists past the first/last item (…
- `useHapticsSetting.ts` – "Vibration" switch state for Einstellungen; persists natively.
- `useModalPresence.ts` – An animation may finish on the UI runtime before its callback reaches React.
- `useSlidingIndicator.ts` – One indicator (pill, thumb or underline) that glides between items instead of jumping.
- `useTabDirection.ts` – Which way the user moved between tabs: 1 = to a tab further right, -1 = left, 0 = not moved yet.

### `src/native/bridge/`

- `mediaBridge.ts` – Media in and out: shared/gallery media, smart crop, cut-out, previews, capture inbox, sticker export.
- `nativeModule.ts` – The raw native module `WaStickerModule` and its method signatures (see WaStickerModule.kt).
- `nativeStyle.ts` – Converts editor settings into the flat keys WaStickerModule.kt reads.
- `packsBridge.ts` – Sticker packs: create/edit/delete, WhatsApp, sharing, received packs.
- `settingsBridge.ts` – Saved settings and system hooks: appearance, vibration, onboarding, Sticker-Magnet, quick tile, widgets.
- `soundBridge.ts` – Sticker sounds (#343): look at a source's sound, build a WhatsApp sticker sound, put it on a sticker.

### `src/native/`

- `crashLog.ts` – Bridge to the local crash log (CrashLogModule.kt) and installJsErrorLogging().
- `driveSync.ts` – Bridge to DriveSyncModule.kt: Google-Drive-Sync of all packs (connect, switch off, status, sync now).
- `packBackup.ts` – Bridge to PackBackupModule.kt: back up, restore and share packs as a file.
- `waSticker.ts` – Typed bridge to the Kotlin module `WaStickerModule`.

### `src/navigation/`

- `backStack.ts` – Stack of open layers (sheet, selection mode, editor, pack detail …) for the Android back button / gesture.
- `index.ts` – System back handling: useBackLayer and its levels.
- `useBackLayer.ts` – Registers an open layer for the system back button / gesture.

### `src/tokens/`

- `colorWays.ts` – The app's colours to choose from ("Farbe" in the settings): orange keeps the neutral greys, the others tint both palettes, tone on tone.
- `colors.ts` – Colour tokens: brand, the light and dark palettes and the static `Colors`.
- `motion.ts` – Motion tokens for Reanimated (see src/motion).

### `src/whatsNew/`

- `notes.ts` – "Neu in dieser Version": short German bullets, one entry per pull request that changes something people notice.
- `useWhatsNew.ts` – Shows the "Neu in dieser Version" note once after an update.
- `whatsNewLogic.ts` – Pure logic for the "Neu in dieser Version" note: which bullets to show once after an update.

## Android (Kotlin)

### `android/app/src/main/java/com/frieb/wasticker/`

- `CaptureActionReceiver.kt` – "Später" / "Verwerfen" buttons of older Sticker-Magnet notifications.
- `CatchShortcutActivity.kt` – Invisible target of the static "Sticker-Magnet an/aus" app shortcuts (res/xml/shortcuts.xml).
- `MagnetRestartReceiver.kt` – Called by Android after a phone restart and after an app update: switches the Sticker-Magnet on again.
- `MainActivity.kt` – The one React Native activity; receives shared media and widget taps and hands them to JS.
- `MainApplication.kt` – App start: React Native host, the WaSticker packages, crash and hang logging, cache cleanup.
- `StickerCaptureWatcherService.kt` – Lightweight background MediaStore observer ("Sticker-Magnet-Modus").
- `StickerContentProvider.kt` – Official WhatsApp Custom Sticker ContentProvider implementation.
- `StickerExportService.kt` – Keeps the app alive while an animated sticker is being made, so the export goes on when the person leaves the app (Android freezes background apps otherwise).
- `StickerQuickTileService.kt` – Samsung / Android Quick Settings Toggle Tile ("Sticker-Magnet").
- `StickerWidgets.kt` – Updates placed home widgets from their settings, stored stickers and the magnet's current state.
- `SubjectRecognitionService.kt` – Bound by [com.frieb.wasticker.media.SubjectFinder] only while it is needed.
- `WaStickerPackage.kt` – Registers the app's native modules (WaStickerModule, CrashLogModule, PackBackupModule, DriveSyncModule) with React Native.
- `WatcherToggleActivity.kt` – Invisible 1-frame foreground trampoline: fallback when Android 14–16 blocks starting StickerCaptureWatcherService from a background Quick Settings Tile, and …
- `WidgetConfigActivity.kt` – Interactive native customization studio for all Instant-Sticker homescreen widgets.

### `android/app/src/main/java/com/frieb/wasticker/bridge/`

- `ActivityRequests.kt` – Bridge calls that wait for another screen: permission dialogs, the media picker, Android's delete confirmation and WhatsApp's "add pack" dialog.
- `BridgeArgs.kt` – Reading the option maps JS sends to WaStickerModule and converting plain maps back.
- `CameraCapture.kt` – "Foto aufnehmen": opens the phone's camera app, which writes the photo into our cache (shared through the FileProvider), then resolves it inspected like any …
- `CrashLogModule.kt` – Bridge for the local crash log; typed wrapper in src/native/crashLog.ts.
- `CutoutCalls.kt` – Work behind the "Freistellen" bridge methods: finding subjects and building the cut-out from the strokes.
- `CutoutViewManagers.kt` – React Native ViewManagers of the native drawings in "Freistellen": glow, live strokes, dots and outline.
- `DotWaveViewManager.kt` – React Native ViewManager of the dot matrix behind the sticker while it is being made.
- `DriveSyncModule.kt` – "Mit Google Drive abgleichen" in the settings: connect (Google's consent dialog), switch off, status and one sync run.
- `EditorDraftStore.kt` – Stores one recoverable editor session and the media it needs in private app storage.
- `JsEvents.kt` – Events from WaStickerModule to JS (DeviceEventEmitter); dropped while no JS instance runs.
- `MediaCalls.kt` – Reading media for JS: the newest gallery item and the Sticker-Magnet inbox.
- `MediaDropTarget.kt` – Split screen and tablets: an image or video dragged from another app (gallery, browser, files) onto Instant-Sticker opens the editor with it, the same way as…
- `NativeGalleryGridViewManager.kt` – Bridges [GalleryGridView] props and Fabric-compatible direct events with React Native.
- `NavDropViewManager.kt` – React Native ViewManager of the bottom nav's drop; its children are the dark labels.
- `PackBackupModule.kt` – "Alle Packs sichern" / "Packs wiederherstellen" via the system file dialogs, so the person picks the place (Downloads, Google Drive …).
- `PackCalls.kt` – Pack list in the shape JS expects (`StickerPackInfo[]`) and the received-pack summary.
- `PreparedSticker.kt` – "Sticker schon bei Weiter bauen": while the preview is open (pack and emoji still to choose), the real sticker is made in the background.
- `ProjectTimes.kt` – "Wieder bearbeiten" of videos: a project keeps only the trimmed part of the video ([com.frieb.wasticker.media.VideoClip]).
- `SharedMediaFailure.kt` – Media shared, dragged or caught into the app: copies it without leaving half-written files and names, in words for the person, why it could not be opened (in…
- `SoundCalls.kt` – Sticker sounds for JS: look at a source (waveform), build a finished sound, attach it to a saved sticker.
- `StickerCalls.kt` – Editor and export work behind WaStickerModule: meme-text layout, previews, cut-outs, smart crop and the final sticker.
- `StickerDragOut.kt` – Starts an Android global drag with a read-only copy of the exact sticker WebP.
- `StickerExportCall.kt` – createAndAddSticker on the worker thread: result, "Sticker fertig" notice and the error codes JS knows.
- `StickerJobKey.kt` – Tells whether two sticker requests make the same sticker: the options JS sends, without the parts that only say where it goes (pack, emojis, the sticker it r…
- `StickerLookViewManager.kt` – Composites the editor picture with the same look as the sticker renderer.
- `StickerProjectStore.kt` – "Wieder bearbeiten": keeps the editor state (an EditorDraft as JSON) of each saved sticker with private copies of the media it needs, so "Bearbeiten" in a pa…
- `SystemCalls.kt` – System hand-offs for WaStickerModule: WhatsApp, the share sheet, the quick tile, overlay permission.
- `TrashCalls.kt` – "Mülleimer" for the bridge: the list with pictures and days left.
- `WaStickerModule.kt` – The React Native module "WaStickerModule": every method JS can call (see src/native/bridge/).
- `WaStickerShareHolder.kt` – Media shared to the app (and Sticker-Magnet taps) waiting until JS is ready to open them.

### `android/app/src/main/java/com/frieb/wasticker/capture/`

- `CaptureFiles.kt` – Files behind "Aufnahmen" that only the app has (shared pictures).
- `CaptureRules.kt` – Sticker-Magnet rules set in the app (stored by JS as app value [RULES_KEY]): catch only screenshots of chosen apps, and "Express-Magnet" (save straight into …
- `CatchShortcuts.kt` – Pure decision logic for the "Sticker-Magnet an/aus" app shortcuts.
- `ExpressCatch.kt` – "Express-Magnet": a caught screenshot or recording becomes a sticker right away, with the auto crop and the look of "Mein Stil" (else rounded corners), in th…
- `ExpressStyle.kt` – The look of an "Express-Magnet" sticker: "Mein Stil" (app value [KEY], saved by src/components/EditorScreen/myStyle/myStyle.ts) with only its switched-on par…
- `InstalledApps.kt` – Apps with a launcher icon, for "Nur bestimmte Apps → Andere App suchen": name, package and a small icon PNG in the cache (written once per app).
- `MagnetHint.kt` – Notification that says why the Sticker-Magnet is not running; a tap opens the app.
- `MagnetRestart.kt` – Brings the Sticker-Magnet back when it was on: after the phone restarted, after an app update, and when the app is opened again (Android may have ended the s…
- `MagnetScan.kt` – Pure rules of the Sticker-Magnet scan: which gallery rows are new captures, and what happens after a failure.
- `OverlayPrefs.kt` – Shared preferences for the native Sticker-Magnet watcher mode and the captured screenshots/screen-recordings Inbox.
- `ScreenshotApps.kt` – Apps found in the names of screenshots and screen recordings already on the phone, for the "Nur bestimmte Apps" suggestions: most screenshots in the last 30 …

### `android/app/src/main/java/com/frieb/wasticker/gallery/`

- `GalleryGridAdapter.kt` – Drives [GalleryTileView] cells with zero JS involvement during scroll or thumbnail arrival.
- `GalleryGridView.kt` – Self-contained native photo/video/GIF gallery view designed for 120fps scrolling and zero JS bridge traffic during scroll or thumbnail loading.
- `GalleryHeadPlace.kt` – Place of the gallery's filter row: it scrolls with the pictures, but stands still while two fingers zoom.
- `GalleryLayoutMath.kt` – Pure geometry, pinch-zoom, drag-select and formatting rules for [GalleryGridView].
- `GalleryMediaStore.kt` – Reads paged MediaStore metadata directly into Kotlin [GalleryItem] instances.
- `GalleryMonthScrubberView.kt` – Slim handle on the right edge that follows scroll position natively and lets the user drag across the entire gallery while displaying the German month/year p…
- `GalleryPlace.kt` – First visible picture ([itemId] at [index]) and how far its row was scrolled ([offsetPx], 0 or less).
- `GalleryThemePalette.kt` – Parsed Android ARGB colours matching `useTheme().colors`.
- `GalleryThumbLoader.kt` – Single-decode RAM-first thumbnail pipeline for [GalleryGridView]: - Decodes directly via `ContentResolver.loadThumbnail` into an in-memory [LruCache] (no JPE…
- `GalleryTileView.kt` – Lightweight native tile recycled across the entire gallery grid.

### `android/app/src/main/java/com/frieb/wasticker/media/`

- `ColorSampler.kt` – Editor pipette: the colour of a photo at a point, averaged over a few pixels so a single noisy pixel does not decide.
- `CropEdgeDetector.kt` – Finds strong horizontal and vertical luminance transitions across most of an image.
- `CutoutEdge.kt` – Last step of every cut-out: a smooth edge without the old background's colour.
- `CutoutGeometry.kt` – Pure helpers for "Freistellen" (subject cut-out), kept free of Android types for JUnit.
- `CutoutRefiner.kt` – Builds a cut-out from the chosen subjects and the pen strokes ("Freistellen" on photos).
- `CutoutSource.kt` – Reads the photo behind a cut-out and holds the small file helpers all cut-out steps share.
- `CutoutTurn.kt` – Two recognitions at once mean two graphics pipelines and twice the memory inside the app's own process, and a crash in there closes the whole app.
- `EdgeColors.kt` – A half-transparent edge pixel of a photo mixes subject and background.
- `EdgeRefine.kt` – Finds the end of thin, flat borders around a coarse crop in source pixels.
- `EdgeSmooth.kt` – "Freistellen → Glätte": smooths the edge of a cut-out so it is never stair-stepped.
- `FrameGrid.kt` – Shrinks the crop of one frame to a small grid of average colours, the fingerprint [LoopFinder] compares.
- `FrameStrip.kt` – Frame strip of "Trimmen → Frames": every frame the sticker will be made from, read exactly as the export reads it, each as a small picture with its start tim…
- `GalleryMediaQuery.kt` – Paged MediaStore query behind the in-app gallery (filters: all, screenshots, animated, favorites).
- `GalleryThumbnails.kt` – Small gallery tiles from Android's own thumbnails (MediaStore keeps them ready), saved once as JPEG in the cache, so the grid never decodes full camera photos.
- `LoopDetector.kt` – "Start und Ende erkennen": reads every frame of a screen recording (or of a GIF file) in the GIF's area and finds one clean run of the loop (see [LoopFinder]…
- `LoopFinder.kt` – Finds one clean run of a looping GIF ("Start und Ende erkennen"): in a screen recording read frame by frame ([findRun]) or in a GIF file that holds several r…
- `MaskCleanup.kt` – Works on blocks of a few pixels (at most [GRID] per side), so it stays quick on full-size photos.
- `MediaFrames.kt` – Reads source media into bitmaps: photos (EXIF-rotated), GIF / animated WebP / video frames, trim thumbnails.
- `MediaInspector.kt` – What a picked or shared file is: static image, GIF, animated WebP or video, with size and duration.
- `NewStickerSources.kt` – Sources for a new sticker besides the gallery: an empty canvas ("Nur Text") and the clipboard.
- `RegionFinder.kt` – Finds where a GIF or picture sits on a screenshot or screen recording.
- `SequentialVideoFrames.kt` – Reads the frames of a video clip in one pass through the decoder ("am Stück"), instead of seeking to every single frame the way MediaMetadataRetriever does.
- `SharedBatch.kt` – Rules for several media shared to the app at once.
- `Slideshow.kt` – "Als Animation": several photos become one animated WebP (a flip book), which the editor then opens like a GIF (crop, text, tempo in "Trimmen").
- `SmartCropDetector.kt` – Fast (< 15ms) local computer-vision crop detector tuned for: 1) TikTok comment sticker/GIF preview bottom sheets (Light & Dark mode) 2) Letterboxed screensho…
- `SoundCodec.kt` – Reads the sound of a video, recording or audio file into mono samples at [SoundMath.RATE], and writes samples as a WhatsApp sticker sound: AAC in a normalize…
- `SoundEffects.kt` – The sounds of "Trimmen → Ton" beyond pitch: "Stimme klar", "Echo", "Telefon" and "Roboter".
- `SoundMath.kt` – Sound arithmetic for sticker sounds on mono float samples (-1..1): mixing, cutting, tempo, direction, volume, fades, loudness, noise and voice.
- `SoundPreview.kt` – Plays a built sticker sound while the editor or a pack shows the sticker ("Ton" preview).
- `SoundRecipe.kt` – How a sticker sound is made from its source, and the order the steps run in.
- `SoundRecorder.kt` – "Aufnahme" (#345): records the microphone (AAC, mono) into the cache, at most [MAX_MS]; one recording at a time.
- `SoundStretch.kt` – Plays a sound faster or slower without changing its pitch ("Einpassen"): overlapping 40-ms grains, each taken from the spot near its place that continues the…
- `StickerAacRemux.kt` – Repackages the Android AAC MP4 into a small conventional M4A without changing its audio samples.
- `StillFrame.kt` – "Als Standbild": one frame of a video, GIF or animated WebP as a PNG, for a static sticker.
- `SubjectContour.kt` – Pure: takes the alpha of a picture and returns its biggest outline as normalized points.
- `SubjectCutout.kt` – "Freistellen": removes the background of a still image with ML Kit Subject Segmentation.
- `SubjectFinder.kt` – The recognition crashes on some phones in Google's native code.
- `SubjectParts.kt` – The single subjects of a photo ("Motiv 1", "Motiv 2" …): sorts them and writes one small PNG for each.
- `SubjectRecognizer.kt` – Keeps one recognition open and uses it again, instead of building and tearing it down for every picture.
- `SubjectWire.kt` – One call, [FIND]: the picture goes over, the masks come back.
- `VideoClip.kt` – Copies only a time range of a video's picture and original audio tracks into a new MP4, without re-encoding.
- `VideoFramePicker.kt` – Picks which decoded video frames become sticker frames while the video plays through once ([SequentialVideoFrames]): one frame per target time, the frame sho…
- `YuvToArgb.kt` – Turns one YUV 4:2:0 video frame (the planes a hardware decoder hands out) into ARGB pixels, optionally keeping only every [step]-th pixel to shrink large fra…

### `android/app/src/main/java/com/frieb/wasticker/motion/`

- `CutoutDots.kt` – Pure.
- `CutoutOutlineView.kt` – The outline around a cut-out in the editor, computed exactly like in the finished sticker ([OutlineField]).
- `CutoutStageView.kt` – Native drawing over the photo in "Freistellen": the glow around found subjects, pen strokes that cut live under the finger with a light colour on top, and th…
- `DotWave.kt` – The wave of docs/design/soll/ablauf-laden.jpg: pulsing dots, an orange level that sways, one ring at each end.
- `DotWaveView.kt` – Draws the dot matrix behind the sticker while it is being made, frame by frame without React.
- `NavDrop.kt` – The bottom nav's marker as one smooth drop between the two tabs.
- `NavDropView.kt` – Draws the bottom nav's drop with the dark labels inside it.
- `StageStroke.kt` – Points are normalized to the picture.

### `android/app/src/main/java/com/frieb/wasticker/packs/`

- `BackupSettings.kt` – The settings a backup carries next to the packs ("Mein Stil", colour slots, "Dein Name", Sticker-Magnet rules, appearance …).
- `DeletedPacks.kt` – Packs the person deleted on this device, until the Drive sync has passed that on.
- `IncomingPack.kt` – "Pack empfangen": a received pack file, validated and unpacked into the cache until the user decides.
- `OggOpusTimeline.kt` – Checks Ogg Opus page granules against the decoded sample counts of completed packets.
- `PackArchive.kt` – "Pack-Datei": a ZIP with a manifest, sticker WebPs, optional sounds and the tray icon.
- `PackBackup.kt` – "Alle Packs sichern": one ZIP that holds every pack as its own pack file ([PackArchive]) plus a small index.
- `PackIndexJson.kt` – The JSON format of packs_index.json (all packs and their sticker entries).
- `PackPublisher.kt` – "Dein Name" from the settings: the creator name WhatsApp shows under every pack.
- `PackShare.kt` – "Pack teilen": as pack file, as all stickers into one chat, or as GIF collection (ZIP).
- `PackTrash.kt` – "Mülleimer": deleted packs and stickers wait here 30 days ([TrashEntry.KEEP_DAYS]) before they are gone for good.
- `QuickPacks.kt` – Identifier and name of the pack that saving a sticker makes by itself when none has room.
- `RestorePlan.kt` – "Packs wiederherstellen" with a preview: how each pack in a backup relates to the packs on the phone, and what happens to it unless the person chooses otherw…
- `StickerAacRepair.kt` – Repairs existing Android-generated sound containers without decoding or losing audio.
- `StickerDescription.kt` – What a screen reader says for a sticker in WhatsApp (`sticker_accessibility_text`): the words on the sticker in quotes, then its emojis, which every reader n…
- `StickerDuplicates.kt` – Groups byte-identical sticker files using their size and SHA-256 digest.
- `StickerPackSounds.kt` – Sticker sounds in the pack store: put a sound next to a sticker, take it away, and tell the ContentProvider which sounds WhatsApp may get (only ones that pas…
- `StickerPackStickers.kt` – Sticker-level operations of StickerPackStore (add, emojis, order, delete).
- `StickerPackStore.kt` – Manages WhatsApp-compliant rolling sticker packs (3..30 stickers per pack, strictly separating static vs.
- `StickerShare.kt` – "Sticker teilen": export one pack sticker as sticker (WebP), GIF or image (PNG).
- `StickerSoundRules.kt` – WhatsApp's limits for a sticker's sound (Ogg Opus or AAC in MP4), read from the file bytes alone.
- `StickerSoundWarning.kt` – Claims the first warning for an installed WhatsApp version when a pack has valid sticker sound.
- `StickerStillCache.kt` – Caches static first-frame WebP stills for animated stickers under the app cache directory so pack overview cards, the sort tray, and paused animated packs ne…
- `StickerVideoShare.kt` – Turns a sticker and its validated sound into a normal 512×512 H.264/AAC video.
- `TelegramImport.kt` – "In Telegram übernehmen": Telegram's sticker import (core.telegram.org/import-stickers).
- `TrashEntry.kt` – "Mülleimer": one deleted pack or sticker as stored in its trash folder (entry.json).
- `WhatsAppSoundUpdate.kt` – Refreshes sound packs once when the installed consumer WhatsApp gains sound support.
- `WhatsAppStickerRules.kt` – WhatsApp's limits for one sticker and a pack's tray icon, read from the file bytes alone.
- `WhatsAppWhitelistCheck.kt` – Asks WhatsApp (and WhatsApp Business) whether a pack is already added.

### `android/app/src/main/java/com/frieb/wasticker/packs/sync/`

- `DriveAuth.kt` – Google-Drive-Sync: the access token for the hidden app folder ("drive.appdata", nothing else of the person's Drive).
- `DriveRest.kt` – Google-Drive-Sync: the few Drive REST calls the sync needs, all inside the hidden app folder ("appDataFolder": only this app sees it, the person's other Driv…
- `PackSync.kt` – Google-Drive-Sync: one sync run.
- `ProjectSync.kt` – Google-Drive-Sync of "Wieder bearbeiten" projects.
- `SyncIndex.kt` – Google-Drive-Sync: the small JSON files of the sync.
- `SyncMerge.kt` – Google-Drive-Sync: the same pack was changed on two devices.
- `SyncPlan.kt` – Google-Drive-Sync: decides per pack what to do by comparing three fingerprints: this device now ([local]), the Drive copy ([remote]) and the state after the …
- `SyncedPacks.kt` – Google-Drive-Sync, the device side: fingerprints of the local packs, a pack as pack file for the upload, and writing a downloaded pack under the same identif…

### `android/app/src/main/java/com/frieb/wasticker/render/`

- `CornerBlend.kt` – Pure pixel logic on ARGB IntArrays, testable in plain JUnit.
- `CornerFill.kt` – Fills the empty wedges of rounded source pictures (and empty side strips) inside the crop (#316).
- `CornerFillPreview.kt` – Renders a corner-fill sample with the same pixels as the sticker export, finds the empty corners and side strips of the crop (#316) and supplies image colours.
- `CornerGaps.kt` – Pure pixel logic on ARGB IntArrays (no Android classes, so it runs in plain JUnit).
- `CornerRounding.kt` – Shared rounded picture path for clipping and outlining four independent corners.
- `EncodeBudget.kt` – Picks WebP qualities so a sticker fits WhatsApp's size limit with as few encodes as possible: a rough size model for animated presets (one probe encode, then…
- `ExportCancel.kt` – One cancel switch for the running sticker export ("Abbrechen" in the app or in the notification).
- `ExportProgress.kt` – Progress of an animated export, for the ring in "Sticker wird erstellt".
- `ExportQuality.kt` – Chooses the order and size target of attempts to fit a sticker into WhatsApp's limits.
- `FrameBorder.kt` – Draws the four frame border kinds with deterministic geometry for every animation frame.
- `FrameDelta.kt` – "Nur bewegte Stellen": the part of an animated sticker frame that changed since the frames before, so the animated WebP stores just that rectangle and keeps …
- `FrameEdits.kt` – "Trimmen → Frames": single frames taken out or shown twice as long.
- `FrameTiming.kt` – Frame durations that add up to the clip's exact length, so picture and sound stay together loop after loop.
- `GifEncoder.kt` – Minimal animated GIF89a encoder for sharing stickers as "GIF".
- `GifPalette.kt` – The 256 colours of a shared GIF, chosen for that sticker (median cut over all its frames) instead of one fixed palette, plus how each pixel maps to them.
- `ImageLayers.kt` – "Text → Sticker" with a picture: a photo from the gallery or one of the user's own stickers placed on the sticker like an emoji.
- `ImageOrientation.kt` – "Drehen" and "Spiegeln" in the editor: writes a turned, mirrored and/or slightly tilted copy of a photo, which the editor then uses like the original (crop, …
- `LookColors.kt` – Colour matrices of the "Look" tab (filter presets, brightness, contrast, saturation).
- `LookVignette.kt` – Draws crop-relative edge darkening while preserving the original image alpha.
- `MaskBoundary.kt` – Converts the edge of a distance-field mask into closed paths for styled outlines.
- `MemeTextStyle.kt` – Look of the meme text, independent of Android so it can be unit tested.
- `OutlineField.kt` – Smooth outline around a cut-out subject ("Freistellen → Kontur"), free of Android types.
- `PaintStrokes.kt` – Draws "Malen" lines onto the sticker the way the editor shows them.
- `SettingCurve.kt` – A setting that changes over the clip ("Kurven", #420).
- `StickerFonts.kt` – Typefaces for meme text, loaded once from assets/fonts (the same files React Native uses for the live preview).
- `StickerFrameRenderer.kt` – Draws one 512×512 sticker frame: crop, corners, frame or cut-out outline, and meme texts.
- `StickerGeometry.kt` – Pure sticker math used by [WebpStickerEngine]: crop/layout geometry, meme text wrapping, frame subsampling and timing.
- `StraightenAngle.kt` – Finds the strongest straight image edge using a bounded gradient-weighted Hough transform.
- `TextAnimation.kt` – "Text → Effekt": how a meme text moves over one loop of the sticker.
- `TextShapes.kt` – "Text → Form": a speech bubble or a banner behind a text.
- `TrayIcons.kt` – Pack tray icons (96×96 PNG) and the numbered placeholder stickers a new pack starts with.
- `WebpAnimMuxer.kt` – RFC 9649 compliant WebP RIFF container parser, animated WebP muxer, and animated WebP frame decoder.
- `WebpStickerEngine.kt` – Converts cropped images, GIFs, Animated WebPs, and MP4/WebM screen-recordings into WhatsApp-compliant 512x512 WebP stickers: - Static: <= 100 KB (512x512 Web…

### `android/app/src/main/java/com/frieb/wasticker/system/`

- `AppProcess.kt` – Tells which of the app's processes the code runs in: the app itself or the helper for the subject recognition.
- `BackGestureGuard.kt` – Turns off Android's edge back gesture in one horizontal band of the screen, so a control near the left or right edge (the trim handles) gets the finger inste…
- `CacheJanitor.kt` – Clears old temporary files from the app cache once per app start, on a background thread.
- `CrashLog.kt` – Local crash log.
- `CrashReport.kt` – Pure formatting for the local crash log ("Fehlerbericht senden").
- `EmojiGlyphs.kt` – Which emojis this phone cannot draw (its emoji font is older than the emoji list), so the Sticker tab can hide them instead of showing an empty box.
- `HangReports.kt` – Pure logic for logging hangs into the local crash log: when a stall of the main thread counts, and which part of an Android ANR trace to keep.
- `HangWatchdog.kt` – Notes hangs in the local crash log (nothing leaves the phone): - a watchdog thread sees when the main thread stops answering for 2 s or more and keeps its st…
- `HapticSpecs.kt` – What each semantic haptic feels like (see src/motion/haptics.ts).
- `MediaAccess.kt` – How much of the gallery the person lets the app see.
- `OrientationPolicy.kt` – Which screens may rotate: from 600 dp smallest width (tablets, unfolded foldables) the app turns with the device; phones stay portrait.
- `StickerHaptics.kt` – Plays [HapticSpecs] on the vibration motor.
- `StickerNotices.kt` – "Sticker fertig": a notice when a sticker was saved while the app was not on screen.
- `StorageUsage.kt` – "Speicherplatz" in the settings: how much the packs and the cache take, and emptying the cache.
- `Tombstone.kt` – The record is a protobuf message (`tombstone.proto` in the Android sources).
- `TouchCancels.kt` – React Native Gesture Handler swallows ACTION_CANCEL at its root view, so a view that handles touches itself never hears that the finger is gone.

### `android/app/src/main/java/com/frieb/wasticker/widgets/`

- `PlacedWidgets.kt` – The widgets on the home screen, for the app's settings: which ones there are, their color, and opening their page.
- `WidgetBackground.kt` – Resolves widget colors and draws a flat, individually rounded card at the selected opacity.
- `WidgetCharts.kt` – Anti-aliased Canvas/Bitmap chart renderers for Android RemoteViews homescreen widgets.
- `WidgetColorChoices.kt` – "Farbe" in the widget settings: follow the app, one of ten colors, or an own one; for this widget only.
- `WidgetColorEditor.kt` – Lets users enter a named or hexadecimal widget color, or mix one with three sliders.
- `WidgetMotion.kt` – Pure decisions behind the widget animations: which numbers the statistics carousel rolls through, when the recent grid moves its stickers one place on, and w…
- `WidgetPages.kt` – Mounts fixed content or rotates a set of distinct pages inside the launcher.
- `WidgetPrefs.kt` – Per-widget customization (theme, accent color, corner radius, opacity, quick action, and slideshow/single-sticker showcase source and its transition) persist…
- `WidgetSliderRow.kt` – Builds an accessible native slider with a live value for the widget settings.
- `WidgetStats.kt` – Pure Kotlin statistics, showcase selection, and responsive size-class helpers for homescreen widgets.
- `WidgetStatsPages.kt` – Builds separately configurable widget pages for collection, activity and pack capacity.
