/**
 * Client half: register a `.d2` document renderer in the right Sidebar.
 * The Host renders D2 source to SVG; this body asks for it and shows the
 * result as a Blob image, so diagram scripts never run in the app document.
 */
window.__ModuleLoader__.load({
  id: 'dsh-d2',
  factory(require) {
    'use strict';

    const React = require('react');
    const h = React.createElement;

    const ID = 'dsh-d2/document';
    const NS = 'dshD2';
    const RENDER_URL = '/dsh-d2/render';
    const SAVE_URL = '/dsh-d2/save';
    const MAX_RENDER_CHARS = 500000;
    const DEBOUNCE_MS = 250;
    const MIN_ZOOM = 0.05;
    const MAX_ZOOM = 4;
    const ZOOM_STEP = 1.25;
    const KEY_PAN_STEP = 80;
    const LEGEND_MIN_SCALE = 0.5;
    const LEGEND_MAX_SCALE = 2;
    const LEGEND_ZOOM_STEP = 1.2;
    const LEGEND_MIN_OPACITY = 0.1;
    const LEGEND_OPACITY_STEP = 0.1;
    const LEGEND_PREFS_KEY = 'dsh-d2:legend-prefs';
    const VIEW_PREFS_PREFIX = 'dsh-d2:view:';
    const VIEW_EDGE = 12;
    const DETAIL_SCALE = 19 / 16;
    const RIGHTBAR_KIND = 'dsh-d2-diagram';
    const RIGHTBAR_ID = 'dsh-d2/rightbar-diagram';
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });
    let legendSeq = 0;

    const MESSAGES = {
      en: {
        title: 'D2 diagram',
        rendering: 'Rendering D2 diagram\u2026',
        renderingUpdate: 'Updating diagram\u2026',
        empty: 'This D2 file is empty.',
        tooLarge: 'Diagram not rendered: source length {actual} characters exceeds the {limit} character limit.',
        failed: 'D2 rendering failed',
        networkFailed: 'Could not reach the D2 renderer on the Host.',
        imageFailed: 'The rendered diagram could not be displayed.',
        imageAlt: 'Rendered D2 diagram',
        imageAltNamed: 'Rendered D2 diagram: {name}',
        zoomControls: 'Diagram zoom',
        direction: 'Diagram direction',
        directionDown: 'Top to bottom',
        directionUp: 'Bottom to top',
        directionLeft: 'Right to left',
        directionRight: 'Left to right',
        directionOriginal: 'Original',
        directionPickerHint: 'Preview only; does not change the source file',
        directionRendering: 'Rendering direction previews\u2026',
        directionRenderFailed: 'Could not render direction previews',
        directionApply: 'Write to source',
        directionApplyHint: 'Write the selected direction into the .d2 source file and save',
        directionAlready: 'Source already uses this direction',
        directionDone: 'Done',
        fitWidth: 'Fit width',
        detail: 'Detail',
        detailHint: 'Zoom in to a readable size; click again to fit width (double-click blank area)',
        exportSvg: 'Export SVG',
        exportPng: 'Export PNG',
        exportFailed: 'Export failed',
        externalChanged: 'File changed on disk; local edits are kept.',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        fitAll: 'Fit diagram',
        search: 'Search',
        searchPlaceholder: 'Search diagram text\u2026',
        searchCount: '{current}/{total}',
        searchNoMatch: 'No matches',
        searchPrev: 'Previous match',
        searchNext: 'Next match',
        searchClose: 'Close search',
        legend: 'Legend',
        legendExpand: 'Show legend',
        legendCollapse: 'Hide legend',
        legendZoomIn: 'Enlarge legend',
        legendZoomOut: 'Shrink legend',
        legendOpacity: 'Legend background opacity',
        legendOpacityDown: 'More transparent legend background',
        legendOpacityUp: 'Less transparent legend background',
        previewTab: 'Preview',
        sourceTab: 'Source',
        save: 'Save',
        saving: 'Saving\u2026',
        saved: 'Saved',
        unsaved: 'Unsaved',
        saveFailed: 'Save failed',
        noSavePath: 'This tab has no writable file path.',
        editorLabel: 'D2 source',
        lineCount: '{count} lines',
        annotations: 'Notes ({count})',
        annotationPlaceholder: 'What should change here?',
        annotationEmpty: '(no comment yet)',
        annotationDone: 'Save',
        annotationDelete: 'Delete',
        annotationStaleTag: 'Stale',
        annotationStaleTitle: 'The element this note points to is no longer in the diagram',
        annotationWarning: 'The element this note pointed to is no longer in the diagram (it may have been deleted or renamed).',
        relink: 'Re-link',
        relinkHint: 'Double-click the target element in the diagram to attach this note to it.',
        relinkCancel: 'Cancel',
        relinkDuplicate: 'That element already has a note.',
        clearStale: 'Remove stale ({count})',
        annotationsStale: 'Notes ({count}, {stale} stale)',
        cancel: 'Cancel',
        noAnnotations: 'No notes yet. Double-click a node, edge or text in the diagram.',
        sendToComposer: 'Fill input',
        fillHint: 'Put the notes into the conversation input box; notes stay until sent',
        writtenTag: 'Written',
        copySummary: 'Copy summary',
        copiedSummary: 'Copied',
        copyFailed: 'Copy failed',
        composerUnavailable: 'Open a conversation input box first.',
        addAnnotation: 'Add note',
        agentPromptIntro: 'Please update the D2 source of `{file}` based on these diagram notes:',
        chatPromptIntro: 'Please update the D2 source from the conversation based on these diagram notes:',
        openInRightbar: 'Open in sidebar',
        rightbarTitle: 'D2 diagram',
        rightbarEmpty: 'This diagram is no longer available.',
        chatCardTitle: 'D2 diagram',
        chatCardMeta: '{lines} lines',
        noteInputTitle: 'Enter to save, Shift+Enter for a new line',
        agentPromptItem: '{index}. {anchor}: {comment}',
        anchorLabel: '"{label}"',
        anchorMissing: '"{label}" (element missing from the diagram)',
        anchorPosition: 'position ({x}%, {y}%)',
      },
      zh: {
        title: 'D2 图',
        rendering: '正在渲染 D2 图\u2026',
        renderingUpdate: '正在更新图形\u2026',
        empty: '这个 D2 文件是空的。',
        tooLarge: '未渲染图形：源码长度为 {actual} 字符，超过 {limit} 字符限制。',
        failed: 'D2 渲染失败',
        networkFailed: '无法连接 Host 上的 D2 渲染服务。',
        imageFailed: '渲染后的图形无法显示。',
        imageAlt: '渲染后的 D2 图',
        imageAltNamed: '渲染后的 D2 图：{name}',
        zoomControls: '图形缩放',
        direction: '图形方向',
        directionDown: '从上到下',
        directionUp: '从下到上',
        directionLeft: '从右到左',
        directionRight: '从左到右',
        directionOriginal: '原图',
        directionPickerHint: '仅切换预览方向，不修改源文件',
        directionRendering: '正在生成方向缩略图…',
        directionRenderFailed: '方向缩略图生成失败',
        directionApply: '写入源文件',
        directionApplyHint: '把所选方向写入 .d2 源文件并保存',
        directionAlready: '源文件已是该方向',
        directionDone: '完成',
        fitWidth: '适应宽度',
        detail: '细节',
        detailHint: '放大到可读大小（正文约 19px）；再点一次返回适应宽度，也可双击空白处切换',
        exportSvg: '导出 SVG',
        exportPng: '导出 PNG',
        exportFailed: '导出失败',
        externalChanged: '文件已在外部修改，当前保留本地编辑',
        zoomIn: '放大',
        zoomOut: '缩小',
        fitAll: '适应整图',
        search: '搜索',
        searchPlaceholder: '搜索图中的文字\u2026',
        searchCount: '{current}/{total}',
        searchNoMatch: '无匹配',
        searchPrev: '上一个匹配',
        searchNext: '下一个匹配',
        searchClose: '关闭搜索',
        legend: '图例',
        legendExpand: '展开图例',
        legendCollapse: '收起图例',
        legendZoomIn: '放大图例',
        legendZoomOut: '缩小图例',
        legendOpacity: '图例背景透明度',
        legendOpacityDown: '图例背景更透明',
        legendOpacityUp: '图例背景更不透明',
        previewTab: '预览',
        sourceTab: '源码',
        save: '保存',
        saving: '保存中\u2026',
        saved: '已保存',
        unsaved: '未保存',
        saveFailed: '保存失败',
        noSavePath: '此标签没有可写的文件路径。',
        editorLabel: 'D2 源码',
        lineCount: '{count} 行',
        annotations: '批注 ({count})',
        annotationPlaceholder: '这里要怎么改？',
        annotationEmpty: '（还没写批注）',
        annotationDone: '保存',
        annotationDelete: '删除',
        annotationStaleTag: '失效',
        annotationStaleTitle: '这条批注指向的元素已不在图中',
        annotationWarning: '这条批注对应的元素已不在图中（可能被删除或重命名）。',
        relink: '重新关联',
        relinkHint: '双击图中的目标元素，把这条批注关联过去。',
        relinkCancel: '取消',
        relinkDuplicate: '该元素已有批注。',
        clearStale: '清理失效 ({count})',
        annotationsStale: '批注 ({count}，{stale} 失效)',
        cancel: '取消',
        noAnnotations: '还没有批注。双击图中的节点、连线或文字即可添加。',
        sendToComposer: '填入对话框',
        fillHint: '把批注汇总填入对话输入框，发送或删除批注前一直保留',
        writtenTag: '已写入',
        copySummary: '复制汇总',
        copiedSummary: '已复制',
        copyFailed: '复制失败',
        composerUnavailable: '请先打开对话输入框。',
        addAnnotation: '添加批注',
        agentPromptIntro: '请根据以下 D2 图批注修改 `{file}` 的源码：',
        chatPromptIntro: '请根据以下对话中 D2 图的批注更新这段 D2 源码：',
        openInRightbar: '在右侧查看',
        rightbarTitle: 'D2 图',
        rightbarEmpty: '这张图已不可用。',
        chatCardTitle: 'D2 图',
        chatCardMeta: '{lines} 行',
        noteInputTitle: 'Enter 保存，Shift+Enter 换行',
        agentPromptItem: '{index}. {anchor}：{comment}',
        anchorLabel: '“{label}”',
        anchorMissing: '“{label}”（图中已找不到该元素）',
        anchorPosition: '位置 ({x}%, {y}%)',
      },
    };

    const CSS = [
      '.dsh-d2-document{position:relative;display:flex;flex-direction:column;box-sizing:border-box;height:100%;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base,transparent);font-family:var(--dsw-font,sans-serif);white-space:normal}',
      '.dsh-d2-document,.dsh-d2-placeholder{--d2-accent:color-mix(in srgb,var(--dsw-static-deepseek-450,#5686fe) 78%,var(--dsw-alias-label-primary,#1a1a1a) 22%);--d2-accent-soft:color-mix(in srgb,var(--dsw-static-deepseek-450,#5686fe) 14%,transparent);--d2-accent-line:color-mix(in srgb,var(--dsw-static-deepseek-450,#5686fe) 38%,transparent);--d2-accent-edge:color-mix(in srgb,var(--dsw-static-deepseek-450,#5686fe) 62%,transparent);--d2-line:var(--dsw-alias-border-l1,rgba(127,127,127,.25));--d2-hover:color-mix(in srgb,var(--dsw-alias-label-primary,#1a1a1a) 6%,transparent)}',
      '.dsh-d2-placeholder{display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;width:100%;padding:10px 12px;border:1px solid var(--d2-line);border-radius:12px;background:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.04));color:var(--dsw-alias-label-primary,#1a1a1a);font:12px/1.5 var(--dsw-font,sans-serif);text-align:left;white-space:normal}',
      '.dsh-d2-placeholder-text{display:flex;align-items:baseline;gap:8px;min-width:0;flex-wrap:wrap}',
      '.dsh-d2-placeholder-title{font-size:12.5px;font-weight:600}',
      '.dsh-d2-placeholder-meta{color:var(--dsw-alias-label-secondary,#888);font-size:11.5px}',
      '.dsh-d2-rightbar{position:relative;display:flex;flex-direction:column;box-sizing:border-box;height:100%;min-height:0;overflow:hidden}',
      '.dsh-d2-rightbar>.dsh-d2-document{flex:1 1 auto;height:auto}',
      '.dsh-d2-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 8px;flex:none;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));font-size:12px;color:var(--dsw-alias-label-primary,#222)}',
      '.dsh-d2-toolbar-left{display:flex;align-items:center;gap:8px;min-width:0}',
      '.dsh-d2-toolbar-right{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px 8px;min-width:0}',
      '.dsh-d2-modes{display:flex;align-items:center;gap:2px;padding:2px;border-radius:999px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.1))}',
      '.dsh-d2-tab{padding:3px 10px;border:0;border-radius:999px;background:transparent;color:inherit;font:inherit;line-height:1.5;cursor:pointer}',
      '.dsh-d2-tab.is-active{background:var(--dsw-alias-bg-base,#fff);font-weight:600}',
      '.dsh-d2-tab:focus-visible,.dsh-d2-save:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#222);outline-offset:1px}',
      '.dsh-d2-save-group{display:flex;align-items:center;gap:8px;min-width:0}',
      '.dsh-d2-save{padding:3px 10px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.35));border-radius:6px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.08));color:inherit;font:inherit;line-height:1.5;cursor:pointer}',
      '.dsh-d2-save:disabled{opacity:.45;cursor:default}',
      '.dsh-d2-dirty{color:var(--dsw-alias-state-warn-primary,#c80);font-weight:600}',
      '.dsh-d2-save-notice{color:var(--dsw-alias-label-secondary,#888)}',
      '.dsh-d2-save-error{max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-state-error-primary,#d33);font-weight:600}',
      '.dsh-d2-tools{display:flex;align-items:center;flex-wrap:wrap;gap:4px}',
      '.dsh-d2-tool{padding:3px 8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.35));border-radius:6px;background:transparent;color:inherit;font:inherit;line-height:1.5;cursor:pointer}',
      '.dsh-d2-tool.is-active{background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.18));font-weight:600}',
      '.dsh-d2-tool:disabled{opacity:.45;cursor:default}',
      '.dsh-d2-direction{display:inline-flex;align-items:center}',
      '.dsh-d2-direction-button{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.35));border-radius:6px;background:transparent;color:inherit;font:inherit;line-height:1.5;cursor:pointer}',
      '.dsh-d2-direction-button:hover{background:var(--d2-hover)}',
      '.dsh-d2-direction-button.is-open{background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.18))}',
      '.dsh-d2-direction-button:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#222);outline-offset:1px}',
      '.dsh-d2-direction-value{font-weight:600}',
      '.dsh-d2-direction-panel{position:fixed;z-index:1000;box-sizing:border-box;overflow:auto;padding:10px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:12px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1a1a1a);font:12px/1.5 var(--dsw-font,sans-serif);text-align:left;white-space:normal;box-shadow:0 1px 2px rgba(15,23,42,.06),0 18px 44px -22px rgba(15,23,42,.3)}',
      '.dsh-d2-direction-status{padding:18px 8px;text-align:center;color:var(--dsw-alias-label-secondary,#888)}',
      '.dsh-d2-direction-status.is-error{color:var(--dsw-alias-state-error-primary,#d33)}',
      '.dsh-d2-dir-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}',
      '.dsh-d2-dir-card{display:flex;flex-direction:column;gap:4px;min-width:0;padding:4px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:8px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));color:inherit;font:inherit;text-align:center;cursor:pointer}',
      '.dsh-d2-dir-card:hover{background:var(--d2-hover)}',
      '.dsh-d2-dir-card.is-active{border-color:var(--d2-accent);background:var(--d2-accent-soft);box-shadow:0 0 0 1px var(--d2-accent)}',
      '.dsh-d2-dir-card:focus-visible{outline:2px solid var(--d2-accent-line);outline-offset:1px}',
      '.dsh-d2-dir-card:disabled{opacity:.5;cursor:default}',
      '.dsh-d2-dir-thumb{display:flex;align-items:center;justify-content:center;height:86px;overflow:hidden;border-radius:6px;background:var(--dsw-alias-bg-base,#fff)}',
      '.dsh-d2-dir-thumb img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;pointer-events:none}',
      '.dsh-d2-dir-thumb-missing{color:var(--dsw-alias-label-secondary,#888);font-size:14px}',
      '.dsh-d2-dir-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:1.4}',
      '.dsh-d2-dir-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 8px;margin-top:8px}',
      '.dsh-d2-dir-note{flex:1 1 auto;min-width:0;color:var(--dsw-alias-label-secondary,#888);font-size:11px;line-height:1.5}',
      '.dsh-d2-dir-actions{display:flex;align-items:center;gap:6px;flex:none}',
      '.dsh-d2-tool:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#222);outline-offset:1px}',
      '.dsh-d2-notes{flex:none;max-height:190px;overflow:auto;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));font-size:12px;color:var(--dsw-alias-label-primary,#222)}',
      '.dsh-d2-notes-empty{color:var(--dsw-alias-label-secondary,#888);line-height:1.6}',
      '.dsh-d2-note-row{display:flex;align-items:flex-start;gap:6px;padding:3px 0}',
      '.dsh-d2-note-badge{flex:none;min-width:18px;height:18px;padding:0 4px;border-radius:999px;background:var(--d2-accent);color:var(--dsw-alias-label-primary-inverted,#fff);font-weight:600;line-height:18px;text-align:center}',
      '.dsh-d2-note-main{display:flex;flex:1;flex-direction:column;gap:1px;min-width:0}',
      '.dsh-d2-note-row.is-stale .dsh-d2-note-badge{background:var(--dsw-alias-state-warn-primary,#c80)}',
      '.dsh-d2-note-meta{display:flex;align-items:baseline;gap:6px;min-width:0;font-size:11px;line-height:1.4;color:var(--dsw-alias-label-secondary,#888)}',
      '.dsh-d2-note-anchor{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-d2-note-stale{flex:none;font-weight:600;color:var(--dsw-alias-state-warn-primary,#c80)}',
      '.dsh-d2-note-written{flex:none;padding:0 5px;border-radius:4px;background:var(--d2-accent-soft);color:var(--d2-accent);font-size:10px;font-weight:600;line-height:1.5}',
      '.dsh-d2-note-text{flex:1;min-width:0;padding:0;border:0;background:transparent;color:inherit;font:inherit;line-height:1.5;text-align:left;white-space:pre-wrap;word-break:break-word;cursor:pointer}',
      '.dsh-d2-notes-footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 8px;margin-top:6px}',
      '.dsh-d2-note-input{flex:none;box-sizing:border-box;width:100%;min-height:54px;max-height:140px;padding:6px 8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.35));border-radius:6px;background:var(--dsw-alias-bg-base,transparent);white-space:pre-wrap;overflow:auto}',
      '.dsh-d2-note-actions{display:flex;justify-content:flex-end;gap:6px}',
      '.dsh-d2-preview{position:relative;flex:1;min-height:0;overflow:hidden}',
      '.dsh-d2-corner{position:absolute;top:8px;left:8px;z-index:5;display:flex;flex-direction:column;align-items:flex-start;gap:6px;box-sizing:border-box;max-width:min(360px,calc(100% - 16px));max-height:calc(100% - 16px);pointer-events:none}',
      '.dsh-d2-corner.is-right{left:auto;right:8px;align-items:flex-end}',
      '.dsh-d2-corner>*{pointer-events:auto}',
      '.dsh-d2-fill{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;max-width:100%;flex:none}',
      '.dsh-d2-fill-button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 13px;border:0;border-radius:999px;background:var(--d2-accent);color:var(--dsw-alias-label-primary-inverted,#fff);font:600 12px/1 var(--dsw-font,sans-serif);cursor:pointer;box-shadow:0 2px 6px rgba(15,23,42,.12),0 10px 24px -14px rgba(15,23,42,.45)}',
      '.dsh-d2-fill-button:hover{filter:brightness(1.05)}',
      '.dsh-d2-fill-button:focus-visible{outline:2px solid var(--d2-accent-line);outline-offset:2px}',
      '.dsh-d2-fill-count{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:rgba(255,255,255,.24);font-size:11px;line-height:1}',
      '.dsh-d2-fill-notice{max-width:260px;padding:3px 9px;border:1px solid var(--d2-accent-line);border-radius:999px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1a1a1a);font:12px/1.5 var(--dsw-font,sans-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 1px 2px rgba(15,23,42,.06),0 8px 20px -12px rgba(15,23,42,.3)}',
      '.dsh-d2-scrollport{position:relative;box-sizing:border-box;height:100%;overflow:hidden;padding:0;overscroll-behavior:contain;cursor:grab;touch-action:none}',
      '.dsh-d2-scrollport.is-panning{cursor:grabbing}',
      '.dsh-d2-vscroll{position:absolute;top:0;right:2px;bottom:0;width:10px;z-index:4;display:none;pointer-events:auto}',
      '.dsh-d2-vscroll-thumb{position:absolute;left:2px;right:2px;top:0;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary,#222) 28%,transparent);cursor:pointer;transition:background .15s ease}',
      '.dsh-d2-vscroll-thumb:hover,.dsh-d2-vscroll-thumb.is-dragging{background:color-mix(in srgb,var(--dsw-alias-label-primary,#222) 48%,transparent)}',
      '.dsh-d2-hscroll{position:absolute;left:2px;right:14px;bottom:2px;height:10px;z-index:4;display:none;pointer-events:auto}',
      '.dsh-d2-hscroll-thumb{position:absolute;left:0;top:2px;height:6px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary,#222) 28%,transparent);cursor:pointer;transition:background .15s ease}',
      '.dsh-d2-hscroll-thumb:hover,.dsh-d2-hscroll-thumb.is-dragging{background:color-mix(in srgb,var(--dsw-alias-label-primary,#222) 48%,transparent)}',
      '.dsh-d2-source{display:flex;flex-direction:column;flex:1;min-height:0}',
      '.dsh-d2-editor{display:flex;flex:1;min-height:0;overflow:hidden;padding:8px 0 12px}',
      '.dsh-d2-gutter{margin:0;padding:0 8px 0 12px;overflow:hidden;white-space:pre;text-align:right;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#888);user-select:none}',
      '.dsh-d2-textarea{flex:1;min-width:0;margin:0;padding:0 12px 0 4px;border:0;outline:none;resize:none;background:transparent;color:var(--dsw-alias-label-primary,#222);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:1.6;white-space:pre;overflow:auto;tab-size:2}',
      '.dsh-d2-inline-editor .dsh-d2-note-input{flex:none;box-sizing:border-box;width:100%;min-height:54px;max-height:140px;margin:0;padding:6px 9px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.35));border-radius:8px;background:var(--dsw-alias-bg-base,transparent);color:var(--dsw-alias-label-primary,#1a1a1a);white-space:pre-wrap;word-break:break-word;line-height:1.5;overflow:auto;font-family:inherit;font-size:12px;outline:none}',
      '.dsh-d2-inline-editor .dsh-d2-note-input:focus{border-color:var(--dsw-alias-label-primary,#1a1a1a);box-shadow:0 0 0 3px var(--dsw-alias-bg-layer-2,rgba(127,127,127,.18))}',
      '.dsh-d2-diagnostics{flex:none;margin:0 12px 10px;max-width:none}',
      '.dsh-d2-stage{position:absolute;top:0;left:0;margin:0;border-radius:var(--dsw-radius-md,12px);line-height:0;user-select:none;-webkit-user-select:none;cursor:grab;touch-action:none;transform-origin:0 0;will-change:transform}',
      '.dsh-d2-stage.is-panning{cursor:grabbing}',
      '.dsh-d2-stage.is-annotating{cursor:crosshair}',
      '.dsh-d2-hit{position:absolute;inset:0;z-index:2;overflow:hidden;opacity:0;user-select:none;-webkit-user-select:none}',
      '.dsh-d2-stage.is-panning .dsh-d2-hit{visibility:hidden}',
      '.dsh-d2-stage.is-panning .dsh-d2-note{box-shadow:none}',
      '.dsh-d2-hit svg{display:block;width:100%;height:100%}',
      '.dsh-d2-hit path.connection{stroke-width:14px!important}',
      '.dsh-d2-highlight{position:absolute;z-index:2;pointer-events:none;border:2px solid var(--dsw-alias-label-primary,#222);border-radius:4px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12));box-sizing:border-box}',
      '.dsh-d2-highlight.is-selected{border-color:var(--dsw-alias-state-error-primary,#d33);background:transparent;box-shadow:0 0 0 2px var(--dsw-alias-bg-base,#fff) inset}',
      '.dsh-d2-note{position:absolute;z-index:3;transform:translate(var(--dsh-d2-gap,4px),var(--dsh-d2-gap,4px)) scale(var(--dsh-d2-inv,1));transform-origin:0 0;box-sizing:border-box;max-width:190px;padding:4px 9px 4px 8px;border:1px solid var(--d2-accent-line);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1a1a1a);font:12px/1.45 var(--dsw-font,sans-serif);text-align:left;white-space:normal;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word;transition:background .15s ease,border-color .15s ease;box-shadow:0 1px 2px rgba(15,23,42,.05),0 8px 20px -12px rgba(15,23,42,.32)}',
      '.dsh-d2-note:hover{background:var(--d2-accent-soft);border-color:var(--d2-accent-edge)}',
      '.dsh-d2-note.is-active{outline:2px solid var(--d2-accent-line);outline-offset:1px}',
      '.dsh-d2-note.is-dragging{cursor:grabbing;z-index:4}',
      '.dsh-d2-note.is-stale{border-style:dashed;border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c80) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c80) 8%,var(--dsw-alias-bg-layer-1,#fff))}',
      '.dsh-d2-note-stale-tag{display:inline-block;margin-right:4px;padding:0 4px;border-radius:4px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c80) 16%,transparent);color:var(--dsw-alias-state-warn-primary,#c80);font-size:10px;font-weight:600;line-height:1.5;vertical-align:1px}',
      '.dsh-d2-note-warning{margin:0;color:var(--dsw-alias-state-warn-primary,#c80);font-size:12px;line-height:1.5}',
      '.dsh-d2-relink{position:absolute;top:8px;left:50%;z-index:5;display:flex;align-items:center;gap:8px;box-sizing:border-box;max-width:calc(100% - 16px);padding:4px 6px 4px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c80) 45%,transparent);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1a1a1a);font:12px/1.5 var(--dsw-font,sans-serif);text-align:left;white-space:normal;box-shadow:0 1px 2px rgba(15,23,42,.06),0 8px 20px -12px rgba(15,23,42,.3);transform:translateX(-50%)}',
      '.dsh-d2-inline-editor{position:absolute;top:0;left:0;z-index:5;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;width:260px;max-width:calc(100% - 16px);padding:10px;border:1px solid var(--d2-accent-line);border-radius:12px;background:var(--d2-accent-soft);color:var(--dsw-alias-label-primary,#1a1a1a);font:13px/1.55 var(--dsw-font,sans-serif);text-align:left;white-space:normal;box-shadow:0 1px 2px rgba(15,23,42,.04),0 18px 44px -22px rgba(15,23,42,.3);will-change:transform}',
      '.dsh-d2-btn{height:30px;padding:0 12px;border:1px solid var(--d2-line);border-radius:9px;background:transparent;color:var(--dsw-alias-label-primary,#1a1a1a);font:inherit;font-size:12px;line-height:1;cursor:pointer;transition:background .15s ease,border-color .15s ease,color .15s ease}',
      '.dsh-d2-btn:hover:not(:disabled){background:var(--d2-hover)}',
      '.dsh-d2-btn:focus-visible{outline:2px solid var(--d2-accent-line);outline-offset:2px}',
      '.dsh-d2-btn:disabled{opacity:.4;cursor:default}',
      '.dsh-d2-btn.is-primary{border-color:transparent;background:var(--d2-accent);color:var(--dsw-alias-label-primary-inverted,#fff);font-weight:600}',
      '.dsh-d2-btn.is-primary:hover:not(:disabled){background:var(--d2-accent);filter:brightness(1.05)}',
      '.dsh-d2-btn.is-danger{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#c8433c) 28%,transparent);color:var(--dsw-alias-state-error-primary,#c8433c)}',
      '.dsh-d2-btn.is-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#c8433c) 10%,transparent)}',
      '.dsh-d2-inline-editor .dsh-d2-note-actions{align-items:center;justify-content:flex-end;flex-wrap:wrap}',
      '.dsh-d2-note-actions .is-danger{margin-right:auto}',
      '.dsh-d2-image{display:block;max-width:none;height:auto;margin:0;border-radius:var(--dsw-radius-md,12px);user-select:none;-webkit-user-drag:none;pointer-events:none}',
      '.dsh-d2-status{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:100%;height:100%;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,#888);text-align:center}',
      '.dsh-d2-update{position:absolute;top:8px;left:50%;z-index:4;transform:translateX(-50%);margin:0;padding:2px 10px;border-radius:999px;background:var(--dsw-alias-bg-layer-1,#fff);font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#888);white-space:nowrap;box-shadow:0 1px 2px rgba(15,23,42,.06),0 8px 20px -12px rgba(15,23,42,.3);pointer-events:none}',
      '.dsh-d2-error{box-sizing:border-box;margin:8px auto;max-width:720px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));color:var(--dsw-alias-label-primary,#222)}',
      '.dsh-d2-error-title{margin:0 0 6px;font-size:13px;font-weight:600;color:var(--dsw-alias-state-error-primary,#d33)}',
      '.dsh-d2-error-body{margin:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:1.6;white-space:pre-wrap;word-break:break-word}',
      '.dsh-d2-zoom{display:flex;align-items:center;gap:2px;padding:2px 3px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:999px;background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.08));font-size:12px;color:var(--dsw-alias-label-primary,#222)}',
      '.dsh-d2-zoom-button{min-width:24px;height:24px;padding:0 7px;border:0;border-radius:999px;background:transparent;color:inherit;font:inherit;line-height:1;cursor:pointer}',
      '.dsh-d2-zoom-button:hover:not(:disabled){background:var(--dsw-alias-border-l1,rgba(127,127,127,.25))}',
      '.dsh-d2-zoom-button:focus-visible{outline:2px solid var(--dsw-alias-label-primary,#222);outline-offset:1px}',
      '.dsh-d2-zoom-button:disabled{opacity:.4;cursor:default}',
      '.dsh-d2-zoom-button.is-active{background:var(--dsw-alias-bg-base,#fff);font-weight:600}',
      '.dsh-d2-zoom-value{min-width:40px;text-align:center;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary,#888);user-select:none}',
      '.dsh-d2-legend{display:flex;flex-direction:column;align-items:flex-start;gap:2px;box-sizing:border-box;flex:0 1 auto;min-height:0;max-width:100%;padding:3px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.3));border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1a1a1a);font-family:var(--dsw-font,sans-serif);font-size:11px;line-height:1.4;text-align:left;white-space:normal;box-shadow:0 1px 2px rgba(15,23,42,.06),0 8px 20px -12px rgba(15,23,42,.3);user-select:none;-webkit-user-select:none}',
      '.dsh-d2-legend-toggle{display:flex;align-items:center;gap:4px;flex:0 1 auto;min-width:0;max-width:100%;padding:2px 8px 2px 6px;border:0;border-radius:7px;background:transparent;color:inherit;font:inherit;font-weight:600;line-height:1.5;text-align:left;cursor:pointer}',
      '.dsh-d2-legend-toggle:hover{background:var(--d2-hover)}',
      '.dsh-d2-legend-toggle:focus-visible{outline:2px solid var(--d2-accent-line);outline-offset:1px}',
      '.dsh-d2-legend-caret{display:inline-block;width:10px;flex:none;font-size:10px;line-height:1;text-align:center;color:var(--dsw-alias-label-secondary,#888);transition:transform .15s ease}',
      '.dsh-d2-legend-caret.is-open{transform:rotate(90deg)}',
      '.dsh-d2-legend-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-d2-legend-body{min-height:0;max-width:100%;overflow:auto;border-radius:7px}',
      '.dsh-d2-legend-image{display:block;margin:0;max-width:none;height:auto;pointer-events:none;user-select:none;-webkit-user-drag:none}',
      '.dsh-d2-legend-head{display:flex;align-items:center;flex-wrap:wrap;gap:2px 4px;max-width:100%}',
      '.dsh-d2-legend-zoom{display:flex;align-items:center;gap:1px;flex:none}',
      '.dsh-d2-legend-zoom-button{min-width:20px;height:20px;padding:0 5px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,#888);font:inherit;font-size:12px;line-height:1;cursor:pointer}',
      '.dsh-d2-legend-zoom-button:hover:not(:disabled){background:var(--d2-hover);color:var(--dsw-alias-label-primary,#1a1a1a)}',
      '.dsh-d2-legend-zoom-button:focus-visible{outline:2px solid var(--d2-accent-line);outline-offset:1px}',
      '.dsh-d2-legend-zoom-button:disabled{opacity:.4;cursor:default}',
      '.dsh-d2-legend-opacity-value{min-width:30px;padding:0 2px;text-align:center;font-size:10px;line-height:1;color:var(--dsw-alias-label-secondary,#888);font-variant-numeric:tabular-nums;user-select:none}',
      '.dsh-d2-search{display:flex;align-items:center;gap:6px;flex:none;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.25));font-size:12px;color:var(--dsw-alias-label-primary,#222)}',
      '.dsh-d2-search-input{flex:1;min-width:0;box-sizing:border-box;height:26px;padding:0 8px;border:1px solid var(--dsw-alias-border-l1,rgba(127,127,127,.35));border-radius:6px;background:var(--dsw-alias-bg-base,transparent);color:inherit;font:inherit;line-height:1.5;outline:none}',
      '.dsh-d2-search-input:focus{border-color:var(--d2-accent-line)}',
      '.dsh-d2-search-count{flex:none;min-width:44px;text-align:center;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary,#888)}',
      '.dsh-d2-search-hit{position:absolute;z-index:2;pointer-events:none;box-sizing:border-box;border:2px solid var(--dsw-alias-state-warn-primary,#c80);border-radius:4px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c80) 14%,transparent)}',
      '.dsh-d2-search-hit.is-active{border-color:var(--d2-accent);background:color-mix(in srgb,var(--d2-accent) 16%,transparent);box-shadow:0 0 0 2px var(--dsw-alias-bg-base,#fff) inset}',
    ].join('\n');

    function interpolate(template, params) {
      return template.replace(/\{(\w+)\}/g, (match, name) => (
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
      ));
    }

    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function hashText(value) {
      const text = String(value || '');
      let hash = 2166136261;
      for (let index = 0; index < text.length; index++) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
      }
      return (hash >>> 0).toString(36) + '-' + text.length.toString(36);
    }

    function fitAllCamera(vw, vh, natural) {
      const scale = clamp(Math.min((vw - VIEW_EDGE * 2) / natural.w, (vh - VIEW_EDGE * 2) / natural.h), MIN_ZOOM, 1);
      const sw = natural.w * scale;
      const sh = natural.h * scale;
      return {
        scale,
        x: sw <= vw ? (vw - sw) / 2 : VIEW_EDGE,
        y: sh <= vh ? (vh - sh) / 2 : VIEW_EDGE,
      };
    }

    function fitWidthCamera(vw, vh, natural) {
      const scale = clamp((vw - VIEW_EDGE * 2) / natural.w, MIN_ZOOM, MAX_ZOOM);
      const sw = natural.w * scale;
      return clampCamera({
        scale,
        x: sw <= vw - VIEW_EDGE * 2 ? (vw - sw) / 2 : VIEW_EDGE,
        y: VIEW_EDGE,
      }, vw, vh, natural);
    }

    function legendSideFor(boxes, legendW, legendH, vw, vh, natural) {
      const cam = fitWidthCamera(vw, vh, natural);
      if (!cam || !(cam.scale > 0)) return 'left';
      const pad = 8;
      const overlapAt = (leftPx) => {
        const rect = {
          left: (leftPx - cam.x) / cam.scale,
          top: (pad - cam.y) / cam.scale,
          width: legendW / cam.scale,
          height: legendH / cam.scale,
        };
        let area = 0;
        for (const box of boxes) {
          const ix = Math.min(rect.left + rect.width, box.left + box.width) - Math.max(rect.left, box.left);
          const iy = Math.min(rect.top + rect.height, box.top + box.height) - Math.max(rect.top, box.top);
          if (ix > 0 && iy > 0) area += ix * iy;
        }
        return area;
      };
      const left = overlapAt(pad);
      const right = overlapAt(vw - pad - legendW);
      return right + 1e-6 < left ? 'right' : 'left';
    }

    const DIRECTIONS = ['down', 'up', 'right', 'left'];

    function explicitDirection(source) {
      const match = /^direction\s*:\s*(right|left|down|up)\b/m.exec(String(source || ''));
      return match ? match[1] : null;
    }

    function withDirection(source, direction) {
      const text = String(source || '');
      const eol = text.includes('\r\n') ? '\r\n' : '\n';
      const lines = text.split(/\r?\n/);
      const index = lines.findIndex((line) => /^direction\s*:/.test(line));
      if (index >= 0) {
        const rest = /^direction\s*:\s*(?:right|left|down|up)\b(.*)$/.exec(lines[index]);
        lines[index] = 'direction: ' + direction + (rest ? rest[1] : '');
      } else {
        lines.unshift('direction: ' + direction);
      }
      return lines.join(eol);
    }

    function clampCamera(cam, vw, vh, natural) {
      const sw = natural.w * cam.scale;
      const sh = natural.h * cam.scale;
      let x = cam.x;
      let y = cam.y;
      if (sw <= vw - VIEW_EDGE * 2) x = clamp(x, VIEW_EDGE, vw - sw - VIEW_EDGE);
      else x = clamp(x, vw - sw - VIEW_EDGE, VIEW_EDGE);
      if (sh <= vh - VIEW_EDGE * 2) y = clamp(y, VIEW_EDGE, vh - sh - VIEW_EDGE);
      else y = clamp(y, vh - sh - VIEW_EDGE, VIEW_EDGE);
      return { scale: cam.scale, x, y };
    }

    function svgSizeOf(svg) {
      const match = /<svg[^>]*\bviewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/i.exec(svg);
      if (!match) return null;
      const w = Number(match[1]);
      const h = Number(match[2]);
      return w > 0 && h > 0 ? { w, h } : null;
    }

    function parseSvgRoot(svg) {
      try {
        const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
        const root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== 'svg') return null;
        root.querySelectorAll('script,iframe,object,embed,foreignObject').forEach((node) => node.remove());
        root.querySelectorAll('*').forEach((element) => {
          for (const attribute of Array.from(element.attributes)) {
            const name = attribute.name.toLowerCase();
            if (name.startsWith('on')) element.removeAttribute(attribute.name);
            else if ((name === 'href' || name === 'xlink:href') && /^\s*javascript:/i.test(attribute.value)) {
              element.removeAttribute(attribute.name);
            }
          }
        });
        return root;
      } catch {
        return null;
      }
    }

    function sanitizeSvg(svg) {
      const root = parseSvgRoot(svg);
      return root ? new XMLSerializer().serializeToString(root) : null;
    }

    function decodeD2Key(className) {
      if (!className) return '';
      try {
        const binary = atob(className);
        const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
        const decoded = UTF8_DECODER.decode(bytes);
        return decoded && !/[\x00-\x1f\x7f]/.test(decoded) ? decoded : '';
      } catch {
        return '';
      }
    }

    function decodedClassKeys(element) {
      const value = (element.getAttribute && element.getAttribute('class')) || '';
      return value.split(/\s+/).filter(Boolean).map(decodeD2Key).filter(Boolean);
    }

    function legendGroupsOf(root) {
      const containers = [];
      const entries = [];
      root.querySelectorAll('g').forEach((group) => {
        const keys = decodedClassKeys(group);
        if (keys.some((key) => key === 'legend' || key.endsWith('.legend'))) containers.push(group);
        else if (keys.some((key) => /(^|\.)legend\./.test(key))) entries.push(group);
      });
      if (containers.length === 0 || entries.length === 0) return null;
      const all = containers.concat(entries);
      return all.filter((group) => !all.some((other) => other !== group && other.contains(group)));
    }

    function takeLegendTitle(container) {
      if (!container) return '';
      let title = '';
      Array.from(container.children).forEach((child) => {
        if (child.nodeName.toLowerCase() !== 'text') return;
        const text = (child.textContent || '').trim();
        if (!title && text) title = text;
        child.remove();
      });
      return title;
    }

    function legendPanelOf(root) {
      const innerSvg = root.querySelector('svg.d2-svg') || root.querySelector('svg');
      if (!innerSvg) return null;
      const children = Array.from(innerSvg.children);
      const start = children.findIndex((child) => (
        child.nodeName.toLowerCase() === 'rect'
        && !child.getAttribute('class')
        && /drop-shadow/i.test(child.getAttribute('style') || '')
      ));
      if (start === -1) return null;
      const nodes = [];
      for (let index = start; index < children.length; index++) {
        const tag = children[index].nodeName.toLowerCase();
        if (index > start && (tag === 'mask' || tag === 'defs' || tag === 'style' || tag === 'marker' || tag === 'clippath')) break;
        nodes.push(children[index]);
      }
      if (nodes.length < 2) return null;
      const rect = nodes[0];
      const x = Number(rect.getAttribute('x'));
      const y = Number(rect.getAttribute('y'));
      const width = Number(rect.getAttribute('width'));
      const height = Number(rect.getAttribute('height'));
      if (!(width > 0) || !(height > 0)) return null;
      return {
        base: rect,
        nodes: nodes.slice(1),
        box: { x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0, width, height },
      };
    }

    function takePanelTitle(nodes) {
      let title = '';
      for (const node of nodes) {
        if (node.nodeName.toLowerCase() !== 'text') continue;
        if (!/(^|\s)text-bold(\s|$)/.test(node.getAttribute('class') || '')) continue;
        title = (node.textContent || '').trim();
        node.remove();
        break;
      }
      return title;
    }

    function groupBoxInUserSpace(group) {
      let box;
      try {
        box = group.getBBox();
      } catch {
        return null;
      }
      if (!box || !(box.width > 0) || !(box.height > 0)) return null;
      let matrix = null;
      try {
        if (group.transform && group.transform.baseVal && group.transform.baseVal.numberOfItems > 0) {
          const consolidated = group.transform.baseVal.consolidate();
          if (consolidated) matrix = consolidated.matrix;
        }
      } catch {
        matrix = null;
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const px of [box.x, box.x + box.width]) {
        for (const py of [box.y, box.y + box.height]) {
          const x = matrix ? matrix.a * px + matrix.c * py + matrix.e : px;
          const y = matrix ? matrix.b * px + matrix.d * py + matrix.f : py;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }

    async function measureLegendSvg(legendSvg, groups) {
      if (typeof document === 'undefined' || !document.body) return null;
      const probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none';
      document.body.appendChild(probe);
      try {
        probe.appendChild(legendSvg);
        probe.getBoundingClientRect();
        for (const group of groups) {
          try {
            group.getBBox();
          } catch {
            // Keep measuring the remaining groups.
          }
        }
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready.catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 400)),
          ]);
        }
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const group of groups) {
          const box = groupBoxInUserSpace(group);
          if (!box) continue;
          if (box.x < minX) minX = box.x;
          if (box.y < minY) minY = box.y;
          if (box.x + box.width > maxX) maxX = box.x + box.width;
          if (box.y + box.height > maxY) maxY = box.y + box.height;
        }
        if (!Number.isFinite(minX) || !Number.isFinite(minY) || maxX <= minX || maxY <= minY) return null;
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
      } finally {
        probe.remove();
      }
    }

    async function preparePreviewSvg(svg) {
      const root = parseSvgRoot(svg);
      if (!root) return null;
      const innerSvg = root.querySelector('svg.d2-svg') || root.querySelector('svg');
      const scopeClass = innerSvg ? innerSvg.getAttribute('class') : '';
      const makeLegendSvg = () => {
        const legendSvg = document.createElementNS(SVG_NS, 'svg');
        legendSvg.setAttribute('xmlns', SVG_NS);
        if (scopeClass) legendSvg.setAttribute('class', scopeClass);
        root.querySelectorAll('style').forEach((style) => legendSvg.appendChild(style.cloneNode(true)));
        root.querySelectorAll('defs').forEach((defs) => legendSvg.appendChild(defs.cloneNode(true)));
        return legendSvg;
      };
      const groups = legendGroupsOf(root);
      if (groups) {
        const containers = groups.filter((group) => decodedClassKeys(group).some((key) => key === 'legend' || key.endsWith('.legend')));
        let title = '';
        for (const container of containers) {
          const taken = takeLegendTitle(container);
          if (!title && taken) title = taken;
          Array.from(container.children).forEach((child) => {
            if (child.nodeName.toLowerCase() !== 'g') return;
            if ((child.getAttribute('class') || '').split(/\s+/).includes('shape')) child.remove();
          });
        }
        const legendSvg = makeLegendSvg();
        groups.forEach((group) => legendSvg.appendChild(group));
        const box = await measureLegendSvg(legendSvg, groups);
        if (!box) return { main: svg, hit: sanitizeSvg(svg), legend: null };
        const pad = 2;
        const x = Math.floor(box.x - pad);
        const y = Math.floor(box.y - pad);
        const w = Math.ceil(box.x + box.width + pad) - x;
        const h = Math.ceil(box.y + box.height + pad) - y;
        legendSvg.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
        legendSvg.setAttribute('width', String(w));
        legendSvg.setAttribute('height', String(h));
        cropMainSvg(root, await measureMainContentBox(root));
        const main = new XMLSerializer().serializeToString(root);
        const legendSvgText = new XMLSerializer().serializeToString(legendSvg);
        return {
          main,
          hit: main,
          legend: { svg: legendSvgText, w, h, title },
        };
      }
      const panel = legendPanelOf(root);
      if (!panel) return { main: svg, hit: new XMLSerializer().serializeToString(root), legend: null };
      const title = takePanelTitle(panel.nodes);
      const legendSvg = makeLegendSvg();
      panel.nodes.forEach((node) => legendSvg.appendChild(node));
      panel.base.remove();
      const x = Math.floor(panel.box.x);
      const y = Math.floor(panel.box.y);
      const w = Math.ceil(panel.box.width);
      const h = Math.ceil(panel.box.height);
      legendSvg.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
      legendSvg.setAttribute('width', String(w));
      legendSvg.setAttribute('height', String(h));
      cropMainSvg(root, await measureMainContentBox(root));
      const main = new XMLSerializer().serializeToString(root);
      const legendSvgText = new XMLSerializer().serializeToString(legendSvg);
      return {
        main,
        hit: main,
        legend: { svg: legendSvgText, w, h, title },
      };
    }

    async function measureMainContentBox(root) {
      if (typeof document === 'undefined' || !document.body) return null;
      const innerSvg = root.querySelector('svg.d2-svg') || root.querySelector('svg');
      if (!innerSvg) return null;
      const probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none';
      document.body.appendChild(probe);
      try {
        probe.appendChild(root);
        probe.getBoundingClientRect();
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready.catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 400)),
          ]);
        }
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const child of Array.from(innerSvg.children)) {
          const tag = child.nodeName.toLowerCase();
          if (tag !== 'g' && tag !== 'text') continue;
          const box = groupBoxInUserSpace(child);
          if (!box) continue;
          if (box.x < minX) minX = box.x;
          if (box.y < minY) minY = box.y;
          if (box.x + box.width > maxX) maxX = box.x + box.width;
          if (box.y + box.height > maxY) maxY = box.y + box.height;
        }
        if (!Number.isFinite(minX) || !Number.isFinite(minY) || maxX <= minX || maxY <= minY) return null;
        return { minX, minY, maxX, maxY };
      } finally {
        probe.remove();
      }
    }

    function cropMainSvg(root, box) {
      if (!box) return;
      const innerSvg = root.querySelector('svg.d2-svg') || root.querySelector('svg');
      if (!innerSvg) return;
      const pad = 8;
      const x = Math.floor(box.minX - pad);
      const y = Math.floor(box.minY - pad);
      const w = Math.max(1, Math.ceil(box.maxX + pad) - x);
      const h = Math.max(1, Math.ceil(box.maxY + pad) - y);
      innerSvg.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
      innerSvg.setAttribute('width', String(w));
      innerSvg.setAttribute('height', String(h));
      root.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      const background = Array.from(innerSvg.children).find((child) => child.nodeName.toLowerCase() === 'rect');
      if (background) {
        background.setAttribute('x', String(x));
        background.setAttribute('y', String(y));
        background.setAttribute('width', String(w));
        background.setAttribute('height', String(h));
      }
    }

    function d2TargetInfoOf(group) {
      if (!group || group.tagName.toLowerCase() !== 'g') return null;
      const className = (group.getAttribute('class') || '').trim();
      const tokens = className.split(/\s+/).filter(Boolean);
      if (!className || tokens.includes('shape')) return null;
      let hasShape = false;
      let hasConnection = false;
      const texts = [];
      for (const child of group.children) {
        const tag = child.tagName.toLowerCase();
        const childTokens = (child.getAttribute('class') || '').split(/\s+/).filter(Boolean);
        if (tag === 'g' && childTokens.includes('shape')) hasShape = true;
        if (tag === 'path' && childTokens.includes('connection')) hasConnection = true;
        if (tag === 'text') {
          const text = (child.textContent || '').trim();
          if (text) texts.push(text);
        }
      }
      if (!hasShape && !hasConnection) return null;
      const key = decodeD2Key(className) || tokens.map(decodeD2Key).find(Boolean) || '';
      if (!key) return null;
      return {
        element: group,
        key,
        label: texts.join(' / '),
        type: hasConnection ? 'edge' : 'node',
      };
    }

    function d2TargetOf(node, rootSvg) {
      let element = node && node.nodeType === 1 ? node : null;
      while (element && element !== rootSvg) {
        const info = d2TargetInfoOf(element);
        if (info) return info;
        element = element.parentElement;
      }
      return null;
    }

    function rectPercentOf(element, stage) {
      if (!element || !stage) return null;
      const rect = element.getBoundingClientRect();
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      return {
        left: clamp(((rect.left - box.left) / box.width) * 100, 0, 100),
        top: clamp(((rect.top - box.top) / box.height) * 100, 0, 100),
        width: clamp((rect.width / box.width) * 100, 0, 100),
        height: clamp((rect.height / box.height) * 100, 0, 100),
      };
    }

    function round1(value) {
      return Math.round(value * 10) / 10;
    }

    function roundRect(rect) {
      return {
        left: round1(rect.left),
        top: round1(rect.top),
        width: round1(rect.width),
        height: round1(rect.height),
      };
    }

    function collectTargetMap(stage) {
      const map = new Map();
      const rootSvg = stage ? stage.querySelector('.dsh-d2-hit svg') : null;
      if (!rootSvg) return map;
      rootSvg.querySelectorAll('g').forEach((group) => {
        if (group.closest && group.closest('defs, mask, marker')) return;
        const info = d2TargetInfoOf(group);
        if (!info || map.has(info.key)) return;
        const rect = rectPercentOf(info.element, stage);
        if (!rect) return;
        map.set(info.key, {
          key: info.key,
          label: info.label,
          type: info.type,
          rect: roundRect(rect),
        });
      });
      return map;
    }

    function sameTargetMap(left, right) {
      if (left.size !== right.size) return false;
      for (const [key, value] of left) {
        const other = right.get(key);
        if (!other || other.label !== value.label || other.type !== value.type) return false;
        if (other.rect.left !== value.rect.left || other.rect.top !== value.rect.top
          || other.rect.width !== value.rect.width || other.rect.height !== value.rect.height) return false;
      }
      return true;
    }

    function svgTextOf(node) {
      const tspans = node && node.children
        ? Array.from(node.children).filter((child) => child.nodeName.toLowerCase() === 'tspan')
        : [];
      if (tspans.length > 0) {
        return tspans.map((child) => (child.textContent || '').trim()).filter(Boolean).join(' ');
      }
      return (node && node.textContent ? node.textContent : '').replace(/\s+/g, ' ').trim();
    }

    function fileNameOf(resourceAddress) {
      if (!resourceAddress) return '';
      const part = String(resourceAddress).split(/[\\/]/).pop() || '';
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    }

    function isAbsolutePath(path) {
      return /^([A-Za-z]:[\\/]|\/|\\)/.test(String(path || ''));
    }

    function parseFileAddress(address) {
      const prefix = 'dsh-resource://file/';
      const value = String(address || '');
      if (!value.startsWith(prefix)) return null;
      try {
        const end = value.search(/[?#]/);
        const [scope, ...rest] = value.slice(prefix.length, end === -1 ? undefined : end).split('/');
        if (scope === 'session') {
          const [id, ...segments] = rest;
          if (!id || segments.length === 0) return null;
          return { sessionId: decodeURIComponent(id), path: segments.map(decodeURIComponent).join('/') };
        }
        if (scope === 'absolute') {
          const segments = rest.map(decodeURIComponent);
          if (segments.length === 0 || segments[0] === '') return null;
          return { path: segments.join('/') };
        }
      } catch {
        return null;
      }
      return null;
    }

    async function postSave(payload) {
      const response = await fetch(SAVE_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result || result.ok !== true) {
        throw new Error(result && result.error ? String(result.error) : 'HTTP ' + response.status);
      }
    }

    let hostContext = null;

    function chatSessionOf(address) {
      const match = /^dsh-d2-chat:\/\/([^/?#]+)/.exec(String(address || ''));
      if (!match) return null;
      try {
        const id = decodeURIComponent(match[1]);
        return id && id !== 'local' ? id : null;
      } catch {
        return null;
      }
    }

    function hostComposerOf(sessionId) {
      if (!hostContext || !sessionId) return null;
      try {
        const sessions = typeof hostContext.get === 'function' ? hostContext.get('sessions') : null;
        const scope = sessions && typeof sessions.scope === 'function' ? sessions.scope(sessionId) : null;
        if (!scope) return null;
        const conversation = typeof hostContext.get === 'function' ? hostContext.get('conversation') : null;
        if (!conversation || !conversation.input || typeof conversation.input.for !== 'function') return null;
        const input = conversation.input.for(scope);
        return input && typeof input.setDraft === 'function' ? input : null;
      } catch {
        return null;
      }
    }

    function hostComposerSnapshotOf(sessionId) {
      const input = hostComposerOf(sessionId);
      if (!input || !input.state || typeof input.state.getSnapshot !== 'function') return null;
      try {
        const snapshot = input.state.getSnapshot();
        return snapshot && typeof snapshot === 'object' ? snapshot : null;
      } catch {
        return null;
      }
    }

    const composerEntries = new Set();

    function pickComposerEntry(preferredSessionId) {
      let fallback = null;
      for (const entry of composerEntries) {
        if (!entry.actions || typeof entry.actions.setDraft !== 'function') continue;
        if (preferredSessionId && entry.sessionId === preferredSessionId) return entry;
        fallback = entry;
      }
      return fallback;
    }

    const composerBridge = {
      listeners: new Set(),
      emit() {
        composerBridge.listeners.forEach((listener) => {
          try {
            listener();
          } catch {
            // A failing consumer must not block the other listeners.
          }
        });
      },
      subscribe(listener) {
        composerBridge.listeners.add(listener);
        return () => {
          composerBridge.listeners.delete(listener);
        };
      },
      readDraft(sessionId) {
        const entry = pickComposerEntry(sessionId);
        if (entry) return entry.readDraft();
        const snapshot = hostComposerSnapshotOf(sessionId);
        return snapshot && typeof snapshot.draft === 'string' ? snapshot.draft : '';
      },
      readPhase(sessionId) {
        const entry = pickComposerEntry(sessionId);
        if (entry) return entry.readPhase();
        const snapshot = hostComposerSnapshotOf(sessionId);
        return snapshot && typeof snapshot.phase === 'string' ? snapshot.phase : 'plain';
      },
    };

    function ComposerBridge(props) {
      const inputActions = props && props.inputActions;
      const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : null;
      const useInput = props && props.useInput;
      const latest = React.useRef(null);
      const snapshot = typeof useInput === 'function' ? useInput((state) => state) : null;
      if (snapshot) latest.current = snapshot;
      const entryRef = React.useRef(null);
      if (!entryRef.current) {
        entryRef.current = {
          sessionId: null,
          actions: null,
          readDraft: () => '',
          readPhase: () => 'plain',
        };
      }
      const entry = entryRef.current;
      entry.sessionId = sessionId;
      entry.actions = inputActions || null;
      entry.readDraft = () => (latest.current && typeof latest.current.draft === 'string' ? latest.current.draft : '');
      entry.readPhase = () => (latest.current && typeof latest.current.phase === 'string' ? latest.current.phase : 'plain');
      React.useEffect(() => {
        composerEntries.add(entry);
        composerBridge.emit();
        return () => {
          composerEntries.delete(entry);
          composerBridge.emit();
        };
      }, [entry]);
      React.useEffect(() => {
        composerBridge.emit();
      }, [snapshot, inputActions, sessionId]);
      return null;
    }

    function focusComposerInput() {
      try {
        const card = document.querySelector('[data-composer-card]');
        if (card && typeof card.scrollIntoView === 'function') card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const input = document.querySelector('[data-composer-input]');
        if (!input) return false;
        if (typeof input.focus === 'function') input.focus({ preventScroll: true });
        return true;
      } catch {
        return false;
      }
    }

    function annotationsKeyOf(resourceAddress) {
      return 'dsh-d2:annotations:' + String(resourceAddress || '');
    }

    function loadAnnotations(key) {
      try {
        const raw = window.localStorage.getItem(key);
        const list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return [];
        return list
          .filter((item) => item && typeof item.id === 'string' && typeof item.x === 'number' && typeof item.y === 'number')
          .map((item) => ({
            id: item.id,
            x: item.x,
            y: item.y,
            text: typeof item.text === 'string' ? item.text : '',
            ...(item.target && typeof item.target.key === 'string' ? {
              target: {
                key: item.target.key,
                label: typeof item.target.label === 'string' ? item.target.label : '',
                type: item.target.type === 'edge' ? 'edge' : 'node',
                quote: typeof item.target.quote === 'string' ? item.target.quote : '',
              },
            } : {}),
            ...(item.rect && typeof item.rect.left === 'number' ? {
              rect: {
                left: item.rect.left,
                top: item.rect.top,
                width: item.rect.width,
                height: item.rect.height,
              },
            } : {}),
            ...(item.pos && typeof item.pos.x === 'number' && typeof item.pos.y === 'number' ? {
              pos: {
                x: clamp(item.pos.x, 0, 100),
                y: clamp(item.pos.y, 0, 100),
              },
            } : {}),
            ...(item.pinned === true ? { pinned: true } : {}),
          }));
      } catch {
        return [];
      }
    }

    function storeAnnotations(key, list) {
      try {
        window.localStorage.setItem(key, JSON.stringify(list));
      } catch {
        // Storage may be unavailable (private mode or quota); annotations stay in memory.
      }
    }

    function clampLegendPrefs(raw) {
      const scale = Number(raw && raw.scale);
      const opacity = Number(raw && raw.opacity);
      return {
        scale: Number.isFinite(scale) ? clamp(scale, LEGEND_MIN_SCALE, LEGEND_MAX_SCALE) : 1,
        opacity: Number.isFinite(opacity) ? clamp(opacity, LEGEND_MIN_OPACITY, 1) : 1,
      };
    }

    function loadLegendPrefs() {
      try {
        const raw = window.localStorage.getItem(LEGEND_PREFS_KEY);
        return clampLegendPrefs(raw ? JSON.parse(raw) : null);
      } catch {
        return clampLegendPrefs(null);
      }
    }

    function storeLegendPrefs(prefs) {
      try {
        window.localStorage.setItem(LEGEND_PREFS_KEY, JSON.stringify(prefs));
      } catch {
        // Storage may be unavailable (private mode or quota); prefs stay in memory.
      }
    }

    function viewPrefsKeyOf(resourceAddress) {
      return VIEW_PREFS_PREFIX + String(resourceAddress || '');
    }

    function loadViewPrefs(resourceAddress) {
      if (!resourceAddress) return null;
      try {
        const raw = window.localStorage.getItem(viewPrefsKeyOf(resourceAddress));
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object') return null;
        const rawMode = data.mode === 'readable' ? 'width' : data.mode;
        const mode = ['fit', 'width', 'detail', 'manual'].indexOf(rawMode) >= 0 ? rawMode : null;
        if (!mode) return null;
        const scale = Number(data.scale);
        const worldX = Number(data.worldX);
        const worldY = Number(data.worldY);
        const viewDirection = data.viewDirection === 'source' || DIRECTIONS.indexOf(data.viewDirection) >= 0
          ? data.viewDirection
          : (data.followSource ? 'source' : 'down');
        return {
          mode,
          viewDirection,
          scale: Number.isFinite(scale) && scale > 0 ? clamp(scale, MIN_ZOOM, MAX_ZOOM) : null,
          worldX: Number.isFinite(worldX) ? worldX : 0,
          worldY: Number.isFinite(worldY) ? worldY : 0,
        };
      } catch {
        return null;
      }
    }

    function storeViewPrefs(resourceAddress, prefs) {
      if (!resourceAddress) return;
      try {
        window.localStorage.setItem(viewPrefsKeyOf(resourceAddress), JSON.stringify(prefs));
      } catch {
        // Storage may be unavailable (private mode or quota); prefs stay in memory.
      }
    }

    function initialViewState(resourceAddress) {
      const prefs = loadViewPrefs(resourceAddress);
      if (prefs && prefs.mode === 'manual' && prefs.scale) return { mode: 'manual', scale: prefs.scale };
      if (prefs && prefs.mode !== 'manual') return { mode: prefs.mode, scale: prefs.scale || 1 };
      return { mode: 'width', scale: 1 };
    }

    function initialDirectionMode(resourceAddress) {
      const prefs = loadViewPrefs(resourceAddress);
      return prefs ? prefs.viewDirection : 'down';
    }

    const annotationCache = new Map();
    const annotationListeners = new Map();

    function loadSharedAnnotations(key) {
      if (!annotationCache.has(key)) annotationCache.set(key, loadAnnotations(key));
      return annotationCache.get(key);
    }

    function publishAnnotations(key, list) {
      if (annotationCache.get(key) === list) return;
      annotationCache.set(key, list);
      const listeners = annotationListeners.get(key);
      if (listeners) listeners.forEach((listener) => listener(list));
    }

    function subscribeAnnotations(key, listener) {
      let listeners = annotationListeners.get(key);
      if (!listeners) {
        listeners = new Set();
        annotationListeners.set(key, listeners);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) annotationListeners.delete(key);
      };
    }

    const rightbarSupport = { open: null };

    function openD2InRightbar(payload) {
      if (typeof rightbarSupport.open !== 'function') return false;
      try {
        rightbarSupport.open(payload);
        return true;
      } catch {
        return false;
      }
    }

    function notePosOf(item) {
      if (item && item.pos && typeof item.pos.x === 'number' && typeof item.pos.y === 'number') return item.pos;
      if (item && item.rect) {
        return autoPosOf(item.rect);
      }
      return { x: item ? item.x : 0, y: item ? item.y : 0 };
    }

    function autoPosOf(rect, fallback) {
      if (rect && typeof rect.left === 'number' && typeof rect.top === 'number') {
        return {
          x: round1(clamp(rect.left + (rect.width || 0), 0, 100)),
          y: round1(clamp(rect.top + (rect.height || 0), 0, 100)),
        };
      }
      return fallback ? { x: fallback.x, y: fallback.y } : { x: 0, y: 0 };
    }

    function isPinnedNote(item) {
      if (item.pinned === true) return true;
      if (item.pinned === false) return false;
      if (!item.rect || !item.pos) return false;
      const auto = autoPosOf(item.rect);
      return Math.abs(item.pos.x - auto.x) > 0.5 || Math.abs(item.pos.y - auto.y) > 0.5;
    }

    function sameRect(left, right) {
      if (!left || !right) return left === right;
      return left.left === right.left && left.top === right.top
        && left.width === right.width && left.height === right.height;
    }

    function sameAnnotation(left, right) {
      return left.x === right.x && left.y === right.y
        && left.pinned === right.pinned
        && left.pos && right.pos && left.pos.x === right.pos.x && left.pos.y === right.pos.y
        && sameRect(left.rect, right.rect)
        && left.target.key === right.target.key
        && left.target.label === right.target.label
        && left.target.type === right.target.type;
    }

    function reconcileAnnotations(list, targets) {
      let changed = false;
      const next = list.map((item) => {
        if (!item.target || !item.target.key) return item;
        let match = targets.get(item.target.key) || null;
        if (!match && item.target.label) {
          const candidates = [];
          targets.forEach((target) => {
            if (target.label === item.target.label && target.type === item.target.type) candidates.push(target);
          });
          if (candidates.length === 1) match = candidates[0];
        }
        if (!match) return item;
        const pinned = isPinnedNote(item);
        const updated = {
          ...item,
          x: round1(match.rect.left + match.rect.width / 2),
          y: round1(match.rect.top + match.rect.height / 2),
          pos: pinned && item.pos ? item.pos : autoPosOf(match.rect),
          rect: match.rect,
          pinned,
          target: {
            ...item.target,
            key: match.key,
            label: match.label,
            type: match.type,
          },
        };
        if (sameAnnotation(item, updated)) return item;
        changed = true;
        return updated;
      });
      return changed ? next : list;
    }

    function isDarkNow() {
      if (typeof document === 'undefined' || typeof document.body === 'undefined') return false;
      const decided = document.documentElement.style.colorScheme !== '';
      if (decided) return document.body.hasAttribute('data-ds-dark-theme');
      return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function useDarkScheme() {
      const [dark, setDark] = React.useState(isDarkNow);
      React.useEffect(() => {
        const update = () => setDark(isDarkNow());
        update();
        const observer = new MutationObserver(update);
        observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
        const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
        if (media && typeof media.addEventListener === 'function') media.addEventListener('change', update);
        return () => {
          observer.disconnect();
          if (media && typeof media.removeEventListener === 'function') media.removeEventListener('change', update);
        };
      }, []);
      return dark;
    }

    function D2Canvas(props) {
      const { text, colorScheme, resourceAddress, scrollportRef, t, saveFile, canSave, origin, readOnlySource, hideSave, sessionId } = props;
      const chatOrigin = origin === 'chat';
      const sourceReadOnly = Boolean(readOnlySource);
      const saveHidden = Boolean(hideSave);
      const parsedAddress = parseFileAddress(resourceAddress);
      const composerSessionId = sessionId || (parsedAddress && parsedAddress.sessionId) || chatSessionOf(resourceAddress);
      const urlRef = React.useRef(null);
      const legendUrlRef = React.useRef(null);
      const legendBodyIdRef = React.useRef(null);
      const legendPanelRef = React.useRef(null);
      if (!legendBodyIdRef.current) legendBodyIdRef.current = 'dsh-d2-legend-body-' + (++legendSeq);
      const scrollRef = React.useRef(null);
      const imageRef = React.useRef(null);
      const stageRef = React.useRef(null);
      const editorRef = React.useRef(null);
      const dragRef = React.useRef(null);
      const suppressClickRef = React.useRef(false);
      const panRef = React.useRef(null);
      const suppressDoubleClickRef = React.useRef(false);
      const gutterRef = React.useRef(null);
      const zoomValueRef = React.useRef(null);
      const searchInputRef = React.useRef(null);
      const svgRef = React.useRef('');
      const scrollbarRef = React.useRef(null);
      const scrollbarThumbRef = React.useRef(null);
      const hscrollRef = React.useRef(null);
      const hscrollThumbRef = React.useRef(null);
      const viewModeRef = React.useRef('width');
      const directionModeRef = React.useRef('down');
      const directionWrapRef = React.useRef(null);
      const prefsRef = React.useRef(loadViewPrefs(chatOrigin ? '' : resourceAddress));
      const restoredRef = React.useRef(false);
      const persistTimerRef = React.useRef(0);
      const cameraRef = React.useRef({ scale: 1, x: 0, y: 0 });
      const cameraTargetRef = React.useRef(null);
      const zoomRafRef = React.useRef(0);
      const zoomLastRef = React.useRef(0);
      const inertiaRef = React.useRef(0);
      const inertiaStateRef = React.useRef(null);
      const editorAnchorRef = React.useRef(null);
      const naturalRef = React.useRef(null);
      const sizeRef = React.useRef({ w: 0, h: 0 });
      const draftRef = React.useRef(text);
      const savedRef = React.useRef(text);
      const [draft, setDraft] = React.useState(text);
      const [savedText, setSavedText] = React.useState(text);
      const [mode, setMode] = React.useState('preview');
      const [saving, setSaving] = React.useState(false);
      const [saveError, setSaveError] = React.useState(null);
      const [saveNotice, setSaveNotice] = React.useState(null);
      const [externalChanged, setExternalChanged] = React.useState(false);
      const [exportNotice, setExportNotice] = React.useState(null);
      const [state, setState] = React.useState({ status: 'rendering', url: null, error: null });
      const [natural, setNatural] = React.useState(null);
      const [hitMarkup, setHitMarkup] = React.useState(null);
      const [targets, setTargets] = React.useState(null);
      const [legend, setLegend] = React.useState(null);
      const [legendOpen, setLegendOpen] = React.useState(true);
      const [legendSide, setLegendSide] = React.useState('left');
      const [legendPrefs, setLegendPrefs] = React.useState(loadLegendPrefs);
      const legendScale = legendPrefs.scale;
      const legendOpacity = legendPrefs.opacity;
      const updateLegendPrefs = React.useCallback((patch) => {
        setLegendPrefs((previous) => {
          const next = clampLegendPrefs({ ...previous, ...patch });
          storeLegendPrefs(next);
          return next;
        });
      }, []);
      const [view, setView] = React.useState(() => initialViewState(chatOrigin ? '' : resourceAddress));
      const [directionMode, setDirectionMode] = React.useState(() => (chatOrigin ? 'down' : initialDirectionMode(resourceAddress)));
      const [directionOpen, setDirectionOpen] = React.useState(false);
      const [directionThumbs, setDirectionThumbs] = React.useState({ status: 'idle', items: [] });
      const [directionPanelPos, setDirectionPanelPos] = React.useState(null);
      const closeDirectionPicker = React.useCallback(() => {
        setDirectionOpen(false);
        setDirectionThumbs({ status: 'idle', items: [] });
      }, []);
      const toggleDirectionPicker = React.useCallback(() => {
        if (directionOpen) {
          closeDirectionPicker();
          return;
        }
        const wrap = directionWrapRef.current;
        const rect = wrap ? wrap.getBoundingClientRect() : null;
        const vw = window.innerWidth || 1024;
        const vh = window.innerHeight || 768;
        const width = Math.min(480, vw - 16);
        const left = rect ? clamp(rect.right - width, 8, Math.max(8, vw - width - 8)) : 8;
        const top = rect ? rect.bottom + 6 : 8;
        setDirectionPanelPos({ left, top, width, maxHeight: Math.max(160, vh - top - 8) });
        setDirectionThumbs({ status: 'loading', items: [] });
        setDirectionOpen(true);
      }, [directionOpen, closeDirectionPicker]);
      const [viewport, setViewport] = React.useState({ w: 0, h: 0 });
      const annotationKey = annotationsKeyOf(resourceAddress);
      const [annotations, setAnnotations] = React.useState(() => loadSharedAnnotations(annotationKey));
      const [notesOpen, setNotesOpen] = React.useState(false);
      const [pending, setPending] = React.useState(null);
      const [pendingText, setPendingText] = React.useState('');
      const [editingId, setEditingId] = React.useState(null);
      const [editText, setEditText] = React.useState('');
      const [relinkId, setRelinkId] = React.useState(null);
      const [composerNotice, setComposerNotice] = React.useState(null);
      const [writtenIds, setWrittenIds] = React.useState([]);
      const writtenIdsRef = React.useRef(writtenIds);
      writtenIdsRef.current = writtenIds;
      const writtenBlockRef = React.useRef('');
      const sendPhaseRef = React.useRef(false);
      const [panning, setPanning] = React.useState(false);
      const [searchOpen, setSearchOpen] = React.useState(false);
      const [searchQuery, setSearchQuery] = React.useState('');
      const [matches, setMatches] = React.useState([]);
      const [matchIndex, setMatchIndex] = React.useState(0);
      draftRef.current = draft;
      savedRef.current = savedText;
      naturalRef.current = natural;
      viewModeRef.current = view.mode;
      directionModeRef.current = directionMode;

      const replaceUrl = React.useCallback((nextUrl) => {
        if (urlRef.current === nextUrl) return;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = nextUrl;
      }, []);

      const applyLegend = React.useCallback((next) => {
        if (legendUrlRef.current) {
          URL.revokeObjectURL(legendUrlRef.current);
          legendUrlRef.current = null;
        }
        if (!next || typeof next.svg !== 'string') {
          setLegend(null);
          return;
        }
        const legendUrl = URL.createObjectURL(new Blob([next.svg], { type: 'image/svg+xml' }));
        legendUrlRef.current = legendUrl;
        setLegend({ url: legendUrl, w: next.w, h: next.h, title: next.title || '' });
      }, []);

      React.useEffect(() => () => {
        if (urlRef.current) {
          URL.revokeObjectURL(urlRef.current);
          urlRef.current = null;
        }
        if (legendUrlRef.current) {
          URL.revokeObjectURL(legendUrlRef.current);
          legendUrlRef.current = null;
        }
        if (zoomRafRef.current) window.cancelAnimationFrame(zoomRafRef.current);
        if (inertiaRef.current) window.cancelAnimationFrame(inertiaRef.current);
        if (panRef.current && panRef.current.raf) window.cancelAnimationFrame(panRef.current.raf);
        if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
      }, []);

      const setScrollport = React.useCallback((element) => {
        scrollRef.current = element;
        if (typeof scrollportRef === 'function') scrollportRef(element);
      }, [scrollportRef]);

      React.useEffect(() => {
        const element = scrollRef.current;
        if (!element) return undefined;
        const measure = () => {
          const w = element.clientWidth;
          const h = element.clientHeight;
          sizeRef.current = { w, h };
          setViewport((previous) => (previous.w === w && previous.h === h ? previous : { w, h }));
        };
        measure();
        if (typeof ResizeObserver === 'undefined') {
          window.addEventListener('resize', measure);
          return () => window.removeEventListener('resize', measure);
        }
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
      }, [mode]);

      React.useEffect(() => {
        if (text === savedRef.current) {
          setExternalChanged(false);
          return;
        }
        if (draftRef.current !== savedRef.current) {
          setExternalChanged(true);
          return;
        }
        draftRef.current = text;
        savedRef.current = text;
        setDraft(text);
        setSavedText(text);
        setExternalChanged(false);
      }, [text]);

      React.useEffect(() => {
        if (!externalChanged) return;
        if (draftRef.current !== savedRef.current) return;
        if (text === savedRef.current) {
          setExternalChanged(false);
          return;
        }
        draftRef.current = text;
        savedRef.current = text;
        setDraft(text);
        setSavedText(text);
        setExternalChanged(false);
      }, [draft, savedText, externalChanged, text]);

      React.useEffect(() => {
        if (!draft.trim()) {
          replaceUrl(null);
          applyLegend(null);
          svgRef.current = '';
          setState({ status: 'empty', url: null, error: null });
          return undefined;
        }
        if (draft.length > MAX_RENDER_CHARS) {
          replaceUrl(null);
          applyLegend(null);
          svgRef.current = '';
          setState({ status: 'too-large', url: null, error: null });
          return undefined;
        }

        // Opening a diagram renders at once; only unsaved typing in the source
        // editor waits for a pause, so the first paint is not delayed by a debounce.
        const edited = draftRef.current !== savedRef.current;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
          setState((previous) => ({ status: 'rendering', url: previous.url, error: null }));
          try {
            const response = await fetch(RENDER_URL, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({
                source: directionMode === 'source' ? draft : withDirection(draft, directionMode),
                theme: colorScheme,
              }),
              signal: controller.signal,
            });
            const payload = await response.json().catch(() => null);
            if (controller.signal.aborted) return;
            if (!response.ok || !payload || typeof payload.svg !== 'string') {
              const message = payload && payload.error ? String(payload.error) : 'HTTP ' + response.status;
              throw new Error(message);
            }
            let prepared = null;
            try {
              prepared = await preparePreviewSvg(payload.svg);
            } catch {
              prepared = null;
            }
            if (controller.signal.aborted) return;
            const mainSvg = prepared && typeof prepared.main === 'string' ? prepared.main : payload.svg;
            const hitSvg = prepared && typeof prepared.hit === 'string' ? prepared.hit : sanitizeSvg(payload.svg);
            svgRef.current = mainSvg;
            const url = URL.createObjectURL(new Blob([mainSvg], { type: 'image/svg+xml' }));
            if (controller.signal.aborted) {
              URL.revokeObjectURL(url);
              return;
            }
            replaceUrl(url);
            setNatural(svgSizeOf(mainSvg));
            setHitMarkup(hitSvg);
            applyLegend(prepared ? prepared.legend : null);
            setState({ status: 'ready', url, error: null });
          } catch (error) {
            if (controller.signal.aborted) return;
            replaceUrl(null);
            applyLegend(null);
            svgRef.current = '';
            const message = error && error.name === 'TypeError'
              ? t('networkFailed')
              : String(error && error.message ? error.message : error);
            setState({
              status: 'error',
              url: null,
              error: message,
            });
          }
        }, edited ? DEBOUNCE_MS : 0);

        return () => {
          clearTimeout(timer);
          controller.abort();
        };
      }, [draft, colorScheme, directionMode, replaceUrl, applyLegend]);

      React.useEffect(() => {
        if (!directionOpen) return undefined;
        const source = draft;
        if (!source.trim()) {
          setDirectionThumbs({ status: 'error', items: [] });
          return undefined;
        }
        const controller = new AbortController();
        const urls = [];
        let cancelled = false;
        setDirectionThumbs({ status: 'loading', items: [] });
        const variants = [
          { key: 'source', source },
          ...DIRECTIONS.map((dir) => ({ key: dir, source: withDirection(source, dir) })),
        ];
        void (async () => {
          const settled = await Promise.all(variants.map(async (variant) => {
            try {
              const response = await fetch(RENDER_URL, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ source: variant.source, theme: colorScheme }),
                signal: controller.signal,
              });
              const payload = await response.json().catch(() => null);
              if (!response.ok || !payload || typeof payload.svg !== 'string') return { key: variant.key, url: null };
              const url = URL.createObjectURL(new Blob([payload.svg], { type: 'image/svg+xml' }));
              urls.push(url);
              return { key: variant.key, url };
            } catch {
              return { key: variant.key, url: null };
            }
          }));
          if (cancelled) {
            urls.forEach((url) => URL.revokeObjectURL(url));
            return;
          }
          if (settled.every((item) => !item.url)) {
            setDirectionThumbs({ status: 'error', items: [] });
          } else {
            setDirectionThumbs({ status: 'ready', items: settled });
          }
        })();
        return () => {
          cancelled = true;
          controller.abort();
          urls.forEach((url) => URL.revokeObjectURL(url));
        };
      }, [directionOpen, draft, colorScheme]);

      React.useEffect(() => {
        if (!directionOpen) return undefined;
        const onDown = (event) => {
          const wrap = directionWrapRef.current;
          if (wrap && wrap.contains(event.target)) return;
          closeDirectionPicker();
        };
        const onKey = (event) => {
          if (event.key === 'Escape') closeDirectionPicker();
        };
        const onResize = () => closeDirectionPicker();
        document.addEventListener('mousedown', onDown, true);
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', onResize);
        return () => {
          document.removeEventListener('mousedown', onDown, true);
          document.removeEventListener('keydown', onKey);
          window.removeEventListener('resize', onResize);
        };
      }, [directionOpen, closeDirectionPicker]);

      React.useLayoutEffect(() => {
        if (mode !== 'preview' || !state.url || !hitMarkup || annotations.length === 0) {
          setTargets((previous) => (previous === null ? previous : null));
          return;
        }
        const stage = stageRef.current;
        if (!stage) return;
        const map = collectTargetMap(stage);
        setTargets((previous) => (previous && sameTargetMap(previous, map) ? previous : map));
      }, [mode, state.url, hitMarkup, natural, annotations.length]);

      React.useEffect(() => {
        if (!targets) return;
        setAnnotations((previous) => reconcileAnnotations(previous, targets));
      }, [targets]);

      const staleIds = React.useMemo(() => {
        const stale = new Set();
        if (!targets) return stale;
        annotations.forEach((item) => {
          if (item.target && item.target.key && !targets.has(item.target.key)) stale.add(item.id);
        });
        return stale;
      }, [annotations, targets]);

      const dirty = draft !== savedText;

      const save = React.useCallback(async () => {
        if (!saveFile || saving || canSave === false || draftRef.current === savedRef.current) return;
        const snapshot = draftRef.current;
        setSaving(true);
        setSaveError(null);
        setSaveNotice(null);
        try {
          await saveFile(snapshot);
          setSavedText(snapshot);
          setSaveNotice(t('saved'));
          setExternalChanged(false);
        } catch (error) {
          setSaveError(String(error && error.message ? error.message : error));
        } finally {
          setSaving(false);
        }
      }, [saveFile, saving, t]);

      const setDirection = React.useCallback(async (next) => {
        if (saving || !saveFile || canSave === false) return false;
        const current = draftRef.current;
        if (explicitDirection(current) === next) return false;
        const updated = withDirection(current, next);
        if (updated === current) return false;
        setDraft(updated);
        setSaveError(null);
        setSaveNotice(null);
        setSaving(true);
        try {
          await saveFile(updated);
          setSavedText(updated);
          setSaveNotice(t('saved'));
          setExternalChanged(false);
          return true;
        } catch (error) {
          setSaveError(String(error && error.message ? error.message : error));
          return false;
        } finally {
          setSaving(false);
        }
      }, [saving, saveFile, canSave, t]);

      const applyDirectionToSource = React.useCallback(async () => {
        if (directionMode === 'source') return;
        const saved = await setDirection(directionMode);
        if (saved) closeDirectionPicker();
      }, [directionMode, setDirection, closeDirectionPicker]);

      React.useEffect(() => {
        const onKeyDown = (event) => {
          if (hideSave) return;
          if ((event.ctrlKey || event.metaKey) && !event.altKey && String(event.key).toLowerCase() === 's') {
            event.preventDefault();
            void save();
          }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [save, hideSave]);

      React.useEffect(() => {
        if (!dirty) return undefined;
        const onBeforeUnload = (event) => {
          event.preventDefault();
          event.returnValue = '';
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
      }, [dirty]);

      React.useEffect(() => subscribeAnnotations(annotationKey, (list) => setAnnotations(list)), [annotationKey]);

      React.useEffect(() => {
        publishAnnotations(annotationKey, annotations);
        const timer = setTimeout(() => storeAnnotations(annotationKey, annotations), 300);
        return () => clearTimeout(timer);
      }, [annotationKey, annotations]);

      React.useEffect(() => composerBridge.subscribe(() => {
        const block = writtenBlockRef.current;
        const written = writtenIdsRef.current;
        if (!block || written.length === 0) return;
        const hostSnapshot = hostComposerSnapshotOf(composerSessionId);
        const phase = hostSnapshot && typeof hostSnapshot.phase === 'string'
          ? hostSnapshot.phase
          : composerBridge.readPhase(composerSessionId);
        const draft = hostSnapshot && typeof hostSnapshot.draft === 'string'
          ? hostSnapshot.draft
          : (composerBridge.readDraft(composerSessionId) || '');
        const inDraft = draft.indexOf(block) >= 0;
        if (phase !== 'plain') {
          sendPhaseRef.current = true;
          return;
        }
        if (sendPhaseRef.current) {
          sendPhaseRef.current = false;
          if (!inDraft) {
            writtenBlockRef.current = '';
            setWrittenIds([]);
            setAnnotations((previous) => previous.filter((item) => !written.includes(item.id)));
            setEditingId((current) => (current && written.includes(current) ? null : current));
            setComposerNotice(null);
            return;
          }
        }
        if (!inDraft) {
          writtenBlockRef.current = '';
          setWrittenIds([]);
        }
      }), [composerSessionId]);

      const targetFromEvent = (event) => {
        const stage = stageRef.current;
        if (!stage || !hitMarkup) return null;
        const rootSvg = stage.querySelector('.dsh-d2-hit svg');
        if (!rootSvg) return null;
        const target = d2TargetOf(event.target, rootSvg);
        if (!target) return null;
        const rect = rectPercentOf(target.element, stage);
        if (!rect) return null;
        return { key: target.key, label: target.label, type: target.type, rect };
      };

      const openEditor = (item) => {
        setPending(null);
        setPendingText('');
        setEditingId(item.id);
        setEditText(item.text);
        setNotesOpen(true);
        setRelinkId(null);
        setComposerNotice(null);
      };

      const closeEditor = () => {
        setPending(null);
        setPendingText('');
        setEditingId(null);
        setEditText('');
      };

      const startRelink = (id) => {
        closeEditor();
        setRelinkId(id);
        setComposerNotice(null);
      };

      const cancelRelink = () => setRelinkId(null);

      React.useEffect(() => {
        if (!relinkId) return undefined;
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setRelinkId(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [relinkId]);

      React.useEffect(() => {
        if (!pending || pendingText.trim()) return undefined;
        const onDown = (event) => {
          const editor = editorRef.current;
          if (editor && editor.contains(event.target)) return;
          closeEditor();
        };
        document.addEventListener('mousedown', onDown, true);
        return () => document.removeEventListener('mousedown', onDown, true);
      }, [pending, pendingText]);

      const onStageDoubleClick = (event) => {
        if (suppressDoubleClickRef.current) {
          suppressDoubleClickRef.current = false;
          return;
        }
        stopInertia();
        const hit = targetFromEvent(event);
        if (!hit) {
          if (!relinkId) toggleDetail();
          return;
        }
        const quoteFromEvent = () => {
          const clicked = event.target && event.target.tagName && event.target.tagName.toLowerCase() === 'text'
            ? (event.target.textContent || '').trim().slice(0, 160)
            : '';
          const selected = String(window.getSelection ? window.getSelection() : '').trim().slice(0, 160);
          return clicked || selected;
        };
        if (relinkId) {
          const current = annotations.find((item) => item.id === relinkId);
          if (!current) {
            setRelinkId(null);
            return;
          }
          const duplicate = annotations.find((item) => item.id !== current.id && item.target && item.target.key === hit.key);
          if (duplicate) {
            setRelinkId(null);
            setNotesOpen(true);
            setComposerNotice(t('relinkDuplicate'));
            return;
          }
          const pinned = isPinnedNote(current);
          const rect = roundRect(hit.rect);
          const updated = {
            ...current,
            x: round1(rect.left + rect.width / 2),
            y: round1(rect.top + rect.height / 2),
            rect,
            pinned,
            ...(pinned && current.pos ? {} : { pos: autoPosOf(rect) }),
            target: {
              key: hit.key,
              label: hit.label,
              type: hit.type,
              quote: quoteFromEvent() || (current.target ? current.target.quote : ''),
            },
          };
          setAnnotations((previous) => previous.map((item) => (item.id === current.id ? updated : item)));
          setWrittenIds((previous) => previous.filter((value) => value !== current.id));
          setRelinkId(null);
          setNotesOpen(true);
          openEditor(updated);
          return;
        }
        const existing = annotations.find((item) => item.target && item.target.key === hit.key);
        if (existing) {
          openEditor(existing);
          return;
        }
        const quote = quoteFromEvent();
        const stage = stageRef.current;
        let anchor = null;
        if (stage) {
          const box = stage.getBoundingClientRect();
          if (box.width && box.height) {
            anchor = {
              x: Math.round(clamp(((event.clientX - box.left) / box.width) * 100, 0, 100) * 10) / 10,
              y: Math.round(clamp(((event.clientY - box.top) / box.height) * 100, 0, 100) * 10) / 10,
            };
          }
        }
        const x = Math.round((hit.rect.left + hit.rect.width / 2) * 10) / 10;
        const y = Math.round((hit.rect.top + hit.rect.height / 2) * 10) / 10;
        setEditingId(null);
        setEditText('');
        setPending({ ...hit, quote, x, y, anchor });
        setPendingText('');
        setComposerNotice(null);
      };

      const savePending = () => {
        if (!pending) return;
        const text = pendingText.trim();
        if (!text) return;
        const id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const rect = pending.rect;
        const pos = rect ? autoPosOf(rect) : { x: pending.x, y: pending.y };
        setAnnotations((previous) => [...previous, {
          id,
          x: pending.x,
          y: pending.y,
          text,
          pos,
          pinned: false,
          target: {
            key: pending.key,
            label: pending.label,
            type: pending.type,
            quote: pending.quote,
          },
          rect: pending.rect,
        }]);
        setPending(null);
        setPendingText('');
        setComposerNotice(null);
      };

      const saveEditing = () => {
        if (!editingId) return;
        const text = editText.trim();
        if (!text) return;
        updateAnnotation(editingId, text);
        closeEditor();
      };

      const updateAnnotation = (id, text) => {
        setAnnotations((previous) => previous.map((item) => (item.id === id ? { ...item, text } : item)));
        setWrittenIds((previous) => previous.filter((value) => value !== id));
      };

      const deleteAnnotation = (id) => {
        setAnnotations((previous) => previous.filter((item) => item.id !== id));
        setWrittenIds((previous) => previous.filter((value) => value !== id));
        setEditingId((current) => (current === id ? null : current));
        setRelinkId((current) => (current === id ? null : current));
        setComposerNotice(null);
      };

      const onNotePointerDown = (event, item) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        stopInertia();
        const stage = stageRef.current;
        if (!stage) return;
        const box = stage.getBoundingClientRect();
        if (!box.width || !box.height) return;
        dragRef.current = {
          id: item.id,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          box,
          pos: notePosOf(item),
          moved: false,
        };
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture may be unavailable; move events still arrive on the chip.
        }
      };

      const onNotePointerMove = (event) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        drag.moved = true;
        const next = {
          x: Math.round(clamp(drag.pos.x + (dx / drag.box.width) * 100, 0, 100) * 10) / 10,
          y: Math.round(clamp(drag.pos.y + (dy / drag.box.height) * 100, 0, 100) * 10) / 10,
        };
        setAnnotations((previous) => previous.map((item) => (
          item.id === drag.id ? { ...item, pos: next, pinned: true } : item
        )));
      };

      const onNotePointerUp = (event) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        dragRef.current = null;
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // Already released.
        }
        if (drag.moved) {
          suppressClickRef.current = true;
          setTimeout(() => { suppressClickRef.current = false; }, 400);
        }
      };

      const onStagePointerDown = (event) => {
        if (event.button !== 0 && event.button !== 1) return;
        if (event.button === 1) event.preventDefault();
        const target = event.target;
        if (target && typeof target.closest === 'function'
          && target.closest('.dsh-d2-note, .dsh-d2-inline-editor')) return;
        stopZoom();
        stopInertia();
        panRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          cam: { ...cameraRef.current },
          moved: false,
          raf: 0,
          next: null,
          lastX: event.clientX,
          lastY: event.clientY,
          lastT: performance.now(),
          vx: 0,
          vy: 0,
        };
      };

      const onStagePointerMove = (event) => {
        const pan = panRef.current;
        if (!pan || pan.pointerId !== event.pointerId) return;
        const dx = event.clientX - pan.startX;
        const dy = event.clientY - pan.startY;
        if (!pan.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        if (!pan.moved) {
          pan.moved = true;
          setPanning(true);
          beginManual();
          try {
            event.currentTarget.setPointerCapture(pan.pointerId);
          } catch {
            // Pointer capture may be unavailable; dragging still works inside the stage.
          }
        }
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        pan.next = clampCamera({ scale: pan.cam.scale, x: pan.cam.x + dx, y: pan.cam.y + dy }, size.w, size.h, nat);
        const now = performance.now();
        const elapsed = now - pan.lastT;
        if (elapsed > 0) {
          pan.vx = clamp(pan.vx * 0.55 + ((event.clientX - pan.lastX) / elapsed) * 0.45, -3, 3);
          pan.vy = clamp(pan.vy * 0.55 + ((event.clientY - pan.lastY) / elapsed) * 0.45, -3, 3);
          pan.lastX = event.clientX;
          pan.lastY = event.clientY;
          pan.lastT = now;
        }
        if (!pan.raf) {
          pan.raf = window.requestAnimationFrame(() => {
            pan.raf = 0;
            if (panRef.current !== pan || !pan.next) return;
            cameraRef.current = pan.next;
            applyCamera();
          });
        }
      };

      const onStagePointerUp = (event) => {
        const pan = panRef.current;
        if (!pan || pan.pointerId !== event.pointerId) return;
        panRef.current = null;
        if (pan.raf) {
          window.cancelAnimationFrame(pan.raf);
          pan.raf = 0;
        }
        if (pan.moved && pan.next) {
          cameraRef.current = pan.next;
          applyCamera();
        }
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // Already released.
        }
        if (pan.moved) {
          suppressDoubleClickRef.current = true;
          setTimeout(() => { suppressDoubleClickRef.current = false; }, 400);
          const idle = performance.now() - pan.lastT;
          if (idle < 80 && Math.hypot(pan.vx, pan.vy) > 0.08) startInertia(pan.vx, pan.vy);
          setPanning(false);
        }
      };

      const anchorOf = (item, stale) => (
        item && item.target && item.target.label
          ? interpolate(t(stale ? 'anchorMissing' : 'anchorLabel'), { label: item.target.label })
          : item
            ? interpolate(t('anchorPosition'), { x: Math.round(item.x), y: Math.round(item.y) })
            : ''
      );

      const annotationPrompt = () => {
        const parsed = parseFileAddress(resourceAddress);
        const addressPath = isAbsolutePath(resourceAddress) ? String(resourceAddress) : '';
        const file = (parsed && parsed.path) || addressPath || fileNameOf(resourceAddress) || t('title');
        const lines = [interpolate(t(chatOrigin ? 'chatPromptIntro' : 'agentPromptIntro'), { file })];
        annotations.forEach((item, index) => {
          const comment = item.text.trim() || t('annotationEmpty');
          const anchor = anchorOf(item, staleIds.has(item.id));
          lines.push(interpolate(t('agentPromptItem'), {
            index: index + 1,
            anchor,
            comment,
          }));
        });
        return lines.join('\n');
      };

      const fillComposer = () => {
        if (annotations.length === 0) return;
        const entry = pickComposerEntry(composerSessionId);
        const actions = entry ? entry.actions : null;
        const hostInput = hostComposerOf(composerSessionId);
        const hostSnapshot = hostComposerSnapshotOf(composerSessionId);
        const canHost = Boolean(hostInput && typeof hostInput.setDraft === 'function');
        const canActions = Boolean(actions && typeof actions.setDraft === 'function');
        if (!canHost && !canActions) {
          setComposerNotice(t('composerUnavailable'));
          return;
        }
        const block = annotationPrompt();
        const draft = hostSnapshot && typeof hostSnapshot.draft === 'string'
          ? hostSnapshot.draft
          : (entry ? entry.readDraft() || '' : '');
        let base = draft;
        const previous = writtenBlockRef.current;
        if (previous) {
          const at = base.indexOf(previous);
          if (at >= 0) base = base.slice(0, at) + base.slice(at + previous.length);
        }
        base = base.replace(/\s+$/, '');
        const next = base.trim() === '' ? block : base + '\n\n' + block;
        let filled = false;
        if (canHost) {
          try {
            hostInput.setDraft(next);
            filled = true;
          } catch {
            filled = false;
          }
        }
        if (!filled && canActions) {
          try {
            actions.setDraft(next);
            filled = true;
          } catch {
            filled = false;
          }
        }
        if (!filled) {
          setComposerNotice(t('composerUnavailable'));
          return;
        }
        writtenBlockRef.current = block;
        sendPhaseRef.current = false;
        setWrittenIds(annotations.map((item) => item.id));
        if (canHost && typeof hostInput.focus === 'function') {
          try {
            hostInput.focus();
          } catch {
            // The mounted input fallback below still tries to focus the composer.
          }
        }
        focusComposerInput();
        setComposerNotice(null);
      };

      const copyAnnotations = async () => {
        if (annotations.length === 0) return;
        try {
          await navigator.clipboard.writeText(annotationPrompt());
          setComposerNotice(t('copiedSummary'));
        } catch {
          setComposerNotice(t('copyFailed'));
        }
      };

      const exportName = (ext) => {
        const raw = chatOrigin ? '' : fileNameOf(resourceAddress);
        const base = raw.replace(/\.d2$/i, '') || 'diagram';
        return base + '.' + ext;
      };

      const downloadUrl = (url, name) => {
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
      };

      const exportDiagram = async (format) => {
        const svg = svgRef.current;
        if (!svg) return;
        setExportNotice(null);
        try {
          if (format === 'svg') {
            const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
            downloadUrl(url, exportName('svg'));
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            return;
          }
          const size = svgSizeOf(svg) || naturalRef.current || { w: 1, h: 1 };
          const longest = Math.max(size.w, size.h, 1);
          const factor = Math.max(0.1, Math.min(2, 8192 / longest));
          const width = Math.max(1, Math.round(size.w * factor));
          const height = Math.max(1, Math.round(size.h * factor));
          const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
          try {
            const image = await new Promise((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = () => reject(new Error('SVG decode failed'));
              img.src = url;
            });
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('canvas unavailable');
            ctx.drawImage(image, 0, 0, width, height);
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
            if (!blob) throw new Error('PNG encoding failed');
            const pngUrl = URL.createObjectURL(blob);
            downloadUrl(pngUrl, exportName('png'));
            setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
          } finally {
            URL.revokeObjectURL(url);
          }
        } catch (error) {
          setExportNotice(t('exportFailed') + ': ' + String(error && error.message ? error.message : error));
        }
      };

      React.useEffect(() => {
        if (!exportNotice) return undefined;
        const timer = setTimeout(() => setExportNotice(null), 5000);
        return () => clearTimeout(timer);
      }, [exportNotice]);

      const clearStaleAnnotations = () => {
        if (staleIds.size === 0) return;
        setAnnotations((previous) => previous.filter((item) => !staleIds.has(item.id)));
        setWrittenIds((previous) => previous.filter((id) => !staleIds.has(id)));
        setEditingId((current) => (current && staleIds.has(current) ? null : current));
        setRelinkId((current) => (current && staleIds.has(current) ? null : current));
        setComposerNotice(null);
      };

      const onEditorKeyDown = (event) => {
        if (event.currentTarget.readOnly) return;
        if (event.key !== 'Tab' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        const element = event.currentTarget;
        const start = element.selectionStart;
        const end = element.selectionEnd;
        const next = draft.slice(0, start) + '  ' + draft.slice(end);
        setDraft(next);
        setSaveNotice(null);
        setSaveError(null);
        requestAnimationFrame(() => {
          element.selectionStart = start + 2;
          element.selectionEnd = start + 2;
        });
      };

      const onEditorScroll = (event) => {
        if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
      };

      const ready = Boolean(natural && viewport.w > 0 && viewport.h > 0);
      const fitAllScale = ready ? fitAllCamera(viewport.w, viewport.h, natural).scale : 1;
      const fitWidthScale = ready ? fitWidthCamera(viewport.w, viewport.h, natural).scale : 1;
      const detailScale = clamp(DETAIL_SCALE, MIN_ZOOM, MAX_ZOOM);
      const scale = view.mode === 'manual'
        ? view.scale
        : view.mode === 'fit'
          ? fitAllScale
          : view.mode === 'detail'
            ? detailScale
            : fitWidthScale;
      const percent = Math.max(1, Math.round(scale * 100));

      const positionEditor = React.useCallback(() => {
        const editor = editorRef.current;
        const anchor = editorAnchorRef.current;
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!editor || !anchor || !nat || !size.w || !size.h) return;
        const cam = cameraRef.current;
        const px = cam.x + (anchor.x / 100) * nat.w * cam.scale;
        const py = cam.y + (anchor.y / 100) * nat.h * cam.scale;
        const width = editor.offsetWidth || 264;
        const height = editor.offsetHeight || 160;
        const left = clamp(px > size.w - width - 24 ? px - width - 10 : px + 10, 8, Math.max(8, size.w - width - 8));
        const top = clamp(py + 8, 8, Math.max(8, size.h - height - 8));
        editor.style.transform = 'translate3d(' + left.toFixed(1) + 'px,' + top.toFixed(1) + 'px,0)';
      }, []);

      const schedulePersist = React.useCallback(() => {
        if (chatOrigin || !resourceAddress) return;
        if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
        persistTimerRef.current = window.setTimeout(() => {
          persistTimerRef.current = 0;
          const nat = naturalRef.current;
          const cam = cameraRef.current;
          if (!nat || !cam || !(cam.scale > 0)) return;
          storeViewPrefs(resourceAddress, {
            mode: viewModeRef.current,
            viewDirection: directionModeRef.current,
            scale: cam.scale,
            worldX: -cam.x / cam.scale,
            worldY: -cam.y / cam.scale,
          });
        }, 250);
      }, [chatOrigin, resourceAddress]);

      const applyCamera = React.useCallback(() => {
        const cam = cameraRef.current;
        const stage = stageRef.current;
        if (stage) {
          stage.style.transform = 'translate3d(' + cam.x.toFixed(2) + 'px,' + cam.y.toFixed(2) + 'px,0) scale(' + cam.scale.toFixed(5) + ')';
          const inv = String(1 / cam.scale);
          if (stage.style.getPropertyValue('--dsh-d2-inv') !== inv) stage.style.setProperty('--dsh-d2-inv', inv);
          const gap = (4 / cam.scale).toFixed(2) + 'px';
          if (stage.style.getPropertyValue('--dsh-d2-gap') !== gap) stage.style.setProperty('--dsh-d2-gap', gap);
        }
        const rail = scrollbarRef.current;
        const thumb = scrollbarThumbRef.current;
        if (rail && thumb) {
          const nat = naturalRef.current;
          const size = sizeRef.current;
          const totalH = nat ? nat.h * cam.scale : 0;
          if (nat && size.h > 0 && totalH > size.h - VIEW_EDGE * 2) {
            rail.style.display = 'block';
            const trackH = Math.max(1, size.h - 16);
            const thumbH = Math.max(24, Math.min(trackH, trackH * size.h / totalH));
            const minY = size.h - totalH - VIEW_EDGE;
            const maxY = VIEW_EDGE;
            const frac = maxY > minY ? clamp((maxY - cam.y) / (maxY - minY), 0, 1) : 0;
            thumb.style.height = thumbH.toFixed(1) + 'px';
            thumb.style.transform = 'translateY(' + (8 + frac * (trackH - thumbH)).toFixed(1) + 'px)';
          } else {
            rail.style.display = 'none';
          }
        }
        const hRail = hscrollRef.current;
        const hThumb = hscrollThumbRef.current;
        if (hRail && hThumb) {
          const nat = naturalRef.current;
          const size = sizeRef.current;
          const totalW = nat ? nat.w * cam.scale : 0;
          if (nat && size.w > 0 && totalW > size.w - VIEW_EDGE * 2) {
            hRail.style.display = 'block';
            const trackW = Math.max(1, size.w - 32);
            const thumbW = Math.max(24, Math.min(trackW, trackW * size.w / totalW));
            const minX = size.w - totalW - VIEW_EDGE;
            const maxX = VIEW_EDGE;
            const frac = maxX > minX ? clamp((maxX - cam.x) / (maxX - minX), 0, 1) : 0;
            hThumb.style.width = thumbW.toFixed(1) + 'px';
            hThumb.style.transform = 'translateX(' + (8 + frac * (trackW - thumbW)).toFixed(1) + 'px)';
          } else {
            hRail.style.display = 'none';
          }
        }
        const label = Math.max(1, Math.round(cam.scale * 100)) + '%';
        if (zoomValueRef.current && zoomValueRef.current.textContent !== label) {
          zoomValueRef.current.textContent = label;
        }
        positionEditor();
        schedulePersist();
      }, [positionEditor, schedulePersist]);

      React.useLayoutEffect(() => {
        const editing = annotations.find((item) => item.id === editingId);
        editorAnchorRef.current = pending
          ? (pending.anchor || { x: pending.x, y: pending.y })
          : editing ? notePosOf(editing) : null;
        positionEditor();
      }, [annotations, pending, editingId, pendingText, editText, mode, positionEditor]);

      const commitZoom = React.useCallback(() => {
        const nextScale = cameraRef.current.scale;
        setView((previous) => (
          previous.mode === 'manual' && Math.abs(previous.scale - nextScale) < 0.0005
            ? previous
            : { mode: 'manual', scale: nextScale }
        ));
      }, []);

      const beginManual = React.useCallback(() => {
        setView((previous) => (previous.mode === 'manual' ? previous : { mode: 'manual', scale: cameraRef.current.scale }));
      }, []);

      const stopInertia = React.useCallback(() => {
        if (inertiaRef.current) {
          window.cancelAnimationFrame(inertiaRef.current);
          inertiaRef.current = 0;
        }
        inertiaStateRef.current = null;
      }, []);

      const startInertia = React.useCallback((vx, vy) => {
        stopInertia();
        inertiaStateRef.current = { vx, vy, last: performance.now() };
        const step = (now) => {
          const motion = inertiaStateRef.current;
          if (!motion) return;
          const nat = naturalRef.current;
          const size = sizeRef.current;
          if (!nat || !size.w || !size.h) {
            inertiaStateRef.current = null;
            inertiaRef.current = 0;
            return;
          }
          const dt = clamp(now - motion.last, 1, 34);
          motion.last = now;
          const cam = cameraRef.current;
          const rawX = cam.x + motion.vx * dt;
          const rawY = cam.y + motion.vy * dt;
          const next = clampCamera({ scale: cam.scale, x: rawX, y: rawY }, size.w, size.h, nat);
          cameraRef.current = next;
          applyCamera();
          if (Math.abs(next.x - rawX) > 0.5) motion.vx = 0;
          if (Math.abs(next.y - rawY) > 0.5) motion.vy = 0;
          const decay = Math.exp(-dt / 280);
          motion.vx *= decay;
          motion.vy *= decay;
          if (Math.abs(motion.vx) + Math.abs(motion.vy) < 0.02) {
            inertiaStateRef.current = null;
            inertiaRef.current = 0;
            return;
          }
          inertiaRef.current = window.requestAnimationFrame(step);
        };
        inertiaRef.current = window.requestAnimationFrame(step);
      }, [applyCamera, stopInertia]);

      const stepZoom = React.useCallback((now) => {
        const target = cameraTargetRef.current;
        if (!target) {
          zoomRafRef.current = 0;
          return;
        }
        const last = zoomLastRef.current || now;
        const dt = clamp(now - last, 1, 50);
        zoomLastRef.current = now;
        const cam = cameraRef.current;
        const k = 1 - Math.exp(-dt / 45);
        const next = {
          scale: cam.scale + (target.scale - cam.scale) * k,
          x: cam.x + (target.x - cam.x) * k,
          y: cam.y + (target.y - cam.y) * k,
        };
        const done = Math.abs(target.scale - next.scale) <= target.scale * 0.002
          && Math.abs(target.x - next.x) <= 0.3
          && Math.abs(target.y - next.y) <= 0.3;
        cameraRef.current = done ? target : next;
        applyCamera();
        if (done) {
          cameraTargetRef.current = null;
          zoomRafRef.current = 0;
          commitZoom();
        } else {
          zoomRafRef.current = window.requestAnimationFrame(stepZoom);
        }
      }, [applyCamera, commitZoom]);

      const stopZoom = React.useCallback(() => {
        if (zoomRafRef.current) {
          window.cancelAnimationFrame(zoomRafRef.current);
          zoomRafRef.current = 0;
        }
        if (cameraTargetRef.current) {
          cameraTargetRef.current = null;
          commitZoom();
        }
      }, [commitZoom]);

      const runZoom = React.useCallback((target) => {
        cameraTargetRef.current = target;
        if (!zoomRafRef.current) {
          zoomLastRef.current = 0;
          zoomRafRef.current = window.requestAnimationFrame(stepZoom);
        }
      }, [stepZoom]);

      const zoomAt = React.useCallback((factor, sx, sy) => {
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        const base = cameraTargetRef.current || cameraRef.current;
        const nextScale = clamp(base.scale * factor, MIN_ZOOM, MAX_ZOOM);
        if (Math.abs(nextScale - base.scale) < 1e-6) return;
        const worldX = (sx - base.x) / base.scale;
        const worldY = (sy - base.y) / base.scale;
        const target = clampCamera({
          scale: nextScale,
          x: sx - worldX * nextScale,
          y: sy - worldY * nextScale,
        }, size.w, size.h, nat);
        stopInertia();
        beginManual();
        runZoom(target);
      }, [beginManual, runZoom, stopInertia]);

      const zoomBy = React.useCallback((factor) => {
        const size = sizeRef.current;
        zoomAt(factor, size.w / 2, size.h / 2);
      }, [zoomAt]);

      const fitView = React.useCallback(() => {
        stopZoom();
        stopInertia();
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        const cam = fitAllCamera(size.w, size.h, nat);
        cameraRef.current = cam;
        applyCamera();
        setView({ mode: 'fit', scale: cam.scale });
      }, [applyCamera, stopInertia, stopZoom]);

      const fitWidthView = React.useCallback(() => {
        stopZoom();
        stopInertia();
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        const cam = fitWidthCamera(size.w, size.h, nat);
        cameraRef.current = cam;
        applyCamera();
        setView({ mode: 'width', scale: cam.scale });
      }, [applyCamera, stopInertia, stopZoom]);

      const detailView = React.useCallback(() => {
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        if (viewModeRef.current !== 'detail' && fitWidthCamera(size.w, size.h, nat).scale >= DETAIL_SCALE - 0.001) return;
        stopZoom();
        stopInertia();
        const base = cameraRef.current;
        const worldCx = (size.w / 2 - base.x) / base.scale;
        const worldCy = (size.h / 2 - base.y) / base.scale;
        const nextScale = clamp(DETAIL_SCALE, MIN_ZOOM, MAX_ZOOM);
        const cam = clampCamera({
          scale: nextScale,
          x: size.w / 2 - worldCx * nextScale,
          y: size.h / 2 - worldCy * nextScale,
        }, size.w, size.h, nat);
        cameraRef.current = cam;
        applyCamera();
        setView({ mode: 'detail', scale: cam.scale });
      }, [applyCamera, stopInertia, stopZoom]);

      const toggleDetail = React.useCallback(() => {
        if (viewModeRef.current === 'detail') {
          fitWidthView();
          return;
        }
        detailView();
      }, [detailView, fitWidthView]);

      const panBy = React.useCallback((dx, dy) => {
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        stopZoom();
        stopInertia();
        const base = cameraRef.current;
        const target = clampCamera({
          scale: base.scale,
          x: base.x + dx,
          y: base.y + dy,
        }, size.w, size.h, nat);
        beginManual();
        runZoom(target);
      }, [beginManual, runZoom, stopInertia, stopZoom]);

      const scrollByWheel = React.useCallback((dx, dy) => {
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h) return;
        stopZoom();
        stopInertia();
        const base = cameraRef.current;
        const target = clampCamera({
          scale: base.scale,
          x: base.x - dx,
          y: base.y - dy,
        }, size.w, size.h, nat);
        if (target.x === base.x && target.y === base.y) return;
        cameraRef.current = target;
        applyCamera();
      }, [applyCamera, stopInertia, stopZoom]);

      const onScrollbarPointerDown = (event) => {
        if (event.button !== 0) return;
        const rail = scrollbarRef.current;
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!rail || !nat || !size.w || !size.h) return;
        const baseScale = cameraRef.current.scale;
        const totalH = nat.h * baseScale;
        if (totalH <= size.h - VIEW_EDGE * 2) return;
        event.preventDefault();
        event.stopPropagation();
        stopZoom();
        stopInertia();
        beginManual();
        if (scrollbarThumbRef.current) scrollbarThumbRef.current.classList.add('is-dragging');
        const box = rail.getBoundingClientRect();
        const trackH = Math.max(1, size.h - 16);
        const thumbH = Math.max(24, Math.min(trackH, trackH * size.h / totalH));
        const minY = size.h - totalH - VIEW_EDGE;
        const maxY = VIEW_EDGE;
        const applyAt = (clientY) => {
          const offset = clamp(clientY - box.top - 8 - thumbH / 2, 0, Math.max(0, trackH - thumbH));
          const frac = trackH - thumbH > 0 ? offset / (trackH - thumbH) : 0;
          const y = maxY - frac * (maxY - minY);
          cameraRef.current = clampCamera({
            scale: baseScale,
            x: cameraRef.current.x,
            y,
          }, size.w, size.h, nat);
          applyCamera();
        };
        const onMove = (ev) => {
          ev.preventDefault();
          applyAt(ev.clientY);
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          if (scrollbarThumbRef.current) scrollbarThumbRef.current.classList.remove('is-dragging');
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        applyAt(event.clientY);
      };

      const onHorizontalScrollbarPointerDown = (event) => {
        if (event.button !== 0) return;
        const rail = hscrollRef.current;
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!rail || !nat || !size.w || !size.h) return;
        const baseScale = cameraRef.current.scale;
        const totalW = nat.w * baseScale;
        if (totalW <= size.w - VIEW_EDGE * 2) return;
        event.preventDefault();
        event.stopPropagation();
        stopZoom();
        stopInertia();
        beginManual();
        if (hscrollThumbRef.current) hscrollThumbRef.current.classList.add('is-dragging');
        const box = rail.getBoundingClientRect();
        const trackW = Math.max(1, size.w - 32);
        const thumbW = Math.max(24, Math.min(trackW, trackW * size.w / totalW));
        const minX = size.w - totalW - VIEW_EDGE;
        const maxX = VIEW_EDGE;
        const applyAt = (clientX) => {
          const offset = clamp(clientX - box.left - 8 - thumbW / 2, 0, Math.max(0, trackW - thumbW));
          const frac = trackW - thumbW > 0 ? offset / (trackW - thumbW) : 0;
          const x = maxX - frac * (maxX - minX);
          cameraRef.current = clampCamera({
            scale: baseScale,
            x,
            y: cameraRef.current.y,
          }, size.w, size.h, nat);
          applyCamera();
        };
        const onMove = (ev) => {
          ev.preventDefault();
          applyAt(ev.clientX);
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          if (hscrollThumbRef.current) hscrollThumbRef.current.classList.remove('is-dragging');
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        applyAt(event.clientX);
      };

      const focusRect = React.useCallback((rect) => {
        const nat = naturalRef.current;
        const size = sizeRef.current;
        if (!nat || !size.w || !size.h || !rect) return;
        const scale = cameraRef.current.scale;
        const px = ((rect.left + rect.width / 2) / 100) * nat.w;
        const py = ((rect.top + rect.height / 2) / 100) * nat.h;
        const target = clampCamera({
          scale,
          x: size.w / 2 - px * scale,
          y: size.h / 2 - py * scale,
        }, size.w, size.h, nat);
        stopInertia();
        beginManual();
        runZoom(target);
      }, [beginManual, runZoom, stopInertia]);

      const collectTextMatches = React.useCallback((query) => {
        const stage = stageRef.current;
        const rootSvg = stage ? stage.querySelector('.dsh-d2-hit svg') : null;
        const needle = String(query || '').trim().toLowerCase();
        if (!stage || !rootSvg || !needle) return [];
        const found = [];
        rootSvg.querySelectorAll('text').forEach((node) => {
          if (node.closest && node.closest('defs, mask, marker')) return;
          const text = svgTextOf(node);
          if (!text || text.toLowerCase().indexOf(needle) === -1) return;
          const rect = rectPercentOf(node, stage);
          if (rect) found.push(rect);
        });
        return found;
      }, []);

      const openSearch = React.useCallback(() => {
        setSearchOpen(true);
        requestAnimationFrame(() => {
          const input = searchInputRef.current;
          if (!input) return;
          input.focus();
          if (typeof input.select === 'function') input.select();
        });
      }, []);

      const closeSearch = React.useCallback(() => {
        setSearchOpen(false);
        setSearchQuery('');
      }, []);

      React.useEffect(() => {
        if (!searchOpen || mode !== 'preview' || !state.url) {
          setMatches((previous) => (previous.length === 0 ? previous : []));
          setMatchIndex((previous) => (previous === 0 ? previous : 0));
          return;
        }
        const found = collectTextMatches(searchQuery);
        setMatches(found);
        setMatchIndex(0);
        if (found.length > 0) focusRect(found[0]);
      }, [searchOpen, searchQuery, hitMarkup, mode, state.url, collectTextMatches, focusRect]);

      const stepMatch = (delta) => {
        if (matches.length === 0) return;
        const next = (matchIndex + delta + matches.length) % matches.length;
        setMatchIndex(next);
        focusRect(matches[next]);
      };

      React.useLayoutEffect(() => {
        naturalRef.current = natural;
        if (!natural || !viewport.w || !viewport.h) return;
        const vw = viewport.w;
        const vh = viewport.h;
        const prefs = prefsRef.current;
        const first = !restoredRef.current;
        if (view.mode === 'width') {
          const prev = cameraRef.current;
          const worldY = prev.scale > 0 ? -prev.y / prev.scale : 0;
          let cam = fitWidthCamera(vw, vh, natural);
          if (first && prefs && prefs.mode === 'width') {
            cam = clampCamera({ ...cam, y: -prefs.worldY * cam.scale }, vw, vh, natural);
          } else {
            cam = clampCamera({ ...cam, y: -worldY * cam.scale }, vw, vh, natural);
          }
          cameraRef.current = cam;
        } else if (view.mode === 'fit') {
          cameraRef.current = fitAllCamera(vw, vh, natural);
        } else if (view.mode === 'detail') {
          if (first && prefs && prefs.mode === 'detail' && prefs.scale) {
            const savedScale = clamp(prefs.scale, MIN_ZOOM, MAX_ZOOM);
            cameraRef.current = clampCamera({
              scale: savedScale,
              x: -prefs.worldX * savedScale,
              y: -prefs.worldY * savedScale,
            }, vw, vh, natural);
          } else {
            cameraRef.current = clampCamera(cameraRef.current, vw, vh, natural);
          }
        } else if (first && prefs && prefs.mode === 'manual' && prefs.scale) {
          const savedScale = clamp(prefs.scale, MIN_ZOOM, MAX_ZOOM);
          cameraRef.current = clampCamera({
            scale: savedScale,
            x: -prefs.worldX * savedScale,
            y: -prefs.worldY * savedScale,
          }, vw, vh, natural);
        } else {
          cameraRef.current = clampCamera(cameraRef.current, vw, vh, natural);
        }
        restoredRef.current = true;
        applyCamera();
      }, [natural, viewport.w, viewport.h, view.mode, mode, state.url, hitMarkup, text, applyCamera]);

      React.useEffect(() => {
        if (mode !== 'preview' || !state.url || !natural || !legend || !legendOpen) return;
        if (!(viewport.w > 0 && viewport.h > 0)) return;
        const stage = stageRef.current;
        const panel = legendPanelRef.current;
        if (!stage || !panel) return;
        const rootSvg = stage.querySelector('.dsh-d2-hit svg');
        if (!rootSvg) return;
        let stageRect;
        let panelRect;
        try {
          stageRect = stage.getBoundingClientRect();
          panelRect = panel.getBoundingClientRect();
        } catch {
          return;
        }
        if (!(stageRect.width > 0 && stageRect.height > 0)) return;
        const scale = stageRect.width / natural.w;
        if (!(scale > 0)) return;
        const legendW = panelRect.width;
        const legendH = panelRect.height;
        if (!(legendW > 0 && legendH > 0)) return;
        const boxes = [];
        rootSvg.querySelectorAll('rect, ellipse, polygon, circle, text').forEach((node) => {
          if (node.closest && node.closest('defs, mask, marker, clipPath, style, symbol, pattern')) return;
          let rect;
          try {
            rect = node.getBoundingClientRect();
          } catch {
            return;
          }
          if (!(rect.width > 0 && rect.height > 0)) return;
          const box = {
            left: (rect.left - stageRect.left) / scale,
            top: (rect.top - stageRect.top) / scale,
            width: rect.width / scale,
            height: rect.height / scale,
          };
          if (box.width >= natural.w * 0.95 && box.height >= natural.h * 0.95) return;
          boxes.push(box);
        });
        if (boxes.length === 0) return;
        setLegendSide(legendSideFor(boxes, legendW, legendH, viewport.w, viewport.h, natural));
      }, [mode, state.url, natural, hitMarkup, legend, legendScale, legendOpen, viewport.w, viewport.h]);

      React.useEffect(() => {
        const element = scrollRef.current;
        if (!element) return undefined;
        const onWheel = (event) => {
          event.preventDefault();
          const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
          if (event.ctrlKey || event.metaKey) {
            const delta = event.deltaY * unit;
            if (!delta) return;
            const box = element.getBoundingClientRect();
            const factor = clamp(Math.exp(-delta * 0.0014), 0.6, 1.6);
            zoomAt(factor, event.clientX - box.left, event.clientY - box.top);
            return;
          }
          const dx = (event.deltaX + (event.shiftKey ? event.deltaY : 0)) * unit;
          const dy = event.shiftKey ? 0 : event.deltaY * unit;
          if (!dx && !dy) return;
          scrollByWheel(dx, dy);
        };
        element.addEventListener('wheel', onWheel, { passive: false });
        return () => element.removeEventListener('wheel', onWheel);
      }, [zoomAt, scrollByWheel, mode, state.url]);

      React.useEffect(() => {
        const onKeyDown = (event) => {
          if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
          if (mode !== 'preview' || !state.url) return;
          if (event.key === '=' || event.key === '+') {
            event.preventDefault();
            zoomBy(ZOOM_STEP);
          } else if (event.key === '-' || event.key === '_') {
            event.preventDefault();
            zoomBy(1 / ZOOM_STEP);
          } else if (event.key === '0') {
            event.preventDefault();
            fitView();
          } else if (String(event.key).toLowerCase() === 'f') {
            event.preventDefault();
            openSearch();
          }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [zoomBy, fitView, openSearch, mode, state.url]);

      React.useEffect(() => {
        const onKeyDown = (event) => {
          if (mode !== 'preview' || !state.url) return;
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          const target = event.target;
          const tag = target && target.tagName ? String(target.tagName).toUpperCase() : '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') return;
          if (target && target.isContentEditable === true) return;
          const size = sizeRef.current;
          let handled = true;
          if (event.key === 'ArrowUp') panBy(0, KEY_PAN_STEP);
          else if (event.key === 'ArrowDown') panBy(0, -KEY_PAN_STEP);
          else if (event.key === 'ArrowLeft') panBy(KEY_PAN_STEP, 0);
          else if (event.key === 'ArrowRight') panBy(-KEY_PAN_STEP, 0);
          else if (event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)) panBy(0, size.h * 0.85);
          else if (event.key === 'PageDown' || event.key === ' ') panBy(0, -size.h * 0.85);
          else if (event.key === 'Home') panBy(0, size.h * 100);
          else if (event.key === 'End') panBy(0, -size.h * 100);
          else handled = false;
          if (handled) event.preventDefault();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [mode, state.url, panBy]);

      const diagramLayer = React.useMemo(() => {
        if (!state.url) return null;
        const name = chatOrigin ? '' : fileNameOf(resourceAddress);
        return [
          h('img', {
            key: 'image',
            className: 'dsh-d2-image',
            src: state.url,
            ref: imageRef,
            draggable: false,
            style: { width: '100%' },
            alt: name ? t('imageAltNamed', { name }) : t('imageAlt'),
            onError: () => {
              if (urlRef.current !== state.url) return;
              replaceUrl(null);
              setState({ status: 'error', url: null, error: t('imageFailed') });
            },
          }),
          hitMarkup
            ? h('div', {
                key: 'hit',
                className: 'dsh-d2-hit',
                dangerouslySetInnerHTML: { __html: hitMarkup },
              })
            : null,
        ];
      }, [state.url, hitMarkup, resourceAddress, t, chatOrigin]);

      let body;
      let overlay = null;
      if (state.status === 'empty') {
        body = h('div', { className: 'dsh-d2-status', role: 'status' }, t('empty'));
      } else if (state.status === 'too-large') {
        body = h('div', { className: 'dsh-d2-error', role: 'alert' },
          h('p', { className: 'dsh-d2-error-body' },
            interpolate(t('tooLarge'), { actual: draft.length, limit: MAX_RENDER_CHARS })));
      } else if (state.status === 'error') {
        body = h('div', { className: 'dsh-d2-error', role: 'alert' },
          h('p', { className: 'dsh-d2-error-title' }, t('failed')),
          h('p', { className: 'dsh-d2-error-body' }, state.error));
      } else if (state.url) {
        const editingAnnotation = annotations.find((item) => item.id === editingId);
        const editingStale = Boolean(editingAnnotation && staleIds.has(editingAnnotation.id));
        const inlineTarget = pending || editingAnnotation;
        const boxStyle = (rect) => ({
          left: rect.left + '%',
          top: rect.top + '%',
          width: rect.width + '%',
          height: rect.height + '%',
        });
        const inlineEditor = inlineTarget ? h('div', {
          key: 'editor',
          className: 'dsh-d2-inline-editor',
          ref: editorRef,
          onClick: (event) => event.stopPropagation(),
          onDoubleClick: (event) => event.stopPropagation(),
        },
          h('textarea', {
            className: 'dsh-d2-textarea dsh-d2-note-input',
            value: pending ? pendingText : editText,
            placeholder: t('annotationPlaceholder'),
            title: t('noteInputTitle'),
            autoFocus: true,
            onChange: (event) => {
              if (pending) setPendingText(event.target.value);
              else setEditText(event.target.value);
              setComposerNotice(null);
            },
            onKeyDown: (event) => {
              const composing = event.nativeEvent && event.nativeEvent.isComposing;
              if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !composing) {
                event.preventDefault();
                if (pending) savePending();
                else saveEditing();
              }
            },
          }),
          editingStale ? h('p', { className: 'dsh-d2-note-warning' }, t('annotationWarning')) : null,
          h('div', { className: 'dsh-d2-note-actions' },
            editingAnnotation
              ? h('button', {
                  type: 'button',
                  className: 'dsh-d2-btn is-danger',
                  onClick: () => { deleteAnnotation(editingAnnotation.id); closeEditor(); },
                }, t('annotationDelete'))
              : null,
            editingStale
              ? h('button', {
                  type: 'button',
                  className: 'dsh-d2-btn',
                  onClick: () => startRelink(editingAnnotation.id),
                }, t('relink'))
              : null,
            h('button', {
              type: 'button',
              className: 'dsh-d2-btn',
              onClick: closeEditor,
            }, t('cancel')),
            h('button', {
              type: 'button',
              className: 'dsh-d2-btn is-primary',
              disabled: pending ? !pendingText.trim() : !editText.trim(),
              onClick: pending ? savePending : saveEditing,
            }, pending ? t('addAnnotation') : t('annotationDone')),
          ),
        ) : null;
        overlay = inlineEditor;
        body = h('div', {
            className: 'dsh-d2-stage' + (panning ? ' is-panning' : ''),
            ref: stageRef,
            style: natural ? { width: natural.w + 'px', height: natural.h + 'px' } : undefined,
            onDoubleClick: onStageDoubleClick,
          },
            diagramLayer,
            inlineTarget && inlineTarget.rect && !editingStale
              ? h('div', { key: 'active', className: 'dsh-d2-highlight is-selected', style: boxStyle(inlineTarget.rect) })
              : null,
            ...matches.map((rect, index) => h('div', {
              key: 'search-' + index,
              className: 'dsh-d2-search-hit' + (index === matchIndex ? ' is-active' : ''),
              style: boxStyle(rect),
            })),
            ...annotations.map((item) => {
              const pos = notePosOf(item);
              const dragging = dragRef.current && dragRef.current.id === item.id;
              const stale = staleIds.has(item.id);
              return h('button', {
                key: item.id,
                type: 'button',
                className: 'dsh-d2-note'
                  + (editingId === item.id ? ' is-active' : '')
                  + (dragging ? ' is-dragging' : '')
                  + (stale ? ' is-stale' : ''),
                style: { left: pos.x + '%', top: pos.y + '%' },
                title: (stale ? t('annotationStaleTitle') + ' · ' : '') + (item.text || t('annotationPlaceholder')),
                onPointerDown: (event) => onNotePointerDown(event, item),
                onPointerMove: onNotePointerMove,
                onPointerUp: onNotePointerUp,
                onPointerCancel: onNotePointerUp,
                onClick: (event) => {
                  event.stopPropagation();
                  event.preventDefault();
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  openEditor(item);
                },
                onDoubleClick: (event) => event.stopPropagation(),
              },
              stale ? h('span', { className: 'dsh-d2-note-stale-tag' }, t('annotationStaleTag')) : null,
              item.text || t('annotationEmpty'));
            }),
          );
      } else {
        body = h('div', { className: 'dsh-d2-status', role: 'status' }, t('rendering'));
      }

      const zoomControls = state.url && mode === 'preview' ? h('div', {
        className: 'dsh-d2-zoom',
        role: 'group',
        'aria-label': t('zoomControls'),
      },
        h('button', {
          type: 'button',
          className: 'dsh-d2-zoom-button',
          'aria-label': t('zoomOut'),
          title: t('zoomOut') + ' (Ctrl+-)',
          disabled: scale <= MIN_ZOOM + 1e-6,
          onClick: () => zoomBy(1 / ZOOM_STEP),
        }, '\u2212'),
        h('span', { className: 'dsh-d2-zoom-value', ref: zoomValueRef }, percent + '%'),
        h('button', {
          type: 'button',
          className: 'dsh-d2-zoom-button',
          'aria-label': t('zoomIn'),
          title: t('zoomIn') + ' (Ctrl++)',
          disabled: scale >= MAX_ZOOM - 1e-6,
          onClick: () => zoomBy(ZOOM_STEP),
        }, '+'),
        h('button', {
          type: 'button',
          className: 'dsh-d2-zoom-button' + (view.mode === 'fit' ? ' is-active' : ''),
          'aria-pressed': view.mode === 'fit',
          title: t('fitAll') + ' (Ctrl+0)',
          onClick: fitView,
        }, t('fitAll')),
        h('button', {
          type: 'button',
          className: 'dsh-d2-zoom-button' + (view.mode === 'width' ? ' is-active' : ''),
          'aria-pressed': view.mode === 'width',
          title: t('fitWidth'),
          onClick: fitWidthView,
        }, t('fitWidth')),
        h('button', {
          type: 'button',
          className: 'dsh-d2-zoom-button' + (view.mode === 'detail' ? ' is-active' : ''),
          'aria-pressed': view.mode === 'detail',
          title: t('detailHint'),
          disabled: view.mode !== 'detail' && fitWidthScale >= DETAIL_SCALE - 0.001,
          onClick: toggleDetail,
        }, t('detail')),
      ) : null;

      const sourceDirection = explicitDirection(draft) || 'down';
      const directionLabelOf = (value) => (
        value === 'source'
          ? t('directionOriginal')
          : t('direction' + value.charAt(0).toUpperCase() + value.slice(1))
      );
      const canWrite = !saveHidden && draft.trim() !== '' && Boolean(saveFile);
      const directionOptions = ['source', ...DIRECTIONS];
      const sameAsSource = directionMode !== 'source' && sourceDirection === directionMode;
      const applyDirectionDisabled = saving || canSave === false || directionMode === 'source' || sameAsSource;
      const directionNote = canWrite && sameAsSource ? t('directionAlready') : t('directionPickerHint');
      const directionControls = draft.trim() !== '' ? h('div', {
        className: 'dsh-d2-direction',
        ref: directionWrapRef,
      },
        h('button', {
          type: 'button',
          className: 'dsh-d2-direction-button' + (directionOpen ? ' is-open' : ''),
          'aria-haspopup': 'dialog',
          'aria-expanded': directionOpen ? 'true' : 'false',
          title: t('directionPickerHint'),
          onClick: toggleDirectionPicker,
        },
          h('span', null, t('direction')),
          h('span', { className: 'dsh-d2-direction-value' }, directionLabelOf(directionMode))),
        directionOpen && directionPanelPos ? h('div', {
          className: 'dsh-d2-direction-panel',
          role: 'dialog',
          'aria-label': t('direction'),
          style: {
            left: directionPanelPos.left + 'px',
            top: directionPanelPos.top + 'px',
            width: directionPanelPos.width + 'px',
            maxHeight: directionPanelPos.maxHeight + 'px',
          },
        },
          directionThumbs.status === 'ready'
            ? h('div', { className: 'dsh-d2-dir-grid' },
                directionOptions.map((value) => {
                  const thumb = directionThumbs.items.find((item) => item.key === value);
                  const label = directionLabelOf(value);
                  return h('button', {
                    key: value,
                    type: 'button',
                    className: 'dsh-d2-dir-card' + (directionMode === value ? ' is-active' : ''),
                    'aria-pressed': directionMode === value,
                    title: label,
                    onClick: () => {
                      setDirectionMode(value);
                      schedulePersist();
                    },
                  },
                    h('span', { className: 'dsh-d2-dir-thumb' },
                      thumb && thumb.url
                        ? h('img', { src: thumb.url, alt: label, draggable: false })
                        : h('span', { className: 'dsh-d2-dir-thumb-missing' }, '\u2014')),
                    h('span', { className: 'dsh-d2-dir-label' }, label));
                }))
            : h('div', {
                className: 'dsh-d2-direction-status' + (directionThumbs.status === 'error' ? ' is-error' : ''),
                role: directionThumbs.status === 'error' ? 'alert' : 'status',
              }, directionThumbs.status === 'error' ? t('directionRenderFailed') : t('directionRendering')),
          h('div', { className: 'dsh-d2-dir-foot' },
            h('span', { className: 'dsh-d2-dir-note' }, directionNote),
            h('div', { className: 'dsh-d2-dir-actions' },
              canWrite ? h('button', {
                type: 'button',
                className: 'dsh-d2-btn is-primary',
                disabled: applyDirectionDisabled,
                title: sameAsSource ? t('directionAlready') : t('directionApplyHint'),
                onClick: () => { void applyDirectionToSource(); },
              }, t('directionApply')) : null,
              h('button', {
                type: 'button',
                className: 'dsh-d2-btn',
                onClick: closeDirectionPicker,
              }, t('directionDone'))))
        ) : null
      ) : null;

      const toolbar = h('div', { className: 'dsh-d2-toolbar' },
        h('div', { className: 'dsh-d2-toolbar-left' },
          h('div', { className: 'dsh-d2-modes' },
            h('button', {
              type: 'button',
              className: 'dsh-d2-tab' + (mode === 'preview' ? ' is-active' : ''),
              'aria-pressed': mode === 'preview',
              onClick: () => setMode('preview'),
            }, t('previewTab')),
            h('button', {
              type: 'button',
              className: 'dsh-d2-tab' + (mode === 'source' ? ' is-active' : ''),
              'aria-pressed': mode === 'source',
              onClick: () => setMode('source'),
            }, t('sourceTab')),
          ),
        ),
        h('div', { className: 'dsh-d2-toolbar-right' },
          h('div', { className: 'dsh-d2-tools' },
            h('button', {
              type: 'button',
              className: 'dsh-d2-tool' + (notesOpen ? ' is-active' : ''),
              'aria-pressed': notesOpen,
              onClick: () => setNotesOpen((value) => !value),
            }, staleIds.size > 0
              ? interpolate(t('annotationsStale'), { count: annotations.length, stale: staleIds.size })
              : interpolate(t('annotations'), { count: annotations.length })),
            mode === 'preview' ? h('button', {
              type: 'button',
              className: 'dsh-d2-tool' + (searchOpen ? ' is-active' : ''),
              'aria-pressed': searchOpen,
              title: t('search') + ' (Ctrl+F)',
              onClick: () => (searchOpen ? closeSearch() : openSearch()),
            }, t('search')) : null,
            state.url && mode === 'preview' ? h('button', {
              type: 'button',
              className: 'dsh-d2-tool',
              title: t('exportSvg'),
              onClick: () => { void exportDiagram('svg'); },
            }, t('exportSvg')) : null,
            state.url && mode === 'preview' ? h('button', {
              type: 'button',
              className: 'dsh-d2-tool',
              title: t('exportPng'),
              onClick: () => { void exportDiagram('png'); },
            }, t('exportPng')) : null,
          ),
          exportNotice
            ? h('span', { className: 'dsh-d2-save-error', role: 'alert', title: exportNotice }, exportNotice)
            : null,
          directionControls,
          zoomControls,
          saveHidden ? null : h('div', { className: 'dsh-d2-save-group' },
            saveError
              ? h('span', { className: 'dsh-d2-save-error', role: 'alert', title: saveError }, t('saveFailed') + ': ' + saveError)
              : null,
            saveNotice && !dirty
              ? h('span', { className: 'dsh-d2-save-notice', role: 'status' }, saveNotice)
              : null,
            externalChanged
              ? h('span', { className: 'dsh-d2-dirty', role: 'status', title: t('externalChanged') }, t('externalChanged'))
              : null,
            dirty
              ? h('span', { className: 'dsh-d2-dirty', role: 'status' }, t('unsaved'))
              : null,
            h('button', {
              type: 'button',
              className: 'dsh-d2-save',
              disabled: !dirty || saving || !saveFile || canSave === false,
              title: canSave === false ? t('noSavePath') : t('save') + ' (Ctrl+S)',
              onClick: () => { void save(); },
            }, saving ? t('saving') : t('save')),
          ),
        ),
      );

      const legendPanel = legend && mode === 'preview' ? h('div', {
          className: 'dsh-d2-legend' + (legendOpen ? '' : ' is-collapsed'),
          ref: legendPanelRef,
          style: { background: 'color-mix(in srgb, var(--dsw-alias-bg-layer-1,#fff) ' + Math.round(legendOpacity * 100) + '%, transparent)' },
          onPointerDown: (event) => event.stopPropagation(),
          onDoubleClick: (event) => event.stopPropagation(),
        },
          h('div', { className: 'dsh-d2-legend-head' },
            h('button', {
              type: 'button',
              className: 'dsh-d2-legend-toggle',
              'aria-expanded': legendOpen,
              'aria-controls': legendOpen ? legendBodyIdRef.current : undefined,
              'aria-label': (legendOpen ? t('legendCollapse') : t('legendExpand')) + ': ' + (legend.title || t('legend')),
              title: (legendOpen ? t('legendCollapse') : t('legendExpand')) + (legend.title ? ': ' + legend.title : ''),
              onClick: () => setLegendOpen((open) => !open),
            },
              h('span', {
                className: 'dsh-d2-legend-caret' + (legendOpen ? ' is-open' : ''),
                'aria-hidden': 'true',
              }, '\u25B8'),
              h('span', { className: 'dsh-d2-legend-title' }, legend.title || t('legend')),
            ),
            legendOpen ? h('div', { className: 'dsh-d2-legend-zoom' },
              h('button', {
                type: 'button',
                className: 'dsh-d2-legend-zoom-button',
                'aria-label': t('legendZoomOut'),
                title: t('legendZoomOut'),
                disabled: legendScale <= LEGEND_MIN_SCALE + 1e-6,
                onClick: () => updateLegendPrefs({ scale: legendScale / LEGEND_ZOOM_STEP }),
              }, '\u2212'),
              h('button', {
                type: 'button',
                className: 'dsh-d2-legend-zoom-button',
                'aria-label': t('legendZoomIn'),
                title: t('legendZoomIn'),
                disabled: legendScale >= LEGEND_MAX_SCALE - 1e-6,
                onClick: () => updateLegendPrefs({ scale: legendScale * LEGEND_ZOOM_STEP }),
              }, '+'),
            ) : null,
            legendOpen ? h('div', {
              className: 'dsh-d2-legend-zoom',
              role: 'group',
              'aria-label': t('legendOpacity'),
              title: t('legendOpacity'),
            },
              h('button', {
                type: 'button',
                className: 'dsh-d2-legend-zoom-button',
                'aria-label': t('legendOpacityDown'),
                title: t('legendOpacityDown'),
                disabled: legendOpacity <= LEGEND_MIN_OPACITY + 1e-6,
                onClick: () => updateLegendPrefs({ opacity: legendOpacity - LEGEND_OPACITY_STEP }),
              }, '\u2212'),
              h('span', { className: 'dsh-d2-legend-opacity-value' }, Math.round(legendOpacity * 100) + '%'),
              h('button', {
                type: 'button',
                className: 'dsh-d2-legend-zoom-button',
                'aria-label': t('legendOpacityUp'),
                title: t('legendOpacityUp'),
                disabled: legendOpacity >= 1 - 1e-6,
                onClick: () => updateLegendPrefs({ opacity: legendOpacity + LEGEND_OPACITY_STEP }),
              }, '+'),
            ) : null,
          ),
          legendOpen ? h('div', { id: legendBodyIdRef.current, className: 'dsh-d2-legend-body' },
            h('img', {
              className: 'dsh-d2-legend-image',
              src: legend.url,
              width: Math.round(legend.w * legendScale),
              height: Math.round(legend.h * legendScale),
              style: {
                width: Math.round(legend.w * legendScale) + 'px',
                height: Math.round(legend.h * legendScale) + 'px',
              },
              alt: '',
              draggable: false,
            }),
          ) : null,
        ) : null;

      let problem = null;
      if (state.status === 'error') {
        problem = h('div', { className: 'dsh-d2-error dsh-d2-diagnostics', role: 'alert' },
          h('p', { className: 'dsh-d2-error-title' }, t('failed')),
          h('p', { className: 'dsh-d2-error-body' }, state.error));
      } else if (state.status === 'too-large') {
        problem = h('div', { className: 'dsh-d2-error dsh-d2-diagnostics', role: 'alert' },
          h('p', { className: 'dsh-d2-error-body' },
            interpolate(t('tooLarge'), { actual: draft.length, limit: MAX_RENDER_CHARS })));
      }

      const lineCount = draft.split('\n').length;
      const gutterText = Array.from({ length: lineCount }, (_, index) => index + 1).join('\n');

      const notesPanel = notesOpen ? h('div', { className: 'dsh-d2-notes' },
        annotations.length === 0
          ? h('div', { className: 'dsh-d2-notes-empty' }, t('noAnnotations'))
          : annotations.map((item, index) => {
              const stale = staleIds.has(item.id);
              return h('div', { className: 'dsh-d2-note-row' + (stale ? ' is-stale' : ''), key: item.id },
                h('span', { className: 'dsh-d2-note-badge' }, String(index + 1)),
                h('div', { className: 'dsh-d2-note-main' },
                  h('button', {
                    type: 'button',
                    className: 'dsh-d2-note-text',
                    onClick: () => {
                      if (!stale && item.target && item.rect) focusRect(item.rect);
                      openEditor(item);
                    },
                  }, item.text.trim() || t('annotationEmpty')),
                  h('div', { className: 'dsh-d2-note-meta' },
                    h('span', { className: 'dsh-d2-note-anchor', title: anchorOf(item, false) }, anchorOf(item, false)),
                    writtenIds.includes(item.id) ? h('span', { className: 'dsh-d2-note-written' }, t('writtenTag')) : null,
                    stale ? h('span', { className: 'dsh-d2-note-stale' }, t('annotationStaleTag')) : null,
                  ),
                ),
                stale
                  ? h('button', {
                      type: 'button',
                      className: 'dsh-d2-tool',
                      onClick: () => startRelink(item.id),
                    }, t('relink'))
                  : null,
                h('button', {
                  type: 'button',
                  className: 'dsh-d2-tool',
                  onClick: () => deleteAnnotation(item.id),
                }, t('annotationDelete')),
              );
            }),
        h('div', { className: 'dsh-d2-notes-footer' },
          h('span', { className: 'dsh-d2-save-notice', role: 'status' }, composerNotice || ''),
          staleIds.size > 0
            ? h('button', {
                type: 'button',
                className: 'dsh-d2-tool',
                onClick: clearStaleAnnotations,
              }, interpolate(t('clearStale'), { count: staleIds.size }))
            : null,
          h('button', {
            type: 'button',
            className: 'dsh-d2-tool',
            disabled: annotations.length === 0,
            onClick: () => { void copyAnnotations(); },
          }, t('copySummary')),
          h('button', {
            type: 'button',
            className: 'dsh-d2-save',
            disabled: annotations.length === 0,
            onClick: fillComposer,
          }, t('sendToComposer')),
        ),
      ) : null;

      const hasUnwritten = annotations.some((item) => !writtenIds.includes(item.id));
      const fillBar = mode === 'preview' && hasUnwritten
        ? h('div', { className: 'dsh-d2-fill' },
            composerNotice
              ? h('span', { className: 'dsh-d2-fill-notice', role: 'status' }, composerNotice)
              : null,
            h('button', {
              type: 'button',
              className: 'dsh-d2-fill-button',
              title: t('fillHint'),
              onClick: fillComposer,
            },
              t('sendToComposer'),
              h('span', { className: 'dsh-d2-fill-count' }, String(annotations.length))))
        : null;

      const corner = mode === 'preview' && (legendPanel || fillBar)
        ? h('div', { className: 'dsh-d2-corner' + (legend && legendSide === 'right' ? ' is-right' : '') }, legendPanel, fillBar)
        : null;

      const searchPanel = searchOpen && mode === 'preview' ? h('div', {
        className: 'dsh-d2-search',
        role: 'search',
      },
        h('input', {
          ref: searchInputRef,
          className: 'dsh-d2-search-input',
          type: 'search',
          value: searchQuery,
          placeholder: t('searchPlaceholder'),
          'aria-label': t('searchPlaceholder'),
          onChange: (event) => setSearchQuery(event.target.value),
          onKeyDown: (event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              stepMatch(event.shiftKey ? -1 : 1);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              closeSearch();
            }
          },
        }),
        h('span', { className: 'dsh-d2-search-count', role: 'status' }, matches.length
          ? interpolate(t('searchCount'), { current: matchIndex + 1, total: matches.length })
          : (searchQuery.trim() ? t('searchNoMatch') : '')),
        h('button', {
          type: 'button',
          className: 'dsh-d2-tool',
          'aria-label': t('searchPrev'),
          title: t('searchPrev'),
          disabled: matches.length === 0,
          onClick: () => stepMatch(-1),
        }, '\u2191'),
        h('button', {
          type: 'button',
          className: 'dsh-d2-tool',
          'aria-label': t('searchNext'),
          title: t('searchNext'),
          disabled: matches.length === 0,
          onClick: () => stepMatch(1),
        }, '\u2193'),
        h('button', {
          type: 'button',
          className: 'dsh-d2-tool',
          'aria-label': t('searchClose'),
          title: t('searchClose'),
          onClick: closeSearch,
        }, '\u00D7'),
      ) : null;

      const sourcePane = h('div', { className: 'dsh-d2-source' },
        h('div', { className: 'dsh-d2-editor' },
          h('pre', { className: 'dsh-d2-gutter', ref: gutterRef, 'aria-hidden': 'true' }, gutterText),
          h('textarea', {
            className: 'dsh-d2-textarea',
            value: draft,
            spellCheck: false,
            readOnly: sourceReadOnly,
            'aria-label': t('editorLabel'),
            onChange: (event) => {
              setDraft(event.target.value);
              setSaveNotice(null);
              setSaveError(null);
            },
            onKeyDown: onEditorKeyDown,
            onScroll: onEditorScroll,
          }),
        ),
        problem,
      );

      const relinkBar = relinkId && mode === 'preview' ? h('div', {
        className: 'dsh-d2-relink',
        role: 'status',
      },
        h('span', null, t('relinkHint')),
        h('button', {
          type: 'button',
          className: 'dsh-d2-tool',
          onClick: cancelRelink,
        }, t('relinkCancel')),
      ) : null;

      return h('div', { className: 'dsh-d2-document' },
        h('style', null, CSS),
        toolbar,
        searchPanel,
        notesPanel,
        mode === 'source'
          ? sourcePane
          : h('div', { className: 'dsh-d2-preview' },
              state.status === 'rendering' && state.url
                ? h('div', { className: 'dsh-d2-update', role: 'status' }, t('renderingUpdate'))
                : null,
              h('div', {
                className: 'dsh-d2-scrollport' + (panning ? ' is-panning' : ''),
                ref: setScrollport,
                onPointerDown: onStagePointerDown,
                onPointerMove: onStagePointerMove,
                onPointerUp: onStagePointerUp,
                onPointerCancel: onStagePointerUp,
              }, body),
              mode === 'preview' && state.url && natural
                ? h('div', {
                    className: 'dsh-d2-vscroll',
                    ref: scrollbarRef,
                    onPointerDown: onScrollbarPointerDown,
                    onDoubleClick: (event) => event.stopPropagation(),
                  }, h('div', { className: 'dsh-d2-vscroll-thumb', ref: scrollbarThumbRef }))
                : null,
              mode === 'preview' && state.url && natural
                ? h('div', {
                    className: 'dsh-d2-hscroll',
                    ref: hscrollRef,
                    onPointerDown: onHorizontalScrollbarPointerDown,
                    onDoubleClick: (event) => event.stopPropagation(),
                  }, h('div', { className: 'dsh-d2-hscroll-thumb', ref: hscrollThumbRef }))
                : null,
              corner,
              relinkBar,
              overlay));
    }

    function D2FenceLayer(props) {
      const { code, streaming, children, t, sessionId } = props;
      const source = typeof code === 'string' ? code : '';
      const address = React.useMemo(
        () => 'dsh-d2-chat://' + encodeURIComponent(sessionId || 'local') + '/' + hashText(source),
        [sessionId, source],
      );
      if (streaming || !source.trim()) return children || null;
      const lines = source.split('\n').length;
      return h('div', { className: 'dsh-d2-placeholder' },
        h('div', { className: 'dsh-d2-placeholder-text' },
          h('span', { className: 'dsh-d2-placeholder-title' }, t('chatCardTitle')),
          h('span', { className: 'dsh-d2-placeholder-meta' }, interpolate(t('chatCardMeta'), { lines })),
        ),
        h('button', {
          type: 'button',
          className: 'dsh-d2-btn is-primary',
          onClick: () => { openD2InRightbar({ source, address }); },
        }, t('openInRightbar')),
      );
    }

    function D2RightbarView(props) {
      const { useTabInfo, t } = props;
      const info = typeof useTabInfo === 'function' ? useTabInfo() : null;
      const params = info && info.tab && info.tab.navigation ? info.tab.navigation.params : null;
      const source = params && typeof params.source === 'string' ? params.source : '';
      const address = params && typeof params.address === 'string' ? params.address : 'dsh-d2-chat://rightbar';
      const dark = useDarkScheme();
      if (!source.trim()) {
        return h('div', { className: 'dsh-d2-status', role: 'status' }, t('rightbarEmpty'));
      }
      return h('div', { className: 'dsh-d2-rightbar' },
        h(D2Canvas, {
          key: address,
          text: source,
          colorScheme: dark ? 'dark' : 'light',
          resourceAddress: address,
          sessionId: typeof props.sessionId === 'string' ? props.sessionId : chatSessionOf(address),
          origin: 'chat',
          readOnlySource: true,
          hideSave: true,
          t,
        }));
    }

    function D2Body(props) {
      const { content, resourceAddress, scrollportRef, t } = props;
      const colorScheme = props.useTheme((snapshot) => snapshot.active.colorScheme);
      const text = React.useMemo(() => {
        if (content.kind !== 'bytes') return '';
        try {
          return new TextDecoder('utf-8').decode(content.data);
        } catch {
          return '';
        }
      }, [content]);
      const parsed = React.useMemo(() => parseFileAddress(resourceAddress), [resourceAddress]);
      const saveFile = React.useCallback(async (nextSource) => {
        if (!parsed || !parsed.sessionId) throw new Error(t('noSavePath'));
        await postSave({ ...parsed, content: nextSource });
      }, [parsed, t]);
      return h(D2Canvas, {
        key: resourceAddress,
        text,
        colorScheme,
        resourceAddress,
        sessionId: typeof props.sessionId === 'string' ? props.sessionId : (parsed && parsed.sessionId),
        scrollportRef,
        t,
        saveFile,
        canSave: Boolean(parsed && parsed.sessionId),
      });
    }

    function BetterD2View(props) {
      const dark = useDarkScheme();
      const path = props.path;
      const sessionId = props.scope && props.scope.sessionId;
      const t = props.t;
      const saveFile = React.useCallback(async (nextSource) => {
        if (!path || (!isAbsolutePath(path) && !sessionId)) throw new Error(t('noSavePath'));
        if (!sessionId) throw new Error(t('noSavePath'));
        await postSave({
          path,
          ...(sessionId ? { sessionId } : {}),
          content: nextSource,
        });
      }, [path, sessionId, t]);
      return h(D2Canvas, {
        key: path,
        text: typeof props.content === 'string' ? props.content : '',
        colorScheme: dark ? 'dark' : 'light',
        resourceAddress: path,
        sessionId: typeof sessionId === 'string' ? sessionId : null,
        t,
        saveFile,
        canSave: Boolean(path && sessionId),
      });
    }

    return {
      inject: ['slots', 'documentPreviews', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS);
        hostContext = ctx;

        ctx.effect(() => ctx.locale.register(NS, MESSAGES), 'dsh-d2: dictionaries');
        ctx.effect(() => ctx.documentPreviews.register({
          id: ID,
          extensions: ['d2'],
          priority: 'extension',
          title: () => t('title'),
          loading: 'bytes-complete',
          wrap: false,
          sourceLines: false,
        }), 'dsh-d2: document preview metadata');
        ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({
          name: 'sidebar.right.tab.document',
          key: ID,
          locale: NS,
        }, D2Body)), 'dsh-d2: document preview body');

        ctx.effect(() => ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay',
          id: 'dsh-d2',
          order: 80,
        }, ComposerBridge)), 'dsh-d2: composer bridge');
        ctx.effect(() => ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence',
          id: 'dsh-d2/chat/fence/d2',
          key: 'd2',
          order: 0,
          locale: NS,
        }, (props) => h(D2FenceLayer, {
          ...props,
          t: typeof props.t === 'function' ? props.t : t,
        }))), 'dsh-d2: chat d2 fence layer');

        ctx.inject(['sidebarRight', 'sidebarRightTabs'], (scope) => {
          const rightbar = scope.sidebarRight;
          const tabs = scope.sidebarRightTabs;
          scope.effect(() => tabs.register({
            id: RIGHTBAR_ID,
            kind: RIGHTBAR_KIND,
            title: () => t('rightbarTitle'),
          }), 'dsh-d2: rightbar tab type');
          scope.effect(() => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
            name: 'sidebar.right.pane.tab',
            key: RIGHTBAR_ID,
            locale: NS,
          }, (props) => h(D2RightbarView, {
            ...props,
            t: typeof props.t === 'function' ? props.t : t,
          }))), 'dsh-d2: rightbar tab body');
          scope.effect(() => {
            const open = (payload) => {
              rightbar.openContent(RIGHTBAR_KIND, {
                source: payload.source,
                address: payload.address,
              }, { key: payload.address, destination: 'sidebar' });
            };
            rightbarSupport.open = open;
            return () => {
              if (rightbarSupport.open === open) rightbarSupport.open = null;
            };
          }, 'dsh-d2: rightbar opener');
        });

        ctx.inject(['betterSidebar'], (scope) => {
          const better = scope.get('betterSidebar');
          if (!better || typeof better.registerFileViewer !== 'function') return;
          scope.effect(() => better.registerFileViewer({
            id: 'dsh-d2',
            title: () => t('title'),
            exts: ['d2'],
            priority: 10,
            fetchStrategy: 'fsRead',
            component: (viewerProps) => h(BetterD2View, { ...viewerProps, t }),
          }), 'dsh-d2: better-sidebar file viewer');
        });
      },
    };
  },
});
