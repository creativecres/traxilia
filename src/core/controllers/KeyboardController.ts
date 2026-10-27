import { useIllustrationStore } from '../illustration/illustrationStore';
import { useDocumentStore } from '../../store/documentStore';
import { snapController } from '../snapping/SnapController';
import { svgBridge } from '../svgEngine/svgCanvasBridge';

/**
 * KeyboardController - Centralized Keyboard Management for CreativeCR Logo Creator Studio PRO.
 *
 * Responsibilities:
 * - Coordinates global vector operations: Delete, Cut/Copy/Paste, Duplicate, Group/Ungroup,
 *   Undo/Redo, Select All, Escape, Nudge Arrows (1px / 10px with Shift), and Zoom.
 * - Strict context inspection: NEVER hijacks keystrokes when the user is typing in:
 *   inputs, textareas, selects, contenteditable elements, spin inputs, color dialogs,
 *   active SVG text editor, or modal search fields.
 */
export class KeyboardController {
  private static instance: KeyboardController;
  private isAttached = false;
  private keydownListener: (e: KeyboardEvent) => void;

  private constructor() {
    this.keydownListener = this.handleKeyDown.bind(this);
  }

  public static getInstance(): KeyboardController {
    if (!KeyboardController.instance) {
      KeyboardController.instance = new KeyboardController();
    }
    return KeyboardController.instance;
  }

  public attach(): void {
    if (this.isAttached) return;
    window.addEventListener('keydown', this.keydownListener, true);
    this.isAttached = true;
  }

  public detach(): void {
    if (!this.isAttached) return;
    window.removeEventListener('keydown', this.keydownListener, true);
    this.isAttached = false;
  }

