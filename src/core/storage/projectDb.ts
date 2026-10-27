/**
 * Project Management & Storage Engine for Logo Creator Studio PRO.
 *
 * Utilizes Dexie / IndexedDB for local persistence and handles the proprietary
 * .logopro project exchange file format.
 */

import Dexie, { type Table } from 'dexie';
import { svgBridge } from '../svgEngine/svgCanvasBridge';
import {
  getBrandSystem,
  getCurrentProjectId,
  normalizeBrandSystem,
  setBrandSystem,
  setCurrentProjectId,
  type BrandSystem,
} from '../brand/brandSystem';

export interface LogoProject {
  id: string;
  name: string;
  svgContent: string;
  thumbnail: string;
  width: number;
  height: number;
  createdAt: number;
  updatedAt: number;
  brandColors?: string[];
  brandSystem?: BrandSystem;
}

export interface LogoProFilePayload {
  format: 'LogoCreatorStudioPRO';
  version: '1.0.0' | '1.1.0';
  exportedAt: number;
  project: LogoProject;
}

class LogoStudioDatabase extends Dexie {
  projects!: Table<LogoProject, string>;

  constructor() {
    super('LogoCreatorStudioProDB');
    this.version(1).stores({
      projects: '&id, name, updatedAt, createdAt'
    });
  }
}

export const projectDb = new LogoStudioDatabase();

/**
 * Generates a clean thumbnail preview from the current SVG document.
 */
export async function captureCanvasThumbnail(width = 320, height = 240): Promise<string> {
  try {
    const svgString = svgBridge.getSvgString();
    if (!svgString) return '';

    const img = new Image();
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    return await new Promise<string>((resolve) => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Transparent dark checkered background representation
          ctx.fillStyle = '#0f1118';
          ctx.fillRect(0, 0, width, height);

          // Calculate aspect fit
          const scale = Math.min(width / (img.width || width), height / (img.height || height)) * 0.85;
          const drawW = (img.width || width) * scale;
          const drawH = (img.height || height) * scale;
          const x = (width - drawW) / 2;
          const y = (height - drawH) / 2;

          ctx.drawImage(img, x, y, drawW, drawH);
          resolve(canvas.toDataURL('image/webp', 0.85));
        } else {
          resolve('');
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve('');
      };
      img.src = url;
    });
  } catch (err) {
    console.warn('Could not generate thumbnail:', err);
    return '';
  }
}

/**
 * Saves current canvas state to IndexedDB.
 */
export async function saveCurrentProject(name?: string, existingId?: string): Promise<LogoProject> {
  const svgContent = svgBridge.getSvgString();
  const id = existingId || getCurrentProjectId() || `proj-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = Date.now();
  const previous = await projectDb.projects.get(id);
  const projectName = name?.trim() || previous?.name || `Logo ${new Date(now).toLocaleDateString()} ${new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  const thumbnail = await captureCanvasThumbnail();
  const brandSystem = getBrandSystem();

  const project: LogoProject = {
    id,
    name: projectName,
    svgContent,
    thumbnail,
    width: 800,
    height: 600,
    createdAt: previous?.createdAt || now,
    updatedAt: now,
    brandColors: [brandSystem.roles.primary, brandSystem.roles.accent, brandSystem.roles.ink, brandSystem.roles.paper],
    brandSystem,
  };
  setCurrentProjectId(id);

  await projectDb.projects.put(project);
  return project;
}

/**
 * Loads a project from storage into the live SVG canvas.
 */
export async function loadProjectToCanvas(project: LogoProject): Promise<boolean> {
  if (!svgBridge.canvas) return false;
  try {
    const success = svgBridge.canvas.setSvgString(project.svgContent);
    setBrandSystem(normalizeBrandSystem(project.brandSystem));
    setCurrentProjectId(project.id);
    svgBridge.updateLayers();
    svgBridge.notify('changed');
    svgBridge.notify('layers-tree-changed');
    return success !== false;
  } catch (err) {
    console.error('Failed to load project into canvas:', err);
    return false;
  }
}

/**
 * Fetches all saved projects sorted by most recent.
 */
export async function listAllProjects(): Promise<LogoProject[]> {
  return await projectDb.projects.orderBy('updatedAt').reverse().toArray();
}

/**
 * Deletes a project from storage.
 */
export async function deleteProjectFromDb(id: string): Promise<void> {
  await projectDb.projects.delete(id);
  if (getCurrentProjectId() === id) setCurrentProjectId(null);
}

/**
 * Exports project as a downloadable .logopro file.
 */
export async function exportLogoProFile(project?: LogoProject): Promise<void> {
  let proj = project;
  if (!proj) {
    proj = await saveCurrentProject();
  }

  const payload: LogoProFilePayload = {
    format: 'LogoCreatorStudioPRO',
    version: '1.1.0',
    exportedAt: Date.now(),
    project: proj
  };

  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${proj.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}.logopro`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Imports a .logopro file, stores it into IndexedDB, and loads it into the canvas.
 */
export async function importLogoProFile(file: File): Promise<LogoProject> {
  const text = await file.text();
  const parsed = JSON.parse(text) as LogoProFilePayload;

  if (parsed.format !== 'LogoCreatorStudioPRO' || (parsed.version !== '1.0.0' && parsed.version !== '1.1.0') || !parsed.project?.svgContent) {
    throw new Error('El archivo no es un proyecto válido de Logo Creator Studio PRO (.logopro).');
  }

  const project: LogoProject = {
    ...parsed.project,
    id: `proj-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    updatedAt: Date.now()
  };

  await projectDb.projects.put(project);
  await loadProjectToCanvas(project);
  return project;
}
