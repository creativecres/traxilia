declare module '*.html' {
  const content: string;
  export default content;
}

declare module '*Editor.js' {
  const Editor: any;
  export default Editor;
}

declare module '@svgedit/svgcanvas' {
  const SvgCanvas: any;
  export default SvgCanvas;
}

declare module '@svgedit/svgcanvas/common/browser.js' {
  export const isMac: () => boolean;
}

declare module '@svgedit/svgcanvas/common/util.js' {
  export const getParentsUntil: any;
  export const mergeDeep: any;
}

declare module '@svgedit/svgcanvas/core/history.js' {
  export const InsertElementCommand: any;
  export const BatchCommand: any;
  export const RemoveElementCommand: any;
  export const ChangeElementCommand: any;
  export const MoveElementCommand: any;
  export const Command: any;
}

declare module '*history.js' {
  export const InsertElementCommand: any;
  export const BatchCommand: any;
  export const RemoveElementCommand: any;
  export const ChangeElementCommand: any;
  export const MoveElementCommand: any;
  export const Command: any;
}

interface Window {
  svgEditor?: any;
}