  /**
   * Precise typing inspector: determines if the user is currently editing or interacting
   * with a form control, textarea, SVG text element, contenteditable, modal input or spin control.
   */
  public isTypingContext(e: KeyboardEvent): boolean {
    const path = e.composedPath ? e.composedPath() : [];
    const target = (path.length > 0 ? path[0] : e.target) as HTMLElement;
    if (!target) return false;

    const tagName = target.tagName ? target.tagName.toUpperCase() : '';

    // Standard HTML text inputs & selects
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName)) {
      return true;
    }

    // Editable content
    if (target.isContentEditable || target.getAttribute?.('contenteditable') === 'true') {
      return true;
    }

    // Shadow DOM controls, spin inputs, Elix inputs, color pickers, text dialogs
    if (
      target.closest?.(
        'se-spin-input, elix-input, .attr_changer, #text_dialog, #tool_text, [role="dialog"] input, [role="dialog"] textarea'
      )
    ) {
      return true;
    }

    // SVG-Edit native text tool is currently in active editing mode
    if (window.svgEditor?.svgCanvas?.getMode?.() === 'textedit') {
      return true;
    }
    if (window.svgEditor?.svgCanvas?.textActions?.isEditing?.()) {
      return true;
    }

    return false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.isTypingContext(e)) {
      return; // Do not intercept native text editing
    }

    const key = e.key.toLowerCase();
    const isCtrlOrMeta = e.ctrlKey || e.metaKey;
    const hasLockedSelection = svgBridge.selectedElements.some((el) => svgBridge.isElementLocked(el));

    // Clipboard & Selection Shortcuts
    if (isCtrlOrMeta) {
      switch (key) {
        case 'z':
          e.preventDefault();
          if (e.shiftKey) {
            svgBridge.redo();
          } else {
            svgBridge.undo();
          }
          break;
        case 'y':
          e.preventDefault();
          svgBridge.redo();
          break;
        case 'c':
          e.preventDefault();
          svgBridge.copy();
          break;
        case 'v':
          e.preventDefault();
          svgBridge.paste();
          break;
        case 'x':
          if (!hasLockedSelection) {
            e.preventDefault();
            svgBridge.cut();
          }
          break;
        case 'd':
          e.preventDefault();
          svgBridge.duplicateSelection();
          break;
        case 'a':
          e.preventDefault();
          svgBridge.selectAll();
          break;
        case 'g':
          e.preventDefault();
          if (e.shiftKey) {
            svgBridge.ungroupSelection();
          } else {
            svgBridge.groupSelection();
          }
          break;
        case 'u':
          e.preventDefault();
          svgBridge.ungroupSelection();
          break;
        case '[':
          e.preventDefault();
          if (e.shiftKey) {
            svgBridge.sendToBack();
          } else {
            svgBridge.moveDown();
          }
          break;
        case ']':
          e.preventDefault();
          if (e.shiftKey) {
            svgBridge.bringToFront();
          } else {
            svgBridge.moveUp();
          }
          break;
        case 's':
          e.preventDefault();
          svgBridge.exportSVG('logo-creativecr.svg');
          break;
        case 'b': {
          const selected = svgBridge.selectedElements.find((el) => el?.nodeName === 'text');
          if (!selected) break;
          e.preventDefault();
          const weight = svgBridge.currentSelectedState?.fontWeight;
          svgBridge.setFontWeight(weight === 'bold' || weight === '700' ? 'normal' : 'bold');
          break;
        }
        case 'i': {
          const selected = svgBridge.selectedElements.find((el) => el?.nodeName === 'text');
          if (!selected) break;
          e.preventDefault();
          const style = svgBridge.currentSelectedState?.fontStyle;
          svgBridge.setFontStyle(style === 'italic' ? 'normal' : 'italic');
          break;
        }
        case 'e':
          e.preventDefault();
          svgBridge.exportSVG();
          break;
        case '0':
          e.preventDefault();
          svgBridge.resetZoom();
          break;
        case '+':
        case '=':
          e.preventDefault();
          svgBridge.zoomIn();
          break;
        case '-':
          e.preventDefault();
          svgBridge.zoomOut();
          break;
      }
      return;
    }

    // Tool keys, same letters as Illustrator / SVG-Edit. They must work even when
    // focus is on the studio chrome, not only when the event target is BODY.
    if (e.key === 'F5') {
      e.preventDefault();
      document.getElementById('tool_curve_freehand')?.click();
      return;
    }

    if (e.key === 'F10') {
      e.preventDefault();
      document.getElementById('tool_shape')?.click();
      return;
    }

    if (e.key === 'x' || e.key === 'X') {
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        document.getElementById('tool_cut_eraser')?.click();
        return;
      }
    }

    if (!e.altKey && !e.repeat) {
      if (key === 'a' && svgBridge.getSelectedElementsCount() > 0) {
        e.preventDefault();
        svgBridge.setTool('node-edit');
        return;
      }
      if (key === 'n') {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('tool_illustrate')?.click();
        return;
      }
      const toolButtons: Record<string, string> = {
        v: 'tool_select',
        z: 'tool_zoom',
        q: 'tool_fhpath',
        l: 'tool_line',
        p: 'tool_path',
        r: 'tool_rect',
        e: 'tool_ellipse',
        t: 'tool_text',
        h: 'ext-panning',
      };
      const buttonId = toolButtons[key];
      const button = buttonId ? document.getElementById(buttonId) : null;
      if (button) {
        e.preventDefault();
        button.click();
        return;
      }
    }

    // Direct Keys (No Ctrl/Cmd)
    switch (e.key) {
      case 'Delete':
      case 'Backspace':
        if (svgBridge.isPathEditMode()) {
          const pathState = svgBridge.getPathState();
          if (pathState && pathState.selectedPoints.length > 0) {
            e.preventDefault();
            svgBridge.deletePathNode();
          } else {
            // Prevent deleting the whole path object while editing path nodes
            e.preventDefault();
          }
          break;
        }
        if (!hasLockedSelection) {
          e.preventDefault();
          svgBridge.deleteSelection();
        }
        break;
      case 'Escape':
        e.preventDefault();
        if (useDocumentStore.getState().activeTool.startsWith('curve-')) break;
        useIllustrationStore.getState().setActive(false);
        snapController.hideGuides();
        if (svgBridge.isPathEditMode()) {
          svgBridge.exitPathEditMode();
        } else {
          svgBridge.clearSelection();
          svgBridge.setTool('select');
        }
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        svgBridge.toggleWireframe();
        break;
      case 'ArrowUp':
        if (svgBridge.isPathEditMode()) {
          const pathState = svgBridge.getPathState();
          if (pathState && pathState.selectedPoints.length > 0) {
            e.preventDefault();
            svgBridge.movePathNode(0, e.shiftKey ? -10 : -1);
          }
          break;
        }
        if (!hasLockedSelection) {
          e.preventDefault();
          svgBridge.moveSelection(0, e.shiftKey ? -10 : -1);
        }
        break;
      case 'ArrowDown':
        if (svgBridge.isPathEditMode()) {
          const pathState = svgBridge.getPathState();
          if (pathState && pathState.selectedPoints.length > 0) {
            e.preventDefault();
            svgBridge.movePathNode(0, e.shiftKey ? 10 : 1);
          }
          break;
        }
        if (!hasLockedSelection) {
          e.preventDefault();
          svgBridge.moveSelection(0, e.shiftKey ? 10 : 1);
        }
        break;
      case 'ArrowLeft':
        if (svgBridge.isPathEditMode()) {
          const pathState = svgBridge.getPathState();
          if (pathState && pathState.selectedPoints.length > 0) {
            e.preventDefault();
            svgBridge.movePathNode(e.shiftKey ? -10 : -1, 0);
          }
          break;
        }
        if (!hasLockedSelection) {
          e.preventDefault();
          svgBridge.moveSelection(e.shiftKey ? -10 : -1, 0);
        }
        break;
      case 'ArrowRight':
        if (svgBridge.isPathEditMode()) {
          const pathState = svgBridge.getPathState();
          if (pathState && pathState.selectedPoints.length > 0) {
            e.preventDefault();
            svgBridge.movePathNode(e.shiftKey ? 10 : 1, 0);
          }
          break;
        }
        if (!hasLockedSelection) {
          e.preventDefault();
          svgBridge.moveSelection(e.shiftKey ? 10 : 1, 0);
        }
        break;
    }
  }
}

export const keyboardController = KeyboardController.getInstance();
